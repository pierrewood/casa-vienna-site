/**
 * Lettura e scrittura minimale del formato iCalendar (RFC 5545),
 * sufficiente per la sincronizzazione dei calendari con Booking.com.
 */
import { addDays, isIsoDate } from '../lib/dates.js';

export interface CalendarEvent {
  uid: string;
  start: string; // YYYY-MM-DD (incluso)
  end: string; // YYYY-MM-DD (escluso)
  summary: string;
}

/** Ricompone le righe "piegate" (continuazione con spazio o tab iniziale). */
function unfold(text: string): string[] {
  return text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '').split('\n');
}

function unescapeText(value: string): string {
  return value.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
}

/** Converte un valore DTSTART/DTEND (DATE o DATE-TIME) in YYYY-MM-DD. */
function toIsoDate(value: string): string | null {
  const m = /^(\d{4})(\d{2})(\d{2})/.exec(value.trim());
  if (!m) return null;
  const iso = `${m[1]}-${m[2]}-${m[3]}`;
  return isIsoDate(iso) ? iso : null;
}

export function parseIcal(text: string): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  let current: Partial<CalendarEvent> | null = null;

  for (const line of unfold(text)) {
    if (line === 'BEGIN:VEVENT') {
      current = {};
      continue;
    }
    if (line === 'END:VEVENT') {
      if (current?.start) {
        const start = current.start;
        const end = current.end && current.end > start ? current.end : addDays(start, 1);
        events.push({
          uid: current.uid || `${start}-${end}`,
          start,
          end,
          summary: current.summary ?? '',
        });
      }
      current = null;
      continue;
    }
    if (!current) continue;

    const sep = line.indexOf(':');
    if (sep < 0) continue;
    const name = line.slice(0, sep).split(';')[0].toUpperCase();
    const value = line.slice(sep + 1);

    switch (name) {
      case 'UID':
        current.uid = value.trim();
        break;
      case 'DTSTART':
        current.start = toIsoDate(value) ?? undefined;
        break;
      case 'DTEND':
        current.end = toIsoDate(value) ?? undefined;
        break;
      case 'SUMMARY':
        current.summary = unescapeText(value);
        break;
    }
  }
  return events;
}

function escapeText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Piega le righe più lunghe di 75 ottetti come richiesto dalla RFC. */
const encoder = new TextEncoder();
const byteLength = (s: string) => encoder.encode(s).length;

function fold(line: string): string {
  if (byteLength(line) <= 75) return line;
  const parts: string[] = [];
  let chunk = '';
  for (const ch of line) {
    if (byteLength(chunk + ch) > (parts.length === 0 ? 75 : 74)) {
      parts.push(chunk);
      chunk = '';
    }
    chunk += ch;
  }
  parts.push(chunk);
  return parts.join('\r\n ');
}

function stamp(date = new Date()): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

export function buildIcal(calendarName: string, events: CalendarEvent[], domain = 'casa-vienna'): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${domain}//Prenotazioni dirette//IT`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(calendarName)}`,
  ];
  const now = stamp();
  for (const e of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.uid}@${domain}`,
      `DTSTAMP:${now}`,
      `DTSTART;VALUE=DATE:${e.start.replace(/-/g, '')}`,
      `DTEND;VALUE=DATE:${e.end.replace(/-/g, '')}`,
      `SUMMARY:${escapeText(e.summary)}`,
      'TRANSP:OPAQUE',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
