/**
 * Modalità anteprima: intercetta le chiamate /api/* e risponde dal browser,
 * con le stesse regole di prezzo del server. I dati non vengono salvati.
 */
import { property as config } from '../../../server/src/config/property';
import { addDays, addMonths, eachNight, rangesOverlap, today as todayRome } from '../../../server/src/lib/dates';
import { assertValidStay, calculateQuote, minNightsFor, StayError } from '../../../server/src/services/pricing';
import type { Booking, BookingStatus } from '../lib/types';

export const DEMO_PASSWORD = 'demo';

interface Block {
  start: string;
  end: string;
}

const today = () => todayRome();

// Dati creati solo quando l'anteprima si avvia
let t = '';
let externalBlocks: Block[] = [];
let bookings: Booking[] = [];

function sampleBooking(id: string, offset: number, nights: number, status: BookingStatus, who: [string, string, string]): Booking {
  const checkIn = addDays(t, offset);
  const checkOut = addDays(checkIn, nights);
  const stay = { checkIn, checkOut, adults: 2, children: 1 };
  const quote = calculateQuote(config, stay);
  const now = new Date().toISOString();
  return {
    id,
    ...stay,
    nights,
    firstName: who[0],
    lastName: who[1],
    email: who[2],
    phone: '+39 333 000 0000',
    country: 'Italia',
    arrivalTime: '17:00',
    notes: 'Prenotazione di esempio',
    totalCents: quote.total,
    quote,
    status,
    source: 'direct',
    createdAt: now,
    updatedAt: now,
  };
}


function blocked(from: string, to: string): Block[] {
  return [
    ...bookings.filter((b) => b.status !== 'cancelled').map((b) => ({ start: b.checkIn, end: b.checkOut })),
    ...externalBlocks,
  ].filter((r) => r.start < to && r.end > from);
}

const isAvailable = (a: string, b: string) => !blocked(a, b).some((r) => rangesOverlap(r.start, r.end, a, b));

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public code: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

function validateGuest(body: Record<string, unknown>) {
  const fields: Record<string, string> = {};
  const str = (k: string) => String(body[k] ?? '').trim();
  if (!str('firstName')) fields.firstName = 'Nome obbligatorio';
  if (!str('lastName')) fields.lastName = 'Cognome obbligatorio';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str('email'))) fields.email = 'Email non valida';
  if (!/^[+()\d\s.-]{6,30}$/.test(str('phone'))) fields.phone = 'Telefono non valido';
  if (body.acceptTerms !== true) fields.acceptTerms = 'È necessario accettare le condizioni';
  if (Object.keys(fields).length) throw new HttpError(400, 'Dati non validi', 'VALIDATION', fields);
}

function stayFrom(body: Record<string, unknown>) {
  return {
    checkIn: String(body.checkIn),
    checkOut: String(body.checkOut),
    adults: Number(body.adults ?? 1),
    children: Number(body.children ?? 0),
  };
}

function quote(body: Record<string, unknown>) {
  const stay = stayFrom(body);
  assertValidStay(config, stay, today());
  if (!isAvailable(stay.checkIn, stay.checkOut)) {
    throw new HttpError(409, 'Le date selezionate non sono più disponibili.', 'NOT_AVAILABLE');
  }
  return stay;
}

let tokenIssued = false;
const requireAdmin = (headers: Headers) => {
  if (!tokenIssued || headers.get('Authorization') !== 'Bearer demo-token') {
    throw new HttpError(401, 'Accesso non autorizzato', 'UNAUTHORIZED');
  }
};

