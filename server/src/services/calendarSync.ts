import { transaction, type Db } from '../db/database.js';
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

type Fetcher = (url: string) => Promise<string>;

const defaultFetcher: Fetcher = async (url) => {
  const res = await fetch(url, {
    headers: { Accept: 'text/calendar' },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} dal calendario remoto`);
  return res.text();
};

export class CalendarSyncService {
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly db: Db,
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
      this.replaceBlocks(BOOKING_COM_SOURCE, events);
      const conflicts = this.findConflicts(events);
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
    this.db
      .prepare(
        `INSERT INTO sync_log (source, last_run, ok, message, events) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(source) DO UPDATE SET last_run = excluded.last_run, ok = excluded.ok,
           message = excluded.message, events = excluded.events`,
      )
      .run(BOOKING_COM_SOURCE, new Date().toISOString(), result.ok ? 1 : 0, result.message, result.events);
    if (!result.ok) console.error(`[sync] Booking.com: ${result.message}`);
    else if (result.conflicts.length) console.warn(`[sync] ${result.message}: ${result.conflicts.join(', ')}`);
    return result;
  }

  private replaceBlocks(source: string, events: CalendarEvent[]): void {
    const now = new Date().toISOString();
    transaction(this.db, () => {
      this.db.prepare('DELETE FROM external_blocks WHERE source = ?').run(source);
      const insert = this.db.prepare(
        `INSERT OR REPLACE INTO external_blocks (uid, source, start_date, end_date, summary, synced_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      );
      for (const e of events) insert.run(e.uid, source, e.start, e.end, e.summary, now);
    });
  }

  /** Prenotazioni dirette che si sovrappongono a blocchi Booking.com (possibile overbooking). */
  private findConflicts(events: CalendarEvent[]): string[] {
    const direct = this.db
      .prepare(`SELECT id, check_in, check_out FROM bookings WHERE status != 'cancelled'`)
      .all() as { id: string; check_in: string; check_out: string }[];
    return direct
      .filter((b) => events.some((e) => rangesOverlap(e.start, e.end, b.check_in, b.check_out)))
      .map((b) => b.id);
  }

  status(): SyncStatus | null {
    const row = this.db.prepare('SELECT * FROM sync_log WHERE source = ?').get(BOOKING_COM_SOURCE) as
      | { source: string; last_run: string; ok: number; message: string; events: number }
      | undefined;
    return row
      ? { source: row.source, lastRun: row.last_run, ok: row.ok === 1, message: row.message, events: row.events }
      : null;
  }

  /**
   * Calendario da importare su Booking.com: contiene solo le prenotazioni dirette
   * (senza dati personali). I blocchi provenienti da Booking.com non vengono riesportati
   * per evitare cicli di sincronizzazione.
   */
  exportIcal(): string {
    const rows = this.db
      .prepare(`SELECT id, check_in, check_out FROM bookings WHERE status != 'cancelled' ORDER BY check_in`)
      .all() as { id: string; check_in: string; check_out: string }[];
    const events: CalendarEvent[] = rows.map((r) => ({
      uid: r.id,
      start: r.check_in,
      end: r.check_out,
      summary: `${this.options.calendarName} - Prenotazione diretta`,
    }));
    return buildIcal(this.options.calendarName, events);
  }

  start(intervalMinutes: number): void {
    if (!this.enabled || this.timer) return;
    void this.syncBookingCom();
    this.timer = setInterval(() => void this.syncBookingCom(), Math.max(1, intervalMinutes) * 60_000);
    this.timer.unref();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
}
