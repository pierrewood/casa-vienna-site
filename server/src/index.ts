import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { property } from './config/property.js';
import { openDatabase } from './db/database.js';
import { Mailer } from './services/mailer.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const staticDir = process.env.STATIC_DIR ?? path.resolve(here, '../../client/dist');

const db = openDatabase(env.databasePath);
const mailer = new Mailer({ ...env.smtp, publicUrl: env.publicUrl }, property);

const { app, sync } = createApp({
  db,
  property,
  adminPassword: env.adminPassword,
  tokenSecret: env.tokenSecret,
  autoConfirm: env.autoConfirm,
  bookingIcalUrl: env.bookingIcalUrl,
  icalExportToken: env.icalExportToken,
  mailer,
  staticDir,
});

const server = app.listen(env.port, () => {
  console.info(`🏡 ${property.name} API in ascolto su http://localhost:${env.port}`);
  if (!env.adminPassword) console.warn('⚠️  ADMIN_PASSWORD non impostata: area amministratore disabilitata.');
  if (!process.env.ADMIN_TOKEN_SECRET) console.warn('⚠️  ADMIN_TOKEN_SECRET non impostato: i login scadono al riavvio.');
  if (sync.enabled) console.info(`🔄 Sincronizzazione Booking.com ogni ${env.icalSyncMinutes} minuti`);
  else console.warn('⚠️  BOOKING_ICAL_URL non impostato: calendario Booking.com non sincronizzato.');
});

sync.start(env.icalSyncMinutes);

function shutdown() {
  sync.stop();
  server.close(() => {
    db.close();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
