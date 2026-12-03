/** Binding e variabili d'ambiente del Worker (vedi wrangler.jsonc). */
export interface Env {
  DB: D1Database;
  ASSETS?: Fetcher;

  // Segreti (wrangler secret put ...)
  /** Password dell'area gestore. Se vuota l'area è disabilitata. */
  ADMIN_PASSWORD?: string;
  /** Stringa casuale lunga per firmare i login. */
  ADMIN_TOKEN_SECRET?: string;
  /** Token da aggiungere all'URL del calendario esportato (?token=...). */
  ICAL_EXPORT_TOKEN?: string;
  /** URL di esportazione iCal del calendario Booking.com. */
  BOOKING_ICAL_URL?: string;
  /** Chiave API di Brevo per l'invio delle email (opzionale). */
  BREVO_API_KEY?: string;

  // Variabili
  PUBLIC_URL?: string;
  /** "true" = prenotazioni confermate subito; altrimenti restano in attesa. */
  AUTO_CONFIRM?: string;
  SENDER_EMAIL?: string;
  SENDER_NAME?: string;
  OWNER_EMAIL?: string;
}
