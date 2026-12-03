import { Router, type RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import type { PropertyConfig } from '../config/property.js';
import { addDays, addMonths, diffDays } from '../lib/dates.js';
import type { BookingService } from '../services/bookings.js';
import type { Mailer } from '../services/mailer.js';
import { minNightsFor } from '../services/pricing.js';
import { availabilityQuerySchema, bookingSchema, lookupSchema, staySchema } from './validation.js';

interface Deps {
  property: PropertyConfig;
  bookings: BookingService;
  mailer: Mailer;
  today: () => string;
  rateLimit: boolean;
}

export function publicRouter({ property, bookings, mailer, today, rateLimit: limit }: Deps): Router {
  const router = Router();
  const passthrough: RequestHandler = (_req, _res, next) => next();

  const bookingLimiter = limit
    ? rateLimit({ windowMs: 15 * 60_000, limit: 10, standardHeaders: true, legacyHeaders: false })
    : passthrough;
  const lookupLimiter = limit
    ? rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: true, legacyHeaders: false })
    : passthrough;

  /** Informazioni pubbliche sulla struttura (senza dati riservati). */
  router.get('/property', (_req, res) => {
    const t = today();
    res.json({
      ...property,
      bookingWindow: {
        firstCheckIn: addDays(t, property.minAdvanceDays),
        lastCheckOut: addMonths(t, property.bookingWindowMonths),
      },
    });
  });

  /** Notti occupate in un intervallo: usato dal calendario. */
  router.get('/availability', (req, res) => {
    const { from, to } = availabilityQuerySchema.parse(req.query);
    if (diffDays(from, to) > 400 || to <= from) {
      return res.status(400).json({ error: 'Intervallo non valido', code: 'INVALID_RANGE' });
    }
    res.json({ from, to, unavailable: bookings.unavailableNights(from, to) });
  });

  /** Preventivo per un soggiorno. */
  router.post('/quote', (req, res) => {
    const stay = staySchema.parse(req.body);
    const quote = bookings.quote(stay);
    res.json({ ...quote, minNights: minNightsFor(property, stay.checkIn) });
  });

  /** Nuova prenotazione. */
  router.post('/bookings', bookingLimiter, (req, res) => {
    const { acceptTerms: _a, website: _w, ...input } = bookingSchema.parse(req.body);
    const booking = bookings.create(input);
    void mailer.bookingReceived(booking);
    res.status(201).json(booking);
  });

  /** Consultazione di una prenotazione da parte dell'ospite (codice + email). */
  router.post('/bookings/lookup', lookupLimiter, (req, res) => {
    const { code, email } = lookupSchema.parse(req.body);
    const booking = bookings.findForGuest(code, email);
    if (!booking) return res.status(404).json({ error: 'Prenotazione non trovata', code: 'NOT_FOUND' });
    res.json(booking);
  });

  return router;
}
