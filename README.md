# Casa Vienna: sito di prenotazione diretta

Sito web responsive (desktop e mobile, installabile come app) per le prenotazioni dirette della casa vacanze **Casa Vienna**, sincronizzato con il calendario di **Booking.com** per evitare doppie prenotazioni.

| Parte | Tecnologia |
|---|---|
| Frontend | React 18 + TypeScript + Vite, React Router, CSS mobile-first, PWA (manifest) |
| Backend | Node.js 22 + Express + TypeScript, validazione Zod, SQLite (`node:sqlite`) |
| Integrazione | Sincronizzazione bidirezionale iCal con Booking.com |
| Test | Vitest + Supertest |

## Funzionalità

**Ospiti**
- Home con descrizione, ambienti, galleria, servizi, regole, prezzi e posizione
- Calendario con date occupate (prenotazioni dirette e Booking.com), soggiorno minimo, preventivo in tempo reale
- Prezzi stagionali, supplemento ospiti extra, pulizia finale, tassa di soggiorno
- Modulo prenotazione con validazione e protezione anti-spam, codice prenotazione `CV-XXXXXX`
- Pagina "La mia prenotazione" (codice + email)
- Su mobile: barra fissa con prezzo e pulsante, menu a scomparsa, calendario a 1 mese, installabile sulla schermata Home

**Gestore** (`/admin`)
- Login con password
- Statistiche: richieste da confermare, arrivi, occupazione a 30 giorni, incasso
- Elenco prenotazioni con filtri; conferma e cancellazione (con email all'ospite)
- Stato della sincronizzazione Booking.com e pulsante "Sincronizza ora"
- URL del calendario da copiare nell'Extranet di Booking.com

## Avvio rapido

```bash
npm install
cp server/.env.example server/.env   # imposta almeno ADMIN_PASSWORD
npm run dev
```
- Sito: http://localhost:5173 (raggiungibile anche dal telefono sulla stessa rete Wi-Fi, all'indirizzo IP del PC)
- API: http://localhost:3001

Altri comandi: `npm test`, `npm run typecheck`, `npm run build && npm start` (produzione: il server serve anche il frontend sulla porta 3001).

## Collegare Booking.com (sincronizzazione calendari)

Nell'**Extranet di Booking.com** → *Tariffe e disponibilità* → *Sincronizza calendari*:

1. **Booking.com → sito**: scegli *Esporta calendario*, copia l'URL `.ics` e mettilo in `BOOKING_ICAL_URL` nel file `.env`. Il server lo legge ogni `ICAL_SYNC_MINUTES` minuti (predefinito 15) e blocca quelle date sul sito.
2. **Sito → Booking.com**: scegli *Importa calendario* e incolla l'URL mostrato nell'area gestore, cioè
   `https://TUO-DOMINIO/calendar/casa-vienna.ics?token=ICAL_EXPORT_TOKEN`.
   Booking.com chiuderà le date prenotate direttamente sul sito. L'URL contiene solo le date, nessun dato personale.

> Booking.com aggiorna i calendari importati con una certa cadenza (di solito ogni poche ore). Per ridurre il rischio di overbooking conviene lasciare `AUTO_CONFIRM=false` e confermare manualmente dall'area gestore: se una sincronizzazione trova sovrapposizioni, l'area gestore le segnala.

## Personalizzazione

- **Dati della casa, prezzi e stagioni**: `server/src/config/property.ts` (i valori da completare sono segnati con `TODO`; i prezzi sono in centesimi)
- **Foto**: copiale in `client/public/photos/` ed elencale in `client/src/lib/gallery.ts` (la prima diventa l'immagine di copertina)
- **Colori e font**: variabili in cima a `client/src/styles/global.css`
- **Email**: configura `SMTP_*` e `OWNER_EMAIL` per ricevere le notifiche (senza SMTP le email vengono solo scritte nel log)

## Pubblicazione

Serve un hosting Node.js con disco persistente (per il database SQLite) e HTTPS. Con Docker:

```bash
docker build -t casa-vienna .
docker run -d -p 3001:3001 -v casa-vienna-data:/data --env-file server/.env casa-vienna
```

Va bene qualsiasi servizio che esegue container con un volume (Render, Fly.io, Railway, una VPS con Caddy o Nginx come reverse proxy HTTPS). Imposta `PUBLIC_URL` sul dominio definitivo.

## Struttura

```
server/src
  config/      dati struttura (property.ts) e variabili d'ambiente
  db/          schema SQLite
  services/    prezzi, prenotazioni, iCal, sincronizzazione, email
  routes/      API pubbliche e admin, validazione
client/src
  pages/       Home, Prenota, La mia prenotazione, Admin
  components/  calendario, contatori ospiti, riepilogo prezzo, layout
```

## API

| Metodo | Percorso | Descrizione |
|---|---|---|
| GET | `/api/property` | Dati pubblici della struttura |
| GET | `/api/availability?from&to` | Notti occupate |
| POST | `/api/quote` | Preventivo |
| POST | `/api/bookings` | Nuova prenotazione |
| POST | `/api/bookings/lookup` | Consultazione (codice + email) |
| GET | `/calendar/casa-vienna.ics?token=` | Calendario iCal per Booking.com |
| POST | `/api/admin/login` | Login gestore |
| GET | `/api/admin/dashboard`, `/api/admin/bookings` | Statistiche ed elenco |
| PATCH | `/api/admin/bookings/:id` | Cambia stato |
| POST | `/api/admin/sync` | Sincronizza ora con Booking.com |
