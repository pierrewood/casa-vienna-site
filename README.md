# Casa Vienna: sito di prenotazione diretta

Sito web responsive (desktop e mobile, installabile come app) per le prenotazioni dirette di **Casa Vienna** (locazione turistica breve, attività non imprenditoriale), sincronizzato con il calendario di **Booking.com** per evitare doppie prenotazioni. Gira su **Cloudflare** (piano gratuito).

| Parte | Tecnologia |
|---|---|
| Frontend | React 18 + TypeScript + Vite, React Router, CSS mobile-first, PWA |
| Backend | Cloudflare Workers + [Hono](https://hono.dev) + TypeScript, validazione Zod |
| Database | Cloudflare D1 (compatibile SQLite) |
| Sincronizzazione | Calendario iCal bidirezionale con Booking.com, ogni 15 minuti (Cron Trigger) |
| Email | [Brevo](https://www.brevo.com) (piano gratuito, 300 email/giorno), opzionale |
| Test | Vitest |

## Funzionalità

**Ospiti**
- Home con descrizione, ambienti, galleria con visualizzatore a schermo intero, servizi, regole, prezzi e posizione
- Calendario con date occupate (prenotazioni dirette e Booking.com), soggiorno minimo, preventivo in tempo reale
- Prezzi stagionali, supplemento ospiti extra, pulizia finale, tassa di soggiorno
- Modulo prenotazione con validazione e protezione anti-spam, codice prenotazione `CV-XXXXXX`
- Pagina "La mia prenotazione" (codice + email)

**Gestore** (`/admin`)
- Statistiche, elenco prenotazioni con filtri, conferma e cancellazione (con email all'ospite)
- Stato della sincronizzazione Booking.com e pulsante "Sincronizza ora"
- URL del calendario da copiare nell'Extranet di Booking.com

**Sicurezza**
- Il controllo disponibilità e l'inserimento avvengono in un'unica istruzione atomica: due ospiti non possono prenotare le stesse date nello stesso momento
- Limitazione dei tentativi per login, prenotazioni e ricerche
- Token di accesso firmati, header di sicurezza, nessun dato personale nel calendario esportato

## Costi

| Voce | Costo |
|---|---|
| Cloudflare Workers + D1 + Cron (piano Free) | 0 € |
| Dominio `.it` (registrar italiano, es. Aruba, Register.it, Netsons) | circa 10 € / anno |
| Email con Brevo (piano Free) | 0 € |

## Sviluppo in locale

```bash
npm install
cp server/.dev.vars.example server/.dev.vars    # password di prova, token, ecc.
npm run db:migrate:local                       # crea il database locale
npm run dev
```
- Sito: http://localhost:5173 (anche dal telefono sulla stessa rete Wi-Fi, all'IP del PC)
- API (Worker locale): http://localhost:8787
- Test: `npm test` · Controllo tipi: `npm run typecheck`

Per provare la sincronizzazione in locale: con `npm run dev` attivo,
`curl -X POST "http://localhost:8787/cdn-cgi/local/explorer/api/local/scheduled?worker=casa-vienna" -H "content-type: application/json" -d '{"cron":"*/15 * * * *"}'`.

## Pubblicazione su Cloudflare (una volta sola)

1. **Account**: crea un account gratuito su https://dash.cloudflare.com e accedi da terminale:
   ```bash
   npx wrangler login
   ```
2. **Database**:
   ```bash
   cd server
   npx wrangler d1 create casa-vienna
   ```
   Copia il `database_id` mostrato e incollalo in `server/wrangler.jsonc` (al posto di `00000000-...`). Poi crea le tabelle:
   ```bash
   npm run db:migrate:remote
   ```
3. **Segreti** (ognuno chiede il valore da incollare):
   ```bash
   npx wrangler secret put ADMIN_PASSWORD        # password dell'area gestore
   npx wrangler secret put ADMIN_TOKEN_SECRET    # stringa casuale lunga (es. openssl rand -hex 32)
   npx wrangler secret put ICAL_EXPORT_TOKEN     # altra stringa casuale
   npx wrangler secret put BOOKING_ICAL_URL      # URL di esportazione del calendario Booking.com
   npx wrangler secret put BREVO_API_KEY         # opzionale, per le email
   ```
4. **Impostazioni** in `server/wrangler.jsonc` → `vars`: `PUBLIC_URL`, `SENDER_EMAIL` (mittente verificato su Brevo), `OWNER_EMAIL` (dove ricevi le notifiche), `AUTO_CONFIRM`.
5. **Pubblica** (dalla cartella principale):
   ```bash
   npm run deploy
   ```
   Il sito è online su `https://casa-vienna.it` (l'indirizzo `*.workers.dev` è disattivato in `wrangler.jsonc`); l'area gestore è su `https://casa-vienna.it/admin`.

**Aggiornamenti automatici da GitHub (facoltativo)**: in Cloudflare → *Workers & Pages* → *casa-vienna* → *Settings* → *Build*, collega il repository GitHub. Imposta come comando di build `npm ci && npm run build`, come comando di deploy `npx wrangler deploy` e come cartella `server`. Ogni push su `main` pubblicherà il sito.

### Dominio personalizzato (es. casavienna.it)

1. Registra il dominio presso un registrar italiano (Cloudflare non vende ancora i `.it`).
2. In Cloudflare → *Add a domain*, inserisci il dominio e scegli il piano Free; Cloudflare ti indica due nameserver.
3. Nel pannello del registrar sostituisci i nameserver con quelli di Cloudflare (l'attivazione può richiedere qualche ora).
4. In `server/wrangler.jsonc` togli il commento a `"routes": [{ "pattern": "casavienna.it", "custom_domain": true }]`, aggiorna `PUBLIC_URL` e rilancia `npm run deploy`. HTTPS è automatico.

### Email con Brevo (facoltativo)

1. Crea un account gratuito su https://www.brevo.com e verifica il mittente (o meglio il dominio, per non finire nello spam).
2. Crea una chiave API (*SMTP & API* → *API keys*) e salvala con `npx wrangler secret put BREVO_API_KEY`.
3. Imposta `SENDER_EMAIL` e `OWNER_EMAIL` in `wrangler.jsonc` e ripubblica.

Senza chiave il sito funziona ugualmente: le email vengono solo registrate nei log del Worker.

## Collegare Booking.com (sincronizzazione calendari)

Nell'**Extranet di Booking.com** → *Tariffe e disponibilità* → *Sincronizza calendari*:

1. **Booking.com → sito**: *Esporta calendario*, copia l'URL `.ics` e salvalo con `npx wrangler secret put BOOKING_ICAL_URL`. Il Worker lo legge ogni 15 minuti e blocca quelle date sul sito.
2. **Sito → Booking.com**: *Importa calendario* e incolla l'URL mostrato nell'area gestore, cioè
   `https://TUO-DOMINIO/calendar/casa-vienna.ics?token=ICAL_EXPORT_TOKEN`.
   Contiene solo le date, nessun dato personale.

> Booking.com aggiorna i calendari importati con una certa cadenza (di solito ogni poche ore). Per ridurre il rischio di overbooking conviene lasciare `AUTO_CONFIRM` a `"false"` e confermare manualmente dall'area gestore: se una sincronizzazione trova sovrapposizioni, l'area gestore le segnala.

## Personalizzazione

- **Dati della casa, prezzi e stagioni**: `server/src/config/property.ts` (i valori da completare sono segnati con `TODO`; i prezzi sono in centesimi)
- **Foto**: in `client/public/photos/` (versioni `-800.jpg` e `-1600.jpg`), elencate in `client/src/lib/gallery.ts`
- **Colori e font**: variabili in cima a `client/src/styles/global.css`

## Anteprima dimostrativa

`npm run build:demo -w client` crea in `client/dist-demo/` una versione del sito che funziona senza server, con dati di esempio simulati nel browser (password area gestore: `demo`). Non è inclusa nella build di produzione.

## Struttura

```
server/
  wrangler.jsonc   configurazione Cloudflare (D1, cron, asset, variabili)
  migrations/      schema del database D1
  src/worker.ts    ingresso del Worker (richieste + sincronizzazione pianificata)
  src/app.ts       API (Hono)
  src/config/      dati della struttura (property.ts)
  src/services/    prezzi, prenotazioni, iCal, sincronizzazione, email
client/src
  pages/           Home, Prenota, La mia prenotazione, Admin
  components/      calendario, contatori ospiti, riepilogo prezzo, galleria, layout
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
