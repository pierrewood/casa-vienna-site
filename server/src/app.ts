import { Hono, type Context } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import { ZodError } from 'zod';
import { localizedProperty, property as defaultProperty, type Lang, type PropertyConfig } from './config/property.js';
import type { Env } from './env.js';
import { checkPassword, issueToken, verifyToken } from './lib/auth.js';
import { addDays, addMonths, diffDays, today as defaultToday } from './lib/dates.js';
import { allow } from './lib/rateLimit.js';
import {
  availabilityQuerySchema,
  bookingSchema,
  lookupSchema,
  loginSchema,
  staySchema,
  statusSchema,
} from './routes/validation.js';
import { BookingService, type BookingStatus } from './services/bookings.js';
import { CalendarSyncService, type Fetcher } from './services/calendarSync.js';
import { Mailer } from './services/mailer.js';
import { minNightsFor, StayError } from './services/pricing.js';

export interface AppOptions {
  property?: PropertyConfig;
  today?: () => string;
  fetcher?: Fetcher;
  /** Disattiva la limitazione dei tentativi (test). */
  rateLimit?: boolean;
}

/** Servizi costruiti a partire dai binding del Worker. */
export function services(env: Env, opts: AppOptions = {}) {
  const property = opts.property ?? defaultProperty;
  const today = opts.today ?? (() => defaultToday());
  return {
    property,
    today,
    bookings: new BookingService(env.DB, property, { autoConfirm: env.AUTO_CONFIRM === 'true', today }),
    sync: new CalendarSyncService(env.DB, {
      icalUrl: env.BOOKING_ICAL_URL ?? '',
      fetcher: opts.fetcher,
      calendarName: property.name,
    }),
    mailer: new Mailer(
      {
        apiKey: env.BREVO_API_KEY ?? '',
        senderEmail: env.SENDER_EMAIL ?? '',
        senderName: env.SENDER_NAME ?? '',
        ownerEmail: env.OWNER_EMAIL ?? '',
        publicUrl: env.PUBLIC_URL ?? '',
      },
      property,
    ),
  };
}

type Services = ReturnType<typeof services>;
type AppEnv = { Bindings: Env; Variables: { s: Services } };

const json = <T>(c: Context, schema: { parse: (v: unknown) => T }) =>
  c.req.json().then(schema.parse, (err) => {
    if (err instanceof ZodError) throw err;
    throw new BadRequest('JSON non valido');
  });

class BadRequest extends Error {}

/** Lingua della richiesta: intestazione X-Lang o parametro ?lang= (predefinita: italiano). */
const langOf = (c: Context): Lang => (c.req.header('x-lang') === 'en' || c.req.query('lang') === 'en' ? 'en' : 'it');

/** Messaggi di errore in inglese per i codici restituiti dall'API (i numeri vengono dal messaggio italiano). */
const EN_ERRORS: Record<string, (n: string) => string> = {
  INVALID_RANGE: () => 'The departure date must be after the arrival date.',
  TOO_SOON: (n) => (n ? `Online bookings require at least ${n} day(s) notice.` : 'The arrival date cannot be in the past.'),
  TOO_FAR: (n) => `You can book at most ${n} months in advance.`,
  MIN_NIGHTS: (n) => `The minimum stay for these dates is ${n} nights.`,
  MAX_NIGHTS: (n) => `The maximum stay is ${n} nights.`,
  NO_ADULTS: () => 'At least one adult is required.',
  TOO_MANY_GUESTS: (n) => `The house can accommodate up to ${n} guests.`,
  NOT_AVAILABLE: () => 'The selected dates are no longer available.',
  RATE_LIMITED: () => 'Too many attempts. Please try again in a few minutes.',
  NOT_FOUND: () => 'Booking not found',
  VALIDATION: () => 'Invalid data',
  BAD_JSON: () => 'Invalid request',
  INTERNAL: () => 'Internal server error',
};
const EN_FIELDS: Record<string, string> = {
  firstName: 'First name is required',
  lastName: 'Last name is required',
  email: 'Invalid email',
  phone: 'Invalid phone number',
  acceptTerms: 'You must accept the booking conditions',
};
export function translateError(code: string, message: string, lang: Lang): string {
  if (lang !== 'en') return message;
  const n = /\d+/.exec(message)?.[0] ?? '';
  return EN_ERRORS[code]?.(n) ?? message;
}