function route(method: string, url: URL, body: Record<string, unknown>, headers: Headers): [number, unknown] {
  const path = url.pathname.replace(/^.*\/api/, '/api');
  const q = url.searchParams;

  if (method === 'GET' && path === '/api/property') {
    return [
      200,
      {
        ...config,
        bookingWindow: {
          firstCheckIn: addDays(today(), config.minAdvanceDays),
          lastCheckOut: addMonths(today(), config.bookingWindowMonths),
        },
      },
    ];
  }
  if (method === 'GET' && path === '/api/availability') {
    const from = q.get('from')!;
    const to = q.get('to')!;
    const nights = new Set<string>();
    for (const r of blocked(from, to)) {
      for (const n of eachNight(r.start < from ? from : r.start, r.end > to ? to : r.end)) nights.add(n);
    }
    return [200, { from, to, unavailable: [...nights].sort() }];
  }
  if (method === 'POST' && path === '/api/quote') {
    const stay = quote(body);
    return [200, { ...calculateQuote(config, stay), minNights: minNightsFor(config, stay.checkIn) }];
  }
  if (method === 'POST' && path === '/api/bookings') {
    validateGuest(body);
    const stay = quote(body);
    const qt = calculateQuote(config, stay);
    const now = new Date().toISOString();
    const id = 'CV-' + Math.random().toString(36).slice(2, 8).toUpperCase();
    const s = (k: string) => String(body[k] ?? '').trim();
    const booking: Booking = {
      id,
      ...stay,
      nights: qt.nights,
      firstName: s('firstName'),
      lastName: s('lastName'),
      email: s('email'),
      phone: s('phone'),
      country: s('country'),
      arrivalTime: s('arrivalTime'),
      notes: s('notes'),
      totalCents: qt.total,
      quote: qt,
      status: 'pending',
      source: 'direct',
      createdAt: now,
      updatedAt: now,
    };
    bookings.push(booking);
    return [201, booking];
  }
  if (method === 'POST' && path === '/api/bookings/lookup') {
    const b = bookings.find(
      (x) =>
        x.id === String(body.code).trim().toUpperCase() &&
        x.email.toLowerCase() === String(body.email).trim().toLowerCase(),
    );
    if (!b) throw new HttpError(404, 'Prenotazione non trovata', 'NOT_FOUND');
    return [200, b];
  }
  if (method === 'POST' && path === '/api/admin/login') {
    if (body.password !== DEMO_PASSWORD) throw new HttpError(401, 'Password errata (nell\'anteprima è "demo")', 'UNAUTHORIZED');
    tokenIssued = true;
    return [200, { token: 'demo-token', expiresAt: addDays(today(), 1) }];
  }
  if (path.startsWith('/api/admin/')) {
    requireAdmin(headers);
    if (method === 'GET' && path === '/api/admin/dashboard') {
      const in30 = addDays(today(), 30);
      const occupied = new Set<string>();
      for (const r of blocked(today(), in30))
        for (const n of eachNight(r.start < today() ? today() : r.start, r.end > in30 ? in30 : r.end)) occupied.add(n);
      return [
        200,
        {
          stats: {
            pending: bookings.filter((b) => b.status === 'pending' && b.checkOut >= today()).length,
            upcoming: bookings.filter((b) => b.status === 'confirmed' && b.checkIn >= today() && b.checkIn < in30).length,
            revenueConfirmed: bookings
              .filter((b) => b.status === 'confirmed' && b.checkOut >= today())
              .reduce((s, b) => s + b.totalCents, 0),
            occupiedNext30: occupied.size,
          },
          sync: {
            enabled: true,
            status: { lastRun: new Date().toISOString(), ok: true, message: 'Sincronizzazione completata', events: externalBlocks.length },
          },
          icalExportPath: '/calendar/casa-vienna.ics?token=…',
        },
      ];
    }
    if (method === 'GET' && path === '/api/admin/bookings') {
      let list = [...bookings];
      const status = q.get('status');
      if (status) list = list.filter((b) => b.status === status);
      if (q.get('upcoming') === 'true') list = list.filter((b) => b.checkOut >= today());
      return [200, list.sort((a, b) => a.checkIn.localeCompare(b.checkIn))];
    }
    const m = /^\/api\/admin\/bookings\/(.+)$/.exec(path);
    if (method === 'PATCH' && m) {
      const b = bookings.find((x) => x.id === decodeURIComponent(m[1]));
      if (!b) throw new HttpError(404, 'Prenotazione non trovata', 'NOT_FOUND');
      b.status = body.status as BookingStatus;
      b.updatedAt = new Date().toISOString();
      return [200, b];
    }
    if (method === 'POST' && path === '/api/admin/sync') {
      return [200, { ok: true, events: externalBlocks.length, message: 'Sincronizzazione completata', conflicts: [] }];
    }
  }
  throw new HttpError(404, 'Risorsa non trovata', 'NOT_FOUND');
}

export function installMockApi() {
  t = today();
  // Periodi occupati di esempio, come se arrivassero dal calendario Booking.com
  externalBlocks = [
    { start: addDays(t, 9), end: addDays(t, 13) },
    { start: addDays(t, 24), end: addDays(t, 29) },
    { start: addDays(t, 52), end: addDays(t, 56) },
  ];
  bookings = [
    sampleBooking('CV-ESEMP1', 17, 4, 'confirmed', ['Esempio', 'Confermato', 'esempio1@example.com']),
    sampleBooking('CV-ESEMP2', 38, 3, 'pending', ['Esempio', 'In attesa', 'esempio2@example.com']),
  ];
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, location.href);
    if (!url.pathname.includes('/api/')) return realFetch(input, init);
    await new Promise((r) => setTimeout(r, 120));
    const method = (init?.method ?? 'GET').toUpperCase();
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
    try {
      const [status, data] = route(method, url, body, new Headers(init?.headers));
      return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
    } catch (err) {
      const e =
        err instanceof HttpError
          ? err
          : err instanceof StayError
            ? new HttpError(err.code === 'NOT_AVAILABLE' ? 409 : 422, err.message, err.code)
            : new HttpError(500, 'Errore interno', 'INTERNAL');
      return new Response(JSON.stringify({ error: e.message, code: e.code, fields: e.fields }), {
        status: e.status,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  };
}

