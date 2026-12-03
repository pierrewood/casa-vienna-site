import { randomBytes } from 'node:crypto';
import path from 'node:path';

function int(value: string | undefined, fallback: number): number {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isFinite(n) ? n : fallback;
}

export const env = {
  port: int(process.env.PORT, 3001),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  databasePath: process.env.DATABASE_PATH ?? path.resolve(process.cwd(), 'data', 'casa-vienna.db'),
  /** Password dell'area amministratore. Se vuota l'area admin è disabilitata. */
  adminPassword: process.env.ADMIN_PASSWORD ?? '',
  /** Segreto per firmare i token admin (generato a caso se assente: i login scadono al riavvio). */
  tokenSecret: process.env.ADMIN_TOKEN_SECRET || randomBytes(32).toString('hex'),
  /** URL di esportazione iCal del calendario Booking.com (Extranet → Tariffe e disponibilità → Sincronizza calendari). */
  bookingIcalUrl: process.env.BOOKING_ICAL_URL ?? '',
  /** Ogni quanti minuti sincronizzare il calendario Booking.com */
  icalSyncMinutes: int(process.env.ICAL_SYNC_MINUTES, 15),
  /** Token segreto da aggiungere all'URL del calendario esportato (?token=...) */
  icalExportToken: process.env.ICAL_EXPORT_TOKEN ?? '',
  /** URL pubblico del sito, usato nelle email */
  publicUrl: process.env.PUBLIC_URL ?? 'http://localhost:5173',
  /** Le nuove prenotazioni vengono confermate automaticamente o restano "in attesa"? */
  autoConfirm: process.env.AUTO_CONFIRM === 'true',
  smtp: {
    host: process.env.SMTP_HOST ?? '',
    port: int(process.env.SMTP_PORT, 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER ?? '',
    pass: process.env.SMTP_PASS ?? '',
    from: process.env.SMTP_FROM ?? '',
    ownerEmail: process.env.OWNER_EMAIL ?? '',
  },
};
