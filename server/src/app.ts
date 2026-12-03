import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { ZodError } from 'zod';
import type { PropertyConfig } from './config/property.js';
import type { Db } from './db/database.js';
import { today as defaultToday } from './lib/dates.js';
import { adminRouter } from './routes/admin.js';
import { publicRouter } from './routes/public.js';
import { BookingService } from './services/bookings.js';
import { CalendarSyncService } from './services/calendarSync.js';
import { Mailer } from './services/mailer.js';
import { StayError } from './services/pricing.js';

export interface AppOptions {
  db: Db;
  property: PropertyConfig;
  adminPassword: string;
  tokenSecret: string;
  autoConfirm: boolean;
  bookingIcalUrl: string;
  icalExportToken: string;
  mailer?: Mailer;
  fetcher?: (url: string) => Promise<string>;
  today?: () => string;
  /** Cartella della build del frontend da servire (produzione). */
  staticDir?: string;
  rateLimit?: boolean;
}

export function createApp(opts: AppOptions) {
  const today = opts.today ?? (() => defaultToday());
  const bookings = new BookingService(opts.db, opts.property, { autoConfirm: opts.autoConfirm, today });
  const sync = new CalendarSyncService(opts.db, {
    icalUrl: opts.bookingIcalUrl,
    fetcher: opts.fetcher,
    calendarName: opts.property.name,
  });
  const mailer =
    opts.mailer ??
    new Mailer(
      { host: '', port: 0, secure: false, user: '', pass: '', from: '', ownerEmail: '', publicUrl: '' },
      opts.property,
    );
  const icalExportPath = `/calendar/casa-vienna.ics${opts.icalExportToken ? `?token=${opts.icalExportToken}` : ''}`;
  const rateLimit = opts.rateLimit ?? true;

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'img-src': ["'self'", 'data:', 'https:'],
        },
      },
    }),
  );
  app.use(express.json({ limit: '50kb' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.use('/api', publicRouter({ property: opts.property, bookings, mailer, today, rateLimit }));
  app.use(
    '/api/admin',
    adminRouter({
      bookings,
      sync,
      mailer,
      adminPassword: opts.adminPassword,
      tokenSecret: opts.tokenSecret,
      icalExportPath,
      rateLimit,
    }),
  );

  /** Calendario iCal da importare su Booking.com (Extranet → Sincronizza calendari → Importa). */
  app.get('/calendar/casa-vienna.ics', (req, res) => {
    if (opts.icalExportToken && req.query.token !== opts.icalExportToken) {
      return res.status(403).send('Forbidden');
    }
    res.type('text/calendar; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.send(sync.exportIcal());
  });

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Risorsa non trovata', code: 'NOT_FOUND' }));

  if (opts.staticDir && fs.existsSync(opts.staticDir)) {
    const indexHtml = path.join(opts.staticDir, 'index.html');
    app.use(express.static(opts.staticDir, { index: false, maxAge: '7d' }));
    // Fallback SPA: tutte le altre rotte servono index.html
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(indexHtml);
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) {
      const fields = Object.fromEntries(err.issues.map((i) => [i.path.join('.') || '_', i.message]));
      return res.status(400).json({ error: 'Dati non validi', code: 'VALIDATION', fields });
    }
    if (err instanceof StayError) {
      return res.status(err.code === 'NOT_AVAILABLE' ? 409 : 422).json({ error: err.message, code: err.code });
    }
    if (err instanceof SyntaxError && 'body' in err) {
      return res.status(400).json({ error: 'JSON non valido', code: 'BAD_JSON' });
    }
    console.error(err);
    res.status(500).json({ error: 'Errore interno del server', code: 'INTERNAL' });
  });

  return { app, bookings, sync };
}
