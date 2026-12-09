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
  postalCode: string;
  mapsUrl: string;
  /** Coordinate della casa (da Google Maps), utili per mappe e dati strutturati SEO */
  geo: { lat: number; lng: number };
  bookingComUrl: string;
  airbnbUrl: string;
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
  /** Distanze dalle principali mete del Salento, mostrate nella sezione Posizione */
  distances: { place: string; distance: string }[];
  houseRules: string[];
  cancellationPolicy: string;
}

export const property: PropertyConfig = {
  name: 'Casa Vienna',
  tagline: 'Nel cuore del Salento, tra il mare Ionio e l\'Adriatico',
  description: [
    'Casa Vienna si trova a Salice Salentino, terra del celebre vino Negroamaro, in una posizione davvero centrale nel Salento: il punto di partenza ideale per scoprire ogni giorno un angolo diverso della penisola, senza mai cambiare alloggio.',
    'In circa 20 minuti d\'auto si raggiungono le spiagge di sabbia bianca e il mare cristallino della costa ionica, da Porto Cesareo a Punta Prosciutto. Lecce, con il suo centro barocco, Piazza Sant\'Oronzo e il Duomo, è a circa 20 km, mentre il litorale adriatico, Gallipoli, Otranto e Santa Maria di Leuca sono tutti comodamente raggiungibili in giornata. L\'aeroporto di Brindisi dista 39 km.',
    'La casa, con giardino e terrazza, ha i caratteristici soffitti a volta e ambienti luminosi e climatizzati: 2 camere da letto (una matrimoniale e un soppalco in legno con due letti singoli), un soggiorno con divani e poltrone, una cucina abitabile attrezzata con frigorifero e un bagno con bidet e asciugacapelli. Lenzuola e asciugamani sono inclusi. Davanti a casa si parcheggia gratuitamente in strada, in un\'area separata dalla carreggiata e protetta da marciapiede e aiuole.',
    'Prenotando direttamente da questo sito eviti le commissioni dei portali e parli subito con noi per qualsiasi esigenza.',
  ],
  address: 'Via Maria Cristina di Savoia, 115',
  city: 'Salice Salentino (LE) · Salento',
  postalCode: '73015',
  mapsUrl: 'https://maps.app.goo.gl/FasoBjMzJkxbv1U27',
  geo: { lat: 40.3870362, lng: 17.9606711 },
  bookingComUrl: 'https://www.booking.com/hotel/it/casa-vienna.it.html',
  airbnbUrl: 'https://www.airbnb.it/h/casavienna',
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
    'Biancheria e asciugamani',
    'Asciugacapelli',
    'Giardino',
    'Terrazza',
    'Parcheggio gratuito in strada',
  ],
  // Ambienti ricavati dalle foto: verificare numero di posti letto e dettagli
  rooms: [
    { name: 'Camera matrimoniale', detail: '1 letto matrimoniale' },
    { name: 'Soppalco', detail: '2 letti singoli, accesso con scala a chiocciola' },
    { name: 'Soggiorno', detail: 'Soffitti a volta, divano e poltrone' },
    { name: 'Cucina abitabile', detail: 'Tavolo da pranzo, frigorifero, forno, piano cottura' },
    { name: 'Bagno', detail: 'Box doccia, bidet' },
  ],
  // Fonte: annuncio Booking.com (Lecce, aeroporto); le altre distanze sono stradali indicative
  distances: [
    { place: 'Mare Ionio – Porto Cesareo', distance: 'circa 18 km' },
    { place: 'Lecce – Duomo e centro barocco', distance: '20 km' },
    { place: 'Mare Adriatico – San Cataldo', distance: 'circa 35 km' },
    { place: 'Aeroporto di Brindisi', distance: '39 km' },
    { place: 'Gallipoli', distance: 'circa 45 km' },
    { place: 'Otranto', distance: 'circa 65 km' },
    { place: 'Santa Maria di Leuca', distance: 'circa 85 km' },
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
