import { describe, expect, it } from 'vitest';
import { buildIcal, parseIcal } from '../src/services/ical.js';
import { inSeason } from '../src/lib/dates.js';

describe('iCal', () => {
  it('legge eventi con date, date-time e righe piegate', () => {
    const text = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'UID:one',
      'DTSTART;VALUE=DATE:20270105',
      'DTEND;VALUE=DATE:20270108',
      'SUMMARY:CLOSED - Not',
      '  available',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:two',
      'DTSTART:20270201T140000Z',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    expect(parseIcal(text)).toEqual([
      { uid: 'one', start: '2027-01-05', end: '2027-01-08', summary: 'CLOSED - Not available' },
      { uid: 'two', start: '2027-02-01', end: '2027-02-02', summary: '' },
    ]);
  });

  it('genera un calendario rileggibile', () => {
    const ics = buildIcal('Casa Vienna', [{ uid: 'CV-1', start: '2027-01-05', end: '2027-01-08', summary: 'A, B; C' }]);
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    const [event] = parseIcal(ics);
    expect(event).toMatchObject({ start: '2027-01-05', end: '2027-01-08', summary: 'A, B; C' });
  });
});

describe('stagioni', () => {
  it('gestisce le stagioni a cavallo d\'anno', () => {
    expect(inSeason('2027-12-25', '12-20', '01-06')).toBe(true);
    expect(inSeason('2027-01-03', '12-20', '01-06')).toBe(true);
    expect(inSeason('2027-02-01', '12-20', '01-06')).toBe(false);
  });
});
