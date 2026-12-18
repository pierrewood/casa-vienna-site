import type { PropertyConfig } from '../config/property.js';
import { randomCode } from '../lib/auth.js';
import { addDays, eachNight, rangesOverlap } from '../lib/dates.js';
import { assertValidStay, calculateQuote, StayError, type Quote } from './pricing.js';

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled';

export interface GuestDetails {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  arrivalTime: string;
  notes: string;
}

export interface Booking extends GuestDetails {
  id: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  adults: number;
  children: number;
  totalCents: number;
  quote: Quote;
  status: BookingStatus;
  source: string;
  /** Lingua dell'ospite per le email */
  lang: 'it' | 'en';
  createdAt: string;
  updatedAt: string;
}

export interface NewBooking extends GuestDetails {
  lang?: 'it' | 'en';
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
}

export interface BlockedRange {
  start: string;
  end: string;
  source: string;
}

type Row = Record<string, string | number | null>;

function rowToBooking(r: Row): Booking {
  return {
    id: String(r.id),
    checkIn: String(r.check_in),
    checkOut: String(r.check_out),
    nights: Number(r.nights),
    adults: Number(r.adults),
    children: Number(r.children),
    firstName: String(r.first_name),
    lastName: String(r.last_name),
    email: String(r.email),
    phone: String(r.phone),
    country: String(r.country),
    arrivalTime: String(r.arrival_time),
    notes: String(r.notes),
    totalCents: Number(r.total_cents),
    quote: JSON.parse(String(r.price_json)) as Quote,
    status: String(r.status) as BookingStatus,
    source: String(r.source),
    lang: r.lang === 'en' ? 'en' : 'it',
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const generateCode = () => `CV-${randomCode(CODE_ALPHABET, 6)}`;

/**
 * Condizione SQL "nessuna sovrapposizione" con prenotazioni attive e blocchi Booking.com
 * per l'intervallo [?ci, ?co). Usata dentro un'unica istruzione, così il controllo e la
 * scrittura sono atomici anche senza transazioni interattive (D1 serializza le scritture).
 */
const NO_OVERLAP = (ci: string, co: string, excludeId?: string) => `
  NOT EXISTS (SELECT 1 FROM bookings WHERE status != 'cancelled' AND check_in < ${co} AND check_out > ${ci}
              ${excludeId ? `AND id != ${excludeId}` : ''})
  AND NOT EXISTS (SELECT 1 FROM external_blocks WHERE start_date < ${co} AND end_date > ${ci})`;

export class BookingService {
  constructor(
    private readonly db: D1Database,
    private readonly config: PropertyConfig,
    private readonly options: { autoConfirm: boolean; today: () => string },
  ) {}

  /** Intervalli occupati (prenotazioni dirette attive + blocchi importati) che toccano [from, to). */
  async blockedRanges(from: string, to: string): Promise<BlockedRange[]> {
    const [bookings, external] = await this.db.batch<BlockedRange>([
      this.db
        .prepare(
          `SELECT check_in AS start, check_out AS end, 'direct' AS source FROM bookings
           WHERE status != 'cancelled' AND check_in < ? AND check_out > ?`,
        )
        .bind(to, from),
      this.db
        .prepare(`SELECT start_date AS start, end_date AS end, source FROM external_blocks WHERE start_date < ? AND end_date > ?`)
        .bind(to, from),
    ]);
    return [...bookings.results, ...external.results].sort((a, b) => a.start.localeCompare(b.start));
  }

  /** Notti non disponibili nell'intervallo [from, to). */
  async unavailableNights(from: string, to: string): Promise<string[]> {
    const nights = new Set<string>();
    for (const r of await this.blockedRanges(from, to)) {
      const start = r.start < from ? from : r.start;
      const end = r.end > to ? to : r.end;
      for (const n of eachNight(start, end)) nights.add(n);
    }
    return [...nights].sort();
  }

  async isAvailable(checkIn: string, checkOut: string): Promise<boolean> {
    return !(await this.blockedRanges(checkIn, checkOut)).some((r) => rangesOverlap(r.start, r.end, checkIn, checkOut));
  }

  async quote(stay: { checkIn: string; checkOut: string; adults: number; children: number }): Promise<Quote> {
    assertValidStay(this.config, stay, this.options.today());
    if (!(await this.isAvailable(stay.checkIn, stay.checkOut))) {
      throw new StayError('Le date selezionate non sono più disponibili.', 'NOT_AVAILABLE');
    }
    return calculateQuote(this.config, stay);
  }

  async create(input: NewBooking): Promise<Booking> {
    assertValidStay(this.config, input, this.options.today());
    const quote = calculateQuote(this.config, input);
    const now = new Date().toISOString();

    for (let attempt = 0; attempt < 3; attempt++) {
      const id = generateCode();
      try {
        // Inserisce solo se le date sono libere: controllo e scrittura in un'unica istruzione atomica
        const result = await this.db
          .prepare(
            `INSERT INTO bookings (id, check_in, check_out, nights, adults, children, first_name, last_name, email,
               phone, country, arrival_time, notes, total_cents, price_json, status, source, lang, created_at, updated_at)
             SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, 'direct', ?18, ?17, ?17
             WHERE ${NO_OVERLAP('?2', '?3')}`,
          )
          .bind(
            id,
            input.checkIn,
            input.checkOut,
            quote.nights,
            input.adults,
            input.children,
            input.firstName,
            input.lastName,
            input.email,
            input.phone,
            input.country,
            input.arrivalTime,
            input.notes,
            quote.total,
            JSON.stringify(quote),
            this.options.autoConfirm ? 'confirmed' : 'pending',
            now,
            input.lang === 'en' ? 'en' : 'it',
          )
          .run();
        if (!result.meta.changes) {
          throw new StayError('Le date selezionate non sono più disponibili.', 'NOT_AVAILABLE');
        }
        return (await this.get(id))!;
      } catch (err) {
        // Codice già esistente (molto improbabile): si riprova con un altro codice
        if (err instanceof Error && /UNIQUE|PRIMARY KEY/i.test(err.message)) continue;
        throw err;
      }
    }
    throw new Error('Impossibile generare un codice prenotazione univoco');
  }

  async get(id: string): Promise<Booking | null> {
    const row = await this.db.prepare('SELECT * FROM bookings WHERE id = ?').bind(id).first<Row>();
    return row ? rowToBooking(row) : null;
  }

  /** Ricerca usata dagli ospiti: servono sia il codice sia l'email. */
  async findForGuest(id: string, email: string): Promise<Booking | null> {
    const booking = await this.get(id.trim().toUpperCase());
    return booking && booking.email.toLowerCase() === email.trim().toLowerCase() ? booking : null;
  }

  async list(filter: { status?: BookingStatus; upcomingOnly?: boolean } = {}): Promise<Booking[]> {
    const where: string[] = [];
    const params: string[] = [];
    if (filter.status) {
      where.push('status = ?');
      params.push(filter.status);
    }
    if (filter.upcomingOnly) {
      where.push('check_out >= ?');
      params.push(this.options.today());
    }
    const sql = `SELECT * FROM bookings ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY check_in ASC`;
    const { results } = await this.db.prepare(sql).bind(...params).all<Row>();
    return results.map(rowToBooking);
  }

  async updateStatus(id: string, status: BookingStatus): Promise<Booking | null> {
    const booking = await this.get(id);
    if (!booking) return null;
    const now = new Date().toISOString();

    if (booking.status === 'cancelled' && status !== 'cancelled') {
      // Riattivare una prenotazione cancellata: solo se le date sono ancora libere (atomico)
      const result = await this.db
        .prepare(`UPDATE bookings SET status = ?1, updated_at = ?2 WHERE id = ?3 AND ${NO_OVERLAP('?4', '?5', '?3')}`)
        .bind(status, now, id, booking.checkIn, booking.checkOut)
        .run();
      if (!result.meta.changes) {
        throw new StayError('Le date di questa prenotazione sono ora occupate.', 'NOT_AVAILABLE');
      }
    } else {
      await this.db.prepare('UPDATE bookings SET status = ?, updated_at = ? WHERE id = ?').bind(status, now, id).run();
    }
    return this.get(id);
  }

  async stats() {
    const today = this.options.today();
    const in30 = addDays(today, 30);
    const [pending, upcoming, revenue] = await this.db.batch<{ n: number }>([
      this.db.prepare(`SELECT COUNT(*) AS n FROM bookings WHERE status = 'pending' AND check_out >= ?`).bind(today),
      this.db
        .prepare(`SELECT COUNT(*) AS n FROM bookings WHERE status = 'confirmed' AND check_in >= ? AND check_in < ?`)
        .bind(today, in30),
      this.db
        .prepare(`SELECT COALESCE(SUM(total_cents), 0) AS n FROM bookings WHERE status = 'confirmed' AND check_out >= ?`)
        .bind(today),
    ]);
    return {
      pending: Number(pending.results[0]?.n ?? 0),
      upcoming: Number(upcoming.results[0]?.n ?? 0),
      revenueConfirmed: Number(revenue.results[0]?.n ?? 0),
      occupiedNext30: (await this.unavailableNights(today, in30)).length,
    };
  }
}