/** Esegue un'attività dopo la risposta (email) senza bloccare l'utente. */
function background(c: Context, task: Promise<unknown>) {
  try {
    c.executionCtx.waitUntil(task);
  } catch {
    void task; // fuori da un Worker (test)
  }
}

export function createApp(opts: AppOptions = {}) {
  const app = new Hono<AppEnv>();
  const limitsOn = opts.rateLimit ?? true;

  const clientIp = (c: Context) => c.req.header('cf-connecting-ip') ?? 'local';
  const limited = async (c: Context<AppEnv>, name: string, limit: number) =>
    limitsOn && !(await allow(c.env.DB, `${name}:${clientIp(c)}`, limit, 15 * 60_000));
  const tooMany = (c: Context) =>
    c.json({ error: translateError('RATE_LIMITED', 'Troppi tentativi. Riprova tra qualche minuto.', langOf(c)), code: 'RATE_LIMITED' }, 429);

  app.use('*', secureHeaders());
  app.use('*', async (c, next) => {
    c.set('s', services(c.env, opts));
    await next();
  });

  app.get('/api/health', (c) => c.json({ ok: true }));

  // ---------- API pubbliche ----------
  app.get('/api/property', (c) => {
    const { property, today } = c.var.s;
    const t = today();
    return c.json({
      ...localizedProperty(property, langOf(c)),
      bookingWindow: {
        firstCheckIn: addDays(t, property.minAdvanceDays),
        lastCheckOut: addMonths(t, property.bookingWindowMonths),
      },
    });
  });

  app.get('/api/availability', async (c) => {
    const { from, to } = availabilityQuerySchema.parse(c.req.query());
    if (diffDays(from, to) > 400 || to <= from) {
      return c.json({ error: 'Intervallo non valido', code: 'INVALID_RANGE' }, 400);
    }
    return c.json({ from, to, unavailable: await c.var.s.bookings.unavailableNights(from, to) });
  });

  app.post('/api/quote', async (c) => {
    const stay = await json(c, staySchema);
    const quote = await c.var.s.bookings.quote(stay);
    return c.json({ ...quote, minNights: minNightsFor(c.var.s.property, stay.checkIn) });
  });

  app.post('/api/bookings', async (c) => {
    if (await limited(c, 'booking', 10)) return tooMany(c);
    const { acceptTerms: _a, website: _w, ...input } = await json(c, bookingSchema);
    const booking = await c.var.s.bookings.create({ ...input, lang: langOf(c) });
    background(c, c.var.s.mailer.bookingReceived(booking));
    return c.json(booking, 201);
  });

  app.post('/api/bookings/lookup', async (c) => {
    if (await limited(c, 'lookup', 30)) return tooMany(c);
    const { code, email } = await json(c, lookupSchema);
    const booking = await c.var.s.bookings.findForGuest(code, email);
    if (!booking) return c.json({ error: translateError('NOT_FOUND', 'Prenotazione non trovata', langOf(c)), code: 'NOT_FOUND' }, 404);
    return c.json(booking);
  });

  // ---------- Calendario per Booking.com ----------
  app.get('/calendar/casa-vienna.ics', async (c) => {
    const token = c.env.ICAL_EXPORT_TOKEN;
    if (token && c.req.query('token') !== token) return c.text('Forbidden', 403);
    return c.body(await c.var.s.sync.exportIcal(), 200, {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Cache-Control': 'no-cache',
    });
  });

  // ---------- Area gestore ----------
  app.post('/api/admin/login', async (c) => {
    const expected = c.env.ADMIN_PASSWORD ?? '';
    if (!expected || !c.env.ADMIN_TOKEN_SECRET) {
      return c.json(
        { error: 'Area gestore non configurata (impostare ADMIN_PASSWORD e ADMIN_TOKEN_SECRET)', code: 'ADMIN_DISABLED' },
        503,
      );
    }
    if (await limited(c, 'login', 10)) return tooMany(c);
    const { password } = await json(c, loginSchema);
    if (!(await checkPassword(password, expected))) {
      return c.json({ error: 'Password errata', code: 'UNAUTHORIZED' }, 401);
    }
    return c.json(await issueToken(c.env.ADMIN_TOKEN_SECRET));
  });

  app.use('/api/admin/*', async (c, next) => {
    const header = c.req.header('authorization') ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    const secret = c.env.ADMIN_TOKEN_SECRET;
    if (secret && token && (await verifyToken(token, secret))) return next();
    return c.json({ error: 'Accesso non autorizzato', code: 'UNAUTHORIZED' }, 401);
  });

  app.get('/api/admin/dashboard', async (c) => {
    const { bookings, sync } = c.var.s;
    const token = c.env.ICAL_EXPORT_TOKEN;
    return c.json({
      stats: await bookings.stats(),
      sync: { enabled: sync.enabled, status: await sync.status() },
      icalExportPath: `/calendar/casa-vienna.ics${token ? `?token=${encodeURIComponent(token)}` : ''}`,
    });
  });

  app.get('/api/admin/bookings', async (c) => {
    const s = c.req.query('status');
    const status = s && ['pending', 'confirmed', 'cancelled'].includes(s) ? (s as BookingStatus) : undefined;
    return c.json(await c.var.s.bookings.list({ status, upcomingOnly: c.req.query('upcoming') === 'true' }));
  });

  app.get('/api/admin/blocks', async (c) => {
    const { from, to } = availabilityQuerySchema.parse(c.req.query());
    return c.json(await c.var.s.bookings.blockedRanges(from, to));
  });

  app.patch('/api/admin/bookings/:id', async (c) => {
    const { status } = await json(c, statusSchema);
    const { bookings, mailer } = c.var.s;
    const before = await bookings.get(c.req.param('id'));
    const booking = await bookings.updateStatus(c.req.param('id'), status);
    if (!booking) return c.json({ error: translateError('NOT_FOUND', 'Prenotazione non trovata', langOf(c)), code: 'NOT_FOUND' }, 404);
    if (before?.status !== booking.status) background(c, mailer.statusChanged(booking));
    return c.json(booking);
  });

  app.post('/api/admin/sync', async (c) => c.json(await c.var.s.sync.syncBookingCom()));

  app.all('/api/*', (c) => c.json({ error: 'Risorsa non trovata', code: 'NOT_FOUND' }, 404));
  app.all('/calendar/*', (c) => c.text('Not found', 404));

  app.onError((err, c) => {
    if (err instanceof ZodError) {
      const en = langOf(c) === 'en';
      const fields = Object.fromEntries(
        err.issues.map((i) => {
          const key = i.path.join('.') || '_';
          return [key, en ? (EN_FIELDS[key] ?? 'Invalid value') : i.message];
        }),
      );
      return c.json({ error: translateError('VALIDATION', 'Dati non validi', langOf(c)), code: 'VALIDATION', fields }, 400);
    }
    if (err instanceof StayError) {
      return c.json({ error: translateError(err.code, err.message, langOf(c)), code: err.code }, err.code === 'NOT_AVAILABLE' ? 409 : 422);
    }
    if (err instanceof BadRequest) return c.json({ error: translateError('BAD_JSON', err.message, langOf(c)), code: 'BAD_JSON' }, 400);
    console.error(err);
    return c.json({ error: translateError('INTERNAL', 'Errore interno del server', langOf(c)), code: 'INTERNAL' }, 500);
  });

  return app;
}
