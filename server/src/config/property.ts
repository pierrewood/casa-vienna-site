/**
 * Dati della struttura Casa Vienna.
 *
 * ⚠️ Sostituire i valori segnati con TODO con i dati reali (gli stessi presenti
 * sull'annuncio Booking.com). Tutti i prezzi sono in centesimi di euro.
 */

export interface Season {
  /** Nome mostrato al cliente, es. "Alta stagione" */
  name: string;
  /** Inizio stagione in formato MM-DD (incluso) */
  from: string;
  /** Fine stagione in formato MM-DD (incluso) */
  to: string;
  /** Prezzo per notte in centesimi */
  nightlyPrice: number;
  /** Soggiorno minimo in notti per questa stagione (opzionale) */
  minNights?: number;
}

export interface PropertyConfig {
  name: string;
  tagline: string;
  description: string[];
  address: string;
  city: string;
  mapsUrl: string;
  bookingComUrl: string;
  contactEmail: string;
  contactPhone: string;
  checkInFrom: string;
  checkOutBy: string;
  maxGuests: number;
  /** Numero di ospiti inclusi nel prezzo base */
  includedGuests: number;
  /** Supplemento per ogni ospite oltre `includedGuests`, per notte */
  extraGuestFee: number;
  /** Prezzo base per notte (se nessuna stagione corrisponde) */
  baseNightlyPrice: number;
  cleaningFee: number;
  /** Tassa di soggiorno per adulto per notte */
  touristTaxPerAdultPerNight: number;
  /** Numero massimo di notti su cui si applica la tassa di soggiorno */
  touristTaxMaxNights: number;
  minNights: number;
  maxNights: number;
  /** Quanti giorni in anticipo minimi per prenotare (0 = anche oggi) */
  minAdvanceDays: number;
  /** Fino a quanti mesi nel futuro si accettano prenotazioni */
  bookingWindowMonths: number;
  seasons: Season[];
  amenities: string[];
  rooms: { name: string; detail: string }[];
  houseRules: string[];
  cancellationPolicy: string;
}

export const property: PropertyConfig = {
  name: 'Casa Vienna',
  tagline: 'Casa vacanze tra sole e mare, prenotata direttamente', // TODO
  description: [
    // TODO: copiare la descrizione dall'annuncio Booking.com
    'Casa Vienna è una casa indipendente su un livello, con i caratteristici soffitti a volta, ambienti luminosi e arredi accoglienti: il posto ideale per una vacanza al mare in famiglia o tra amici.',
    'Il soggiorno con divani e poltrone si apre su un soppalco in legno con due letti singoli. Completano la casa una camera matrimoniale, una cucina abitabile con tavolo da pranzo per tutti e un bagno con doccia.',
    'Prenotando direttamente da questo sito eviti le commissioni dei portali e parli subito con noi per qualsiasi esigenza.',
  ],
  address: 'Indirizzo da configurare', // TODO
  city: 'Città da configurare', // TODO
  mapsUrl: 'https://www.google.com/maps', // TODO
  bookingComUrl: 'https://www.booking.com', // TODO: link dell'annuncio Booking.com
  contactEmail: 'info@example.com', // TODO
  contactPhone: '+39 000 000 0000', // TODO
  checkInFrom: '15:00',
  checkOutBy: '10:00',
  maxGuests: 4,
  includedGuests: 2,
  extraGuestFee: 15_00,
  baseNightlyPrice: 90_00,
  cleaningFee: 40_00,
  touristTaxPerAdultPerNight: 2_00,
  touristTaxMaxNights: 7,
  minNights: 2,
  maxNights: 30,
  minAdvanceDays: 1,
  bookingWindowMonths: 12,
  seasons: [
    { name: 'Alta stagione', from: '07-01', to: '08-31', nightlyPrice: 130_00, minNights: 3 },
    { name: 'Festività', from: '12-20', to: '01-06', nightlyPrice: 120_00, minNights: 3 },
    { name: 'Media stagione', from: '04-15', to: '06-30', nightlyPrice: 100_00 },
    { name: 'Media stagione', from: '09-01', to: '10-15', nightlyPrice: 100_00 },
  ],
  amenities: [
    'Wi-Fi gratuito',
    'Aria condizionata',
    'Riscaldamento',
    'Cucina attrezzata',
    'Lavatrice',
    'TV a schermo piatto',
    'Biancheria e asciugamani',
    'Asciugacapelli',
  ],
  // Ambienti ricavati dalle foto: verificare numero di posti letto e dettagli
  rooms: [
    { name: 'Camera matrimoniale', detail: '1 letto matrimoniale' },
    { name: 'Soppalco', detail: '2 letti singoli, accesso con scala a chiocciola' },
    { name: 'Soggiorno', detail: 'Soffitti a volta, divano e poltrone' },
    { name: 'Cucina abitabile', detail: 'Tavolo da pranzo, frigorifero, forno, piano cottura' },
    { name: 'Bagno', detail: 'Box doccia, bidet' },
  ],
  houseRules: [
    'Non è consentito fumare all\'interno',
    'Feste ed eventi non consentiti',
    'Silenzio dalle 22:00 alle 8:00',
    'Animali ammessi su richiesta',
  ],
  cancellationPolicy:
    'Cancellazione gratuita fino a 14 giorni prima dell\'arrivo. Dopo tale termine viene addebitato il 50% del soggiorno.',
};
