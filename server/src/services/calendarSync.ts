import { rangesOverlap } from '../lib/dates.js';
import { buildIcal, parseIcal, type CalendarEvent } from './ical.js';

export const BOOKING_COM_SOURCE = 'booking.com';

export interface SyncResult {
  ok: boolean;
  events: number;
  message: string;
  conflicts: string[];
}

export interface SyncStatus {
  source: string;
  lastRun: string;
  ok: boolean;
  message: string;
  events: number;
}

export type Fetcher = (url: string) => Promise<string>;

const defaultFetcher: Fetcher = async (url) => {
  const res = await fetch(url, { headers: { Accept: 'text/calendar' }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} dal calendario remoto`);
  return res.text();
};

export class CalendarSyncService {
  constructor(
    private readonly db: D1Database,
    private readonly options: { icalUrl: string; fetcher?: Fetcher; calendarName: string },
  ) {}

  get enabled(): boolean {
    return Boolean(this.options.icalUrl);
  }

  /** Scarica il calendario Booking.com e sostituisce i blocchi importati in precedenza. */
  async syncBookingCom(): Promise<SyncResult> {
    if (!this.enabled) {
      return { ok: false, events: 0, message: 'BOOKING_ICAL_URL non configurato', conflicts: [] };
    }
    let result: SyncResult;
    try {
      const text = await (this.options.fetcher ?? defaultFetcher)(this.options.icalUrl);
      if (!text.includes('BEGIN:VCALENDAR')) throw new Error('La risposta non è un calendario iCal valido');
      const events = parseIcal(text);
      await this.replaceBlocks(BOOKING_COM_SOURCE, events);
      const conflicts = await this.findConflicts(events);
      result = {
        ok: true,
        events: events.length,
        message: conflicts.length
          ? `Attenzione: ${conflicts.length} sovrapposizioni con prenotazioni dirette`
          : 'Sincronizzazione completata',
        conflicts,
      };
    } catch (err) {
      result = { ok: false, events: 0, message: (err as Error).message, conflicts: [] };
    }
    await this.db
      .prepare(
        `INSERT INTO sync_log (source, last_run, ok, message, events) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(source) DO UPDATE SET last_run = excluded.last_run, ok = excluded.ok,
           message = excluded.message, events = excluded.events`,
      )
      .bind(BOOKING_COM_SOURCE, new Date().toISOString(), result.ok ? 1 : 0, result.message, result.events)
      .run();
    if (!result.ok) console.error(`[sync] Booking.com: ${result.message}`);
    else if (result.conflicts.length) console.warn(`[sync] ${result.message}: ${result.conflicts.join(', ')}`);
    return result;
  }

  /** Sostituzione in un'unica transazione (db.batch è atomico su D1). */
  private async replaceBlocks(source: string, events: CalendarEvent[]): Promise<void> {
    const now = new Date().toISOString();
    const insert = this.db.prepare(
      `INSERT OR REPLACE INTO external_blocks (uid, source, start_date, end_date, summary, synced_at) VALUES (?, ?, ?, ?, ?, ?)`,
    );
    await this.db.batch([
      this.db.prepare('DELETE FROM external_blocks WHERE source = ?').bind(source),
      ...events.map((e) => insert.bind(e.uid, source, e.start, e.end, e.summary, now)),
    ]);
  }

  /** Prenotazioni dirette che si sovrappongono a blocchi Booking.com (possibile overbooking). */
  private async findConflicts(events: CalendarEvent[]): Promise<string[]> {
    const { results } = await this.db
      .prepare(`SELECT id, check_in, check_out FROM bookings WHERE status != 'cancelled'`)
      .all<{ id: string; check_in: string; check_out: string }>();
    return results
      .filter((b) => events.some((e) => rangesOverlap(e.start, e.end, b.check_in, b.check_out)))
      .map((b) => b.id);
  }

  async status(): Promise<SyncStatus | null> {
    const row = await this.db
      .prepare('SELECT * FROM sync_log WHERE source = ?')
      .bind(BOOKING_COM_SOURCE)
      .first<{ source: string; last_run: string; ok: number; message: string; events: number }>();
    return row
      ? { source: row.source, lastRun: row.last_run, ok: row.ok === 1, message: row.message, events: row.events }
      : null;
  }

  /**
   * Calendario da importare su Booking.com: solo prenotazioni dirette, senza dati personali.
   * I blocchi provenienti da Booking.com non vengono riesportati, per evitare cicli.
   */
  async exportIcal(): Promise<string> {
    const { results } = await this.db
      .prepare(`SELECT id, check_in, check_out FROM bookings WHERE status != 'cancelled' ORDER BY check_in`)
      .all<{ id: string; check_in: string; check_out: string }>();
    return buildIcal(
      this.options.calendarName,
      results.map((r) => ({
        uid: r.id,
        start: r.check_in,
        end: r.check_out,
        summary: `${this.options.calendarName} - Prenotazione diretta`,
      })),
    );
  }
}
