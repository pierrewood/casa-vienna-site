import { Router, type RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import { checkPassword, issueToken, requireAdmin } from '../lib/auth.js';
import type { BookingService, BookingStatus } from '../services/bookings.js';
import type { CalendarSyncService } from '../services/calendarSync.js';
import type { Mailer } from '../services/mailer.js';
import { loginSchema, statusSchema } from './validation.js';

interface Deps {
  bookings: BookingService;
  sync: CalendarSyncService;
  mailer: Mailer;
  adminPassword: string;
  tokenSecret: string;
  icalExportPath: string;
  rateLimit: boolean;
}

export function adminRouter(deps: Deps): Router {
  const { bookings, sync, mailer, adminPassword, tokenSecret } = deps;
  const router = Router();

  const loginLimiter: RequestHandler = deps.rateLimit
    ? rateLimit({ windowMs: 15 * 60_000, limit: 10, standardHeaders: true, legacyHeaders: false })
    : (_req, _res, next) => next();

  router.post('/login', loginLimiter, (req, res) => {
    if (!adminPassword) {
      return res
        .status(503)
        .json({ error: 'Area amministratore non configurata (impostare ADMIN_PASSWORD)', code: 'ADMIN_DISABLED' });
    }
    const { password } = loginSchema.parse(req.body);
    if (!checkPassword(password, adminPassword)) {
      return res.status(401).json({ error: 'Password errata', code: 'UNAUTHORIZED' });
    }
    res.json(issueToken(tokenSecret));
  });

  router.use(requireAdmin(tokenSecret));

  router.get('/dashboard', (_req, res) => {
    res.json({
      stats: bookings.stats(),
      sync: { enabled: sync.enabled, status: sync.status() },
      icalExportPath: deps.icalExportPath,
    });
  });

  router.get('/bookings', (req, res) => {
    const status = ['pending', 'confirmed', 'cancelled'].includes(String(req.query.status))
      ? (req.query.status as BookingStatus)
      : undefined;
    res.json(bookings.list({ status, upcomingOnly: req.query.upcoming === 'true' }));
  });

  router.get('/blocks', (req, res) => {
    const from = String(req.query.from ?? '');
    const to = String(req.query.to ?? '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
      return res.status(400).json({ error: 'Parametri from/to obbligatori', code: 'INVALID_RANGE' });
    }
    res.json(bookings.blockedRanges(from, to));
  });

  router.patch('/bookings/:id', (req, res) => {
    const { status } = statusSchema.parse(req.body);
    const before = bookings.get(req.params.id);
    const booking = bookings.updateStatus(req.params.id, status);
    if (!booking) return res.status(404).json({ error: 'Prenotazione non trovata', code: 'NOT_FOUND' });
    if (before?.status !== booking.status) void mailer.statusChanged(booking);
    res.json(booking);
  });

  router.post('/sync', async (_req, res) => {
    res.json(await sync.syncBookingCom());
  });

  return router;
}
