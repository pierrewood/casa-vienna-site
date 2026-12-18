import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import type { Env } from '../src/env.js';
import { createTestD1 } from './d1-sqlite.js';

const TODAY = '2027-03-01';

const BOOKING_COM_ICS = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'PRODID:-//Booking.com//EN',
  'BEGIN:VEVENT',
  'UID:abc123@booking.com',
  'DTSTART;VALUE=DATE:20270320',
  'DTEND;VALUE=DATE:20270325',
  'SUMMARY:CLOSED - Not available',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

function setup(envOverrides: Partial<Env> = {}, opts: { rateLimit?: boolean } = {}) {
  const env: Env = {
    DB: createTestD1(),
    ADMIN_PASSWORD: 'segreta',
    ADMIN_TOKEN_SECRET: 'test-secret',
    ICAL_EXPORT_TOKEN: 'tok',
    BOOKING_ICAL_URL: 'https://example.test/booking.ics',
    AUTO_CONFIRM: 'false',
    ...envOverrides,
  };
  const app = createApp({ today: () => TODAY, fetcher: async () => BOOKING_COM_ICS, rateLimit: opts.rateLimit ?? false });

  const call = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const res = await app.request(
      path,
      {
        method,
        headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      },
      env,
    );
    const text = await res.text();
    let json: any = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* risposta non JSON */
    }
    return { status: res.status, body: json, text, headers: res.headers };
  };
  return { env, call };
}

const guest = {
  firstName: 'Mario',
  lastName: 'Rossi',
  email: 'mario@example.com',
  phone: '+39 333 1234567',
  country: 'Italia',
  arrivalTime: '16:00',
  notes: '',
  acceptTerms: true,
};

async function adminAuth(call: ReturnType<typeof setup>['call']) {
  const { body } = await call('POST', '/api/admin/login', { password: 'segreta' });
  return { Authorization: `Bearer ${body.token}` };
}

