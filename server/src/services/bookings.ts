import { randomInt } from 'node:crypto';
import type { PropertyConfig } from '../config/property.js';
import { transaction, type Db } from '../db/database.js';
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
  createdAt: string;
  updatedAt: string;
}

export interface NewBooking extends GuestDetails {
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
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function generateCode(): string {
  let code = 'CV-';
  for (let i = 0; i < 6; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return code;
}

export class BookingService {
  constructor(
    private readonly db: Db,
    private readonly config: PropertyConfig,
    private readonly options: { autoConfirm: boolean; today: () => string },
  ) {}

  /** Intervalli occupati (prenotazioni dirette attive + blocchi importati da Booking.com) che toccano [from, to). */
  blockedRanges(from: string, to: string): BlockedRange[] {
    const bookings = this.db
      .prepare(
        `SELECT check_in AS start, check_out AS end, 'direct' AS source FROM bookings
         WHERE status != 'cancelled' AND check_in < ? AND check_out > ?`,
      )
      .all(to, from) as unknown as BlockedRange[];
    const external = this.db
      .prepare(
        `SELECT start_date AS start, end_date AS end, source FROM external_blocks
         WHERE start_date < ? AND end_date > ?`,
      )
      .all(to, from) as unknown as BlockedRange[];
    return [...bookings, ...external].sort((a, b) => a.start.localeCompare(b.start));
  }

  /** Notti non disponibili nell'intervallo [from, to). */
  unavailableNights(from: string, to: string): string[] {
    const nights = new Set<string>();
    for (const r of this.blockedRanges(from, to)) {
      const start = r.start < from ? from : r.start;
      const end = r.end > to ? to : r.end;
      for (const n of eachNight(start, end)) nights.add(n);
    }
    return [...nights].sort();
  }

  isAvailable(checkIn: string, checkOut: string): boolean {
    return !this.blockedRanges(checkIn, checkOut).some((r) => rangesOverlap(r.start, r.end, checkIn, checkOut));
  }

  quote(stay: { checkIn: string; checkOut: string; adults: number; children: number }): Quote {
    assertValidStay(this.config, stay, this.options.today());
    if (!this.isAvailable(stay.checkIn, stay.checkOut)) {
      throw new StayError('Le date selezionate non sono più disponibili.', 'NOT_AVAILABLE');
    }
    return calculateQuote(this.config, stay);
  }

  create(input: NewBooking): Booking {
    assertValidStay(this.config, input, this.options.today());

    return transaction(this.db, () => {
      // Il controllo di disponibilità avviene dentro la transazione per evitare doppie prenotazioni.
      if (!this.isAvailable(input.checkIn, input.checkOut)) {
        throw new StayError('Le date selezionate non sono più disponibili.', 'NOT_AVAILABLE');
      }
      const quote = calculateQuote(this.config, input);
      const now = new Date().toISOString();
      let id = generateCode();
      while (this.db.prepare('SELECT 1 FROM bookings WHERE id = ?').get(id)) id = generateCode();

      this.db
        .prepare(
          `INSERT INTO bookings (id, check_in, check_out, nights, adults, children, first_name, last_name, email,
             phone, country, arrival_time, notes, total_cents, price_json, status, source, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'direct', ?, ?)`,
        )
        .run(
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
          now,
        );
      return this.get(id)!;
    });
  }

  get(id: string): Booking | null {
    const row = this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as Row | undefined;
    return row ? rowToBooking(row) : null;
  }

  /** Ricerca usata dagli ospiti: serve sia il codice sia l'email. */
  findForGuest(id: string, email: string): Booking | null {
    const booking = this.get(id.trim().toUpperCase());
    return booking && booking.email.toLowerCase() === email.trim().toLowerCase() ? booking : null;
  }

  list(filter: { status?: BookingStatus; upcomingOnly?: boolean } = {}): Booking[] {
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
    return (this.db.prepare(sql).all(...params) as Row[]).map(rowToBooking);
  }

  updateStatus(id: string, status: BookingStatus): Booking | null {
    return transaction(this.db, () => {
      const booking = this.get(id);
      if (!booking) return null;
      if (booking.status === 'cancelled' && status !== 'cancelled') {
        // Riattivare una prenotazione cancellata: le date devono essere ancora libere.
        const conflict = this.blockedRanges(booking.checkIn, booking.checkOut).some((r) =>
          rangesOverlap(r.start, r.end, booking.checkIn, booking.checkOut),
        );
        if (conflict) throw new StayError('Le date di questa prenotazione sono ora occupate.', 'NOT_AVAILABLE');
      }
      this.db
        .prepare('UPDATE bookings SET status = ?, updated_at = ? WHERE id = ?')
        .run(status, new Date().toISOString(), id);
      return this.get(id);
    });
  }

  stats() {
    const today = this.options.today();
    const in30 = addDays(today, 30);
    const count = (sql: string, ...p: string[]) =>
      Number((this.db.prepare(sql).get(...p) as { n: number }).n);
    return {
      pending: count(`SELECT COUNT(*) AS n FROM bookings WHERE status = 'pending' AND check_out >= ?`, today),
      upcoming: count(
        `SELECT COUNT(*) AS n FROM bookings WHERE status = 'confirmed' AND check_in >= ? AND check_in < ?`,
        today,
        in30,
      ),
      revenueConfirmed: Number(
        (
          this.db
            .prepare(`SELECT COALESCE(SUM(total_cents), 0) AS n FROM bookings WHERE status = 'confirmed' AND check_out >= ?`)
            .get(today) as { n: number }
        ).n,
      ),
      occupiedNext30: this.unavailableNights(today, in30).length,
    };
  }
}
