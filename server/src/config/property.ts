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
  /** Codice Identificativo Nazionale (obbligatorio negli annunci) */
  cin: string;
  /** Codice Identificativo Regionale */
  cir: string;
  /** Testi tradotti: sostituiscono i campi italiani nella versione del sito in quella lingua */
  translations: { en: LocalizedFields };
}

/** Campi testuali che cambiano con la lingua. */
export type LocalizedFields = Pick<
  PropertyConfig,
  'tagline' | 'description' | 'city' | 'amenities' | 'rooms' | 'distances' | 'houseRules' | 'cancellationPolicy'
> & { seasonNames: Record<string, string>; lowSeasonName: string };

export type Lang = 'it' | 'en';

/** Dati della struttura nella lingua richiesta (l'italiano è la lingua principale). */
export function localizedProperty(p: PropertyConfig, lang: Lang): PropertyConfig {
  if (lang !== 'en') return p;
  const { seasonNames, lowSeasonName: _l, ...t } = p.translations.en;
  return { ...p, ...t, seasons: p.seasons.map((s) => ({ ...s, name: seasonNames[s.name] ?? s.name })) };
}

export const property: PropertyConfig = {
  name: 'Casa Vienna',
  tagline: 'Locazione turistica breve nel cuore del Salento, tra mare Ionio e Adriatico',
  description: [
    'Cerchi una casa vacanze nel Salento? Casa Vienna è una casa indipendente, appena ristrutturata, in locazione turistica breve a Salice Salentino, la capitale del Negroamaro, a pochi passi dal centro del paese. Una posizione davvero centrale nel Salento, al crocevia tra le province di Lecce, Brindisi e Taranto: il punto di partenza ideale per scoprire ogni giorno un angolo diverso della Puglia senza mai cambiare alloggio.',
    'Le spiagge di sabbia bianca e il mare cristallino della costa ionica, da Torre Lapillo a Porto Cesareo, sono a soli 15 km; le marine adriatiche di Lecce a 30 km, Gallipoli a 36 km e Otranto a 60 km. Lecce e il suo centro barocco distano 20 km, Brindisi 24 km e l\'aeroporto di Brindisi appena 30 km. Per le famiglie, il parco acquatico Carrisi Land di Cellino San Marco è a 10 km e lo Splash di Gallipoli a 40 km.',
    'La casa offre una camera matrimoniale e una camera doppia soppalcata, un salotto con i caratteristici soffitti a volta, una cucina completa di stoviglie e tovagliato, la lavatrice, un bagno con doccia, asciugamani e asciugacapelli e un secondo bagno di servizio. All\'esterno trovi un giardino attrezzato con doccia esterna e la terrazza. Due climatizzatori rinfrescano le due zone della casa, il Wi-Fi è gratuito e su richiesta è disponibile una culla. Davanti a casa si parcheggia gratuitamente in strada, in un\'area separata dalla carreggiata e protetta da marciapiede e aiuole.',
    'Casa Vienna è perfetta anche per una vacanza in bicicletta nel Salento: il padrone di casa, ciclista per passione, ti suggerirà volentieri i percorsi migliori per raggiungere mare, borghi e cantine. Prenotando direttamente da questo sito eviti le commissioni dei portali e parli subito con noi.',
  ],
  address: 'Via Maria Cristina di Savoia, 115',
  city: 'Salice Salentino (LE) · Salento',
  postalCode: '73015',
  mapsUrl: 'https://maps.app.goo.gl/FasoBjMzJkxbv1U27',
  geo: { lat: 40.3870362, lng: 17.9606711 },
  bookingComUrl: 'https://www.booking.com/hotel/it/casa-vienna.it.html',
  airbnbUrl: 'https://www.airbnb.it/h/casavienna',
  contactEmail: 'info@casa-vienna.it',
  contactPhone: '+39 347 562 3490',
  checkInFrom: '16:00',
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
    'Aria condizionata (2 climatizzatori)',
    'Riscaldamento',
    'Cucina completa di stoviglie e tovagliato',
    'Lavatrice',
    'Biancheria e asciugamani',
    'Asciugacapelli',
    'Secondo bagno di servizio',
    'Giardino attrezzato',
    'Doccia esterna',
    'Terrazza',
    'Culla su richiesta',
    'Consumi di luce e acqua inclusi',
    'Parcheggio gratuito in strada',
  ],
  rooms: [
    { name: 'Camera matrimoniale', detail: '1 letto matrimoniale' },
    { name: 'Camera doppia soppalcata', detail: '2 letti singoli sul soppalco in legno' },
    { name: 'Salotto', detail: 'Soffitti a volta, divano e poltrone' },
    { name: 'Cucina', detail: 'Tavolo da pranzo, frigorifero, forno, piano cottura, stoviglie' },
    { name: 'Bagno', detail: 'Doccia, bidet, asciugamani e asciugacapelli' },
    { name: 'Secondo bagno', detail: 'Bagno di servizio' },
  ],
  // Fonte: descrizione dell'annuncio Booking.com
  distances: [
    { place: 'Mare Ionio – Torre Lapillo e Porto Cesareo', distance: '15 km' },
    { place: 'Lecce – centro barocco', distance: '20 km' },
    { place: 'Brindisi', distance: '24 km' },
    { place: 'Mare Adriatico – marine di Lecce', distance: '30 km' },
    { place: 'Aeroporto di Brindisi', distance: '30 km' },
    { place: 'Gallipoli', distance: '36 km' },
    { place: 'Otranto', distance: '60 km' },
    { place: 'Parco acquatico Carrisi Land', distance: '10 km' },
    { place: 'Splash – parco acquatico di Gallipoli', distance: '40 km' },
  ],
  houseRules: [
    'Check-in dalle 16:00, orario da concordare',
    'Check-out entro le 10:00',
    'Pulizia quotidiana a cura degli ospiti; pulizia finale con costo a parte',
    'Consumi di luce e acqua inclusi: affidati al buon senso degli ospiti',
    'Non è consentito fumare all\'interno',
    'Feste ed eventi non consentiti',
    'Silenzio dalle 22:00 alle 8:00',
    'Animali ammessi su richiesta',
  ],
  cancellationPolicy:
    'Cancellazione gratuita fino a 14 giorni prima dell\'arrivo. Dopo tale termine viene addebitato il 50% del soggiorno.',
  cin: 'IT075065C200047912',
  cir: '075065C200047912',
  translations: {
    en: {
      tagline: 'Short-term holiday rental in the heart of Salento, between the Ionian and Adriatic seas',
      description: [
        'Looking for a holiday home in Salento? Casa Vienna is a newly renovated, independent house available as a short-term holiday rental in Salice Salentino, the capital of Negroamaro wine, just a short walk from the town centre. Its location is truly central in Salento, where the provinces of Lecce, Brindisi and Taranto meet: the perfect base to explore a different corner of Puglia every day without ever changing accommodation.',
        'The white sandy beaches and crystal-clear water of the Ionian coast, from Torre Lapillo to Porto Cesareo, are only 15 km away; the Adriatic beaches near Lecce are 30 km, Gallipoli 36 km and Otranto 60 km. Baroque Lecce is 20 km away, Brindisi 24 km and Brindisi airport just 30 km. For families, the Carrisi Land water park in Cellino San Marco is 10 km away and Splash in Gallipoli 40 km.',
        'The house has a double bedroom and a twin room with a wooden mezzanine, a living room with traditional vaulted ceilings, a kitchen fully equipped with crockery and table linen, a washing machine, a bathroom with shower, towels and hairdryer, plus a second bathroom. Outside you will find a furnished garden with an outdoor shower and a terrace. Two air-conditioning units cool both areas of the house, Wi-Fi is free and a baby cot is available on request. Free on-street parking right in front of the house, in a bay separated from the road by a pavement and flowerbeds.',
        'Casa Vienna is also ideal for a cycling holiday in Salento: the owner, a passionate cyclist, will gladly suggest the best routes to the sea, villages and wineries. Book directly on this website to avoid booking-site fees and talk to us right away.',
      ],
      city: 'Salice Salentino (Lecce) · Salento, Puglia',
      amenities: [
        'Free Wi-Fi',
        'Air conditioning (2 units)',
        'Heating',
        'Kitchen with crockery and table linen',
        'Washing machine',
        'Bed linen and towels',
        'Hairdryer',
        'Second bathroom',
        'Furnished garden',
        'Outdoor shower',
        'Terrace',
        'Baby cot on request',
        'Electricity and water included',
        'Free on-street parking',
      ],
      rooms: [
        { name: 'Double bedroom', detail: '1 double bed' },
        { name: 'Twin room with mezzanine', detail: '2 single beds on a wooden mezzanine' },
        { name: 'Living room', detail: 'Vaulted ceilings, sofa and armchairs' },
        { name: 'Kitchen', detail: 'Dining table, fridge, oven, hob, crockery' },
        { name: 'Bathroom', detail: 'Shower, bidet, towels and hairdryer' },
        { name: 'Second bathroom', detail: 'Guest bathroom' },
      ],
      distances: [
        { place: 'Ionian Sea – Torre Lapillo and Porto Cesareo', distance: '15 km' },
        { place: 'Lecce – baroque old town', distance: '20 km' },
        { place: 'Brindisi', distance: '24 km' },
        { place: 'Adriatic Sea – Lecce beaches', distance: '30 km' },
        { place: 'Brindisi airport', distance: '30 km' },
        { place: 'Gallipoli', distance: '36 km' },
        { place: 'Otranto', distance: '60 km' },
        { place: 'Carrisi Land water park', distance: '10 km' },
        { place: 'Splash water park, Gallipoli', distance: '40 km' },
      ],
      houseRules: [
        'Check-in from 4 pm, time to be arranged',
        'Check-out by 10 am',
        'Daily cleaning by guests; final cleaning charged separately',
        'Electricity and water included: we rely on our guests\' common sense',
        'No smoking indoors',
        'No parties or events',
        'Quiet hours from 10 pm to 8 am',
        'Pets allowed on request',
      ],
      cancellationPolicy:
        'Free cancellation up to 14 days before arrival. After that, 50% of the stay will be charged.',
      seasonNames: {
        'Alta stagione': 'High season',
        Festività: 'Holidays',
        'Media stagione': 'Mid season',
        'Bassa stagione': 'Low season',
      },
      lowSeasonName: 'Low season',
    },
  },
};