describe('API pubblica', () => {
  let ctx: ReturnType<typeof setup>;
  beforeEach(() => {
    ctx = setup();
  });

  it('restituisce le informazioni della struttura', async () => {
    const res = await ctx.call('GET', '/api/property');
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Casa Vienna');
    expect(res.body.bookingWindow.firstCheckIn).toBe('2027-03-02');
  });

  it('restituisce testi ed errori in inglese con ?lang=en / X-Lang', async () => {
    const res = await ctx.call('GET', '/api/property?lang=en');
    expect(res.body.amenities).toContain('Free Wi-Fi');
    expect(res.body.seasons[0].name).toBe('High season');
    expect(res.body.cin).toBe('IT075065C200047912');
    const err = await ctx.call('POST', '/api/quote', { checkIn: '2027-07-10', checkOut: '2027-07-12', adults: 2 }, { 'X-Lang': 'en' });
    expect(err.body.error).toBe('The minimum stay for these dates is 3 nights.');
    const bad = await ctx.call('POST', '/api/bookings', { checkIn: '2027-03-10', checkOut: '2027-03-13', adults: 2 }, { 'X-Lang': 'en' });
    expect(bad.body.fields.firstName).toBe('First name is required');
  });

  it('salva la lingua della prenotazione', async () => {
    const res = await ctx.call(
      'POST',
      '/api/bookings',
      { checkIn: '2027-03-10', checkOut: '2027-03-13', adults: 2, children: 0, ...guest },
      { 'X-Lang': 'en' },
    );
    expect(res.status).toBe(201);
    expect(res.body.lang).toBe('en');
  });

  it('calcola un preventivo', async () => {
    const res = await ctx.call('POST', '/api/quote', { checkIn: '2027-03-10', checkOut: '2027-03-13', adults: 3, children: 0 });
    expect(res.status).toBe(200);
    // 3 notti × 90€ + 1 ospite extra × 15€ × 3 + pulizia 40€ + tassa 3 adulti × 3 notti × 2€
    expect(res.body.accommodation).toBe(27000);
    expect(res.body.extraGuests).toBe(4500);
    expect(res.body.touristTax).toBe(1800);
    expect(res.body.total).toBe(27000 + 4500 + 4000 + 1800);
  });

  it('applica il soggiorno minimo stagionale', async () => {
    const res = await ctx.call('POST', '/api/quote', { checkIn: '2027-07-10', checkOut: '2027-07-12', adults: 2 });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('MIN_NIGHTS');
  });

  it('rifiuta troppi ospiti', async () => {
    const res = await ctx.call('POST', '/api/quote', { checkIn: '2027-03-10', checkOut: '2027-03-13', adults: 4, children: 1 });
    expect(res.body.code).toBe('TOO_MANY_GUESTS');
  });

  it('crea una prenotazione e impedisce la doppia prenotazione', async () => {
    const stay = { checkIn: '2027-04-01', checkOut: '2027-04-04', adults: 2, children: 0 };
    const first = await ctx.call('POST', '/api/bookings', { ...stay, ...guest });
    expect(first.status).toBe(201);
    expect(first.body.id).toMatch(/^CV-[A-Z0-9]{6}$/);
    expect(first.body.status).toBe('pending');

    const overlap = await ctx.call('POST', '/api/bookings', {
      ...guest,
      checkIn: '2027-04-03',
      checkOut: '2027-04-06',
      adults: 2,
      children: 0,
    });
    expect(overlap.status).toBe(409);

    // Il giorno di partenza è libero per un nuovo arrivo
    const backToBack = await ctx.call('POST', '/api/bookings', {
      ...guest,
      checkIn: '2027-04-04',
      checkOut: '2027-04-06',
      adults: 2,
      children: 0,
    });
    expect(backToBack.status).toBe(201);

    const avail = await ctx.call('GET', '/api/availability?from=2027-04-01&to=2027-04-10');
    expect(avail.body.unavailable).toEqual(['2027-04-01', '2027-04-02', '2027-04-03', '2027-04-04', '2027-04-05']);
  });

  it('gestisce richieste concorrenti sulle stesse date: ne passa solo una', async () => {
    const req = { checkIn: '2027-05-01', checkOut: '2027-05-05', adults: 2, children: 0, ...guest };
    const results = await Promise.all([1, 2, 3, 4].map(() => ctx.call('POST', '/api/bookings', req)));
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect(results.filter((r) => r.status === 409)).toHaveLength(3);
  });

  it("valida i dati dell'ospite", async () => {
    const res = await ctx.call('POST', '/api/bookings', {
      checkIn: '2027-04-01',
      checkOut: '2027-04-04',
      adults: 2,
      ...guest,
      email: 'nope',
      acceptTerms: false,
    });
    expect(res.status).toBe(400);
    expect(res.body.fields.email).toBeDefined();
    expect(res.body.fields.acceptTerms).toBeDefined();
  });

  it('rifiuta JSON non valido', async () => {
    const res = await ctx.call('POST', '/api/quote', undefined, { 'Content-Type': 'application/json' });
    expect(res.status).toBe(400);
  });

  it("permette all'ospite di consultare la prenotazione solo con codice ed email corretti", async () => {
    const created = await ctx.call('POST', '/api/bookings', { checkIn: '2027-04-01', checkOut: '2027-04-04', adults: 2, ...guest });
    const ok = await ctx.call('POST', '/api/bookings/lookup', { code: created.body.id.toLowerCase(), email: 'MARIO@example.com' });
    expect(ok.status).toBe(200);
    const ko = await ctx.call('POST', '/api/bookings/lookup', { code: created.body.id, email: 'altro@example.com' });
    expect(ko.status).toBe(404);
  });

  it('limita i tentativi ripetuti', async () => {
    const limited = setup({}, { rateLimit: true });
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) {
      statuses.push((await limited.call('POST', '/api/admin/login', { password: 'sbagliata' })).status);
    }
    expect(statuses.slice(0, 10).every((s) => s === 401)).toBe(true);
    expect(statuses[10]).toBe(429);
  });
});

