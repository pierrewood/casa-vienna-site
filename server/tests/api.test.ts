import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { property } from '../src/config/property.js';
import { openDatabase } from '../src/db/database.js';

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

function setup(overrides: Partial<Parameters<typeof createApp>[0]> = {}) {
  return createApp({
    db: openDatabase(':memory:'),
    property,
    adminPassword: 'segreta',
    tokenSecret: 'test-secret',
    autoConfirm: false,
    bookingIcalUrl: 'https://example.test/booking.ics',
    icalExportToken: 'tok',
    fetcher: async () => BOOKING_COM_ICS,
    today: () => TODAY,
    rateLimit: false,
    ...overrides,
  });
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

describe('API pubblica', () => {
  let ctx: ReturnType<typeof setup>;
  beforeEach(() => {
    ctx = setup();
  });

  it('restituisce le informazioni della struttura', async () => {
    const res = await request(ctx.app).get('/api/property');
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Casa Vienna');
    expect(res.body.bookingWindow.firstCheckIn).toBe('2027-03-02');
  });

  it('calcola un preventivo', async () => {
    const res = await request(ctx.app)
      .post('/api/quote')
      .send({ checkIn: '2027-03-10', checkOut: '2027-03-13', adults: 3, children: 0 });
    expect(res.status).toBe(200);
    // 3 notti bassa stagione × 90€ + 1 ospite extra × 15€ × 3 + pulizia 40€ + tassa 3 adulti × 3 notti × 2€
    expect(res.body.accommodation).toBe(27000);
    expect(res.body.extraGuests).toBe(4500);
    expect(res.body.touristTax).toBe(1800);
    expect(res.body.total).toBe(27000 + 4500 + 4000 + 1800);
  });

  it('applica il soggiorno minimo stagionale', async () => {
    const res = await request(ctx.app)
      .post('/api/quote')
      .send({ checkIn: '2027-07-10', checkOut: '2027-07-12', adults: 2 });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('MIN_NIGHTS');
  });

  it('rifiuta troppi ospiti', async () => {
    const res = await request(ctx.app)
      .post('/api/quote')
      .send({ checkIn: '2027-03-10', checkOut: '2027-03-13', adults: 4, children: 1 });
    expect(res.body.code).toBe('TOO_MANY_GUESTS');
  });

  it('crea una prenotazione e impedisce la doppia prenotazione', async () => {
    const stay = { checkIn: '2027-04-01', checkOut: '2027-04-04', adults: 2, children: 0 };
    const first = await request(ctx.app).post('/api/bookings').send({ ...stay, ...guest });
    expect(first.status).toBe(201);
    expect(first.body.id).toMatch(/^CV-[A-Z0-9]{6}$/);
    expect(first.body.status).toBe('pending');

    const overlap = await request(ctx.app)
      .post('/api/bookings')
      .send({ ...guest, checkIn: '2027-04-03', checkOut: '2027-04-06', adults: 2, children: 0 });
    expect(overlap.status).toBe(409);

    // Il giorno di partenza è libero per un nuovo arrivo
    const backToBack = await request(ctx.app)
      .post('/api/bookings')
      .send({ ...guest, checkIn: '2027-04-04', checkOut: '2027-04-06', adults: 2, children: 0 });
    expect(backToBack.status).toBe(201);

    const avail = await request(ctx.app).get('/api/availability?from=2027-04-01&to=2027-04-10');
    expect(avail.body.unavailable).toEqual(['2027-04-01', '2027-04-02', '2027-04-03', '2027-04-04', '2027-04-05']);
  });

  it('valida i dati dell\'ospite', async () => {
    const res = await request(ctx.app)
      .post('/api/bookings')
      .send({ checkIn: '2027-04-01', checkOut: '2027-04-04', adults: 2, ...guest, email: 'nope', acceptTerms: false });
    expect(res.status).toBe(400);
    expect(res.body.fields.email).toBeDefined();
    expect(res.body.fields.acceptTerms).toBeDefined();
  });

  it('permette all\'ospite di consultare la prenotazione solo con codice ed email corretti', async () => {
    const created = await request(ctx.app)
      .post('/api/bookings')
      .send({ checkIn: '2027-04-01', checkOut: '2027-04-04', adults: 2, ...guest });
    const ok = await request(ctx.app)
      .post('/api/bookings/lookup')
      .send({ code: created.body.id.toLowerCase(), email: 'MARIO@example.com' });
    expect(ok.status).toBe(200);
    const ko = await request(ctx.app)
      .post('/api/bookings/lookup')
      .send({ code: created.body.id, email: 'altro@example.com' });
    expect(ko.status).toBe(404);
  });
});

describe('Sincronizzazione Booking.com', () => {
  it('importa i blocchi iCal e li rende non prenotabili', async () => {
    const ctx = setup();
    const token = (await request(ctx.app).post('/api/admin/login').send({ password: 'segreta' })).body.token;
    const sync = await request(ctx.app).post('/api/admin/sync').set('Authorization', `Bearer ${token}`);
    expect(sync.body).toMatchObject({ ok: true, events: 1 });

    const res = await request(ctx.app)
      .post('/api/bookings')
      .send({ checkIn: '2027-03-22', checkOut: '2027-03-26', adults: 2, ...guest });
    expect(res.status).toBe(409);
  });

  it('esporta le prenotazioni dirette in formato iCal protetto da token', async () => {
    const ctx = setup();
    await request(ctx.app)
      .post('/api/bookings')
      .send({ checkIn: '2027-04-01', checkOut: '2027-04-04', adults: 2, ...guest });

    expect((await request(ctx.app).get('/calendar/casa-vienna.ics')).status).toBe(403);
    const res = await request(ctx.app).get('/calendar/casa-vienna.ics?token=tok');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/calendar');
    expect(res.text).toContain('DTSTART;VALUE=DATE:20270401');
    expect(res.text).toContain('DTEND;VALUE=DATE:20270404');
    expect(res.text).not.toContain('Rossi'); // nessun dato personale
  });
});

describe('Area amministratore', () => {
  it('richiede autenticazione e gestisce gli stati', async () => {
    const ctx = setup();
    expect((await request(ctx.app).get('/api/admin/bookings')).status).toBe(401);
    expect((await request(ctx.app).post('/api/admin/login').send({ password: 'sbagliata' })).status).toBe(401);

    const { token } = (await request(ctx.app).post('/api/admin/login').send({ password: 'segreta' })).body;
    const auth = { Authorization: `Bearer ${token}` };

    const created = await request(ctx.app)
      .post('/api/bookings')
      .send({ checkIn: '2027-04-01', checkOut: '2027-04-04', adults: 2, ...guest });

    const confirmed = await request(ctx.app)
      .patch(`/api/admin/bookings/${created.body.id}`)
      .set(auth)
      .send({ status: 'confirmed' });
    expect(confirmed.body.status).toBe('confirmed');

    await request(ctx.app).patch(`/api/admin/bookings/${created.body.id}`).set(auth).send({ status: 'cancelled' });
    const avail = await request(ctx.app).get('/api/availability?from=2027-04-01&to=2027-04-10');
    expect(avail.body.unavailable).toEqual([]);

    const dash = await request(ctx.app).get('/api/admin/dashboard').set(auth);
    expect(dash.status).toBe(200);
    expect(dash.body.icalExportPath).toBe('/calendar/casa-vienna.ics?token=tok');
  });
});