describe('Sincronizzazione Booking.com', () => {
  it('importa i blocchi iCal e li rende non prenotabili', async () => {
    const ctx = setup();
    const auth = await adminAuth(ctx.call);
    const sync = await ctx.call('POST', '/api/admin/sync', undefined, auth);
    expect(sync.body).toMatchObject({ ok: true, events: 1 });

    const res = await ctx.call('POST', '/api/bookings', { checkIn: '2027-03-22', checkOut: '2027-03-26', adults: 2, ...guest });
    expect(res.status).toBe(409);
  });

  it('esporta le prenotazioni dirette in formato iCal protetto da token', async () => {
    const ctx = setup();
    await ctx.call('POST', '/api/bookings', { checkIn: '2027-04-01', checkOut: '2027-04-04', adults: 2, ...guest });

    expect((await ctx.call('GET', '/calendar/casa-vienna.ics')).status).toBe(403);
    const res = await ctx.call('GET', '/calendar/casa-vienna.ics?token=tok');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/calendar');
    expect(res.text).toContain('DTSTART;VALUE=DATE:20270401');
    expect(res.text).toContain('DTEND;VALUE=DATE:20270404');
    expect(res.text).not.toContain('Rossi'); // nessun dato personale
  });
});

describe('Area gestore', () => {
  it('richiede autenticazione e gestisce gli stati', async () => {
    const ctx = setup();
    expect((await ctx.call('GET', '/api/admin/bookings')).status).toBe(401);
    expect((await ctx.call('POST', '/api/admin/login', { password: 'sbagliata' })).status).toBe(401);
    expect(
      (await ctx.call('GET', '/api/admin/bookings', undefined, { Authorization: 'Bearer falso.token' })).status,
    ).toBe(401);

    const auth = await adminAuth(ctx.call);
    const created = await ctx.call('POST', '/api/bookings', { checkIn: '2027-04-01', checkOut: '2027-04-04', adults: 2, ...guest });

    const confirmed = await ctx.call('PATCH', `/api/admin/bookings/${created.body.id}`, { status: 'confirmed' }, auth);
    expect(confirmed.body.status).toBe('confirmed');

    await ctx.call('PATCH', `/api/admin/bookings/${created.body.id}`, { status: 'cancelled' }, auth);
    const avail = await ctx.call('GET', '/api/availability?from=2027-04-01&to=2027-04-10');
    expect(avail.body.unavailable).toEqual([]);

    const dash = await ctx.call('GET', '/api/admin/dashboard', undefined, auth);
    expect(dash.status).toBe(200);
    expect(dash.body.icalExportPath).toBe('/calendar/casa-vienna.ics?token=tok');
    expect(dash.body.stats.pending).toBe(0);
  });

  it('non riattiva una prenotazione cancellata se le date sono state occupate', async () => {
    const ctx = setup();
    const auth = await adminAuth(ctx.call);
    const stay = { checkIn: '2027-04-01', checkOut: '2027-04-04', adults: 2, ...guest };
    const a = await ctx.call('POST', '/api/bookings', stay);
    await ctx.call('PATCH', `/api/admin/bookings/${a.body.id}`, { status: 'cancelled' }, auth);
    expect((await ctx.call('POST', '/api/bookings', stay)).status).toBe(201);
    const reopen = await ctx.call('PATCH', `/api/admin/bookings/${a.body.id}`, { status: 'confirmed' }, auth);
    expect(reopen.status).toBe(409);
  });

  it("è disabilitata se manca la password", async () => {
    const ctx = setup({ ADMIN_PASSWORD: '' });
    expect((await ctx.call('POST', '/api/admin/login', { password: 'x' })).status).toBe(503);
  });
});
