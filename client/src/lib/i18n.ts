/**
 * Traduzioni dell'interfaccia (italiano e inglese). L'italiano è servito su "/", l'inglese su "/en".
 * L'area gestore resta solo in italiano.
 */
import { useLocation } from 'react-router-dom';

export type Lang = 'it' | 'en';

export const langOfPath = (pathname: string): Lang => (/^\/en(\/|$)/.test(pathname) ? 'en' : 'it');

/** Indirizzi delle pagine pubbliche in ciascuna lingua. */
export const ROUTES = {
  it: { home: '/', book: '/prenota', myBooking: '/prenotazione' },
  en: { home: '/en', book: '/en/book', myBooking: '/en/my-booking' },
} as const;

/** Stessa pagina nell'altra lingua (per il selettore di lingua). */
export function switchLangPath(pathname: string, search: string, to: Lang): string {
  const from = langOfPath(pathname);
  if (from === to) return pathname + search;
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const a = ROUTES[from];
  const b = ROUTES[to];
  if (path === a.home) return b.home;
  if (path === a.book) return b.book + search;
  if (path.startsWith(a.myBooking)) return b.myBooking + path.slice(a.myBooking.length);
  return b.home;
}

const n = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

const it = {
  locale: 'it-IT',
  loading: 'Caricamento',
  nav: {
    house: 'La casa',
    amenities: 'Servizi',
    location: 'Posizione',
    myBooking: 'La mia prenotazione',
    bookNow: 'Prenota ora',
    menu: 'Menu',
    language: 'English',
    languageLabel: 'Read this page in English',
  },
  footer: {
    booking: 'Ci trovi anche su Booking.com',
    airbnb: 'Ci trovi anche su Airbnb',
    admin: 'Area gestore',
  },
  titles: {
    home: 'Casa Vienna – Locazione turistica a Salice Salentino (Salento)',
    book: 'Prenota Casa Vienna – Disponibilità e prezzi, Salento',
    myBooking: 'La tua prenotazione | Casa Vienna',
    admin: 'Area gestore | Casa Vienna',
    notFound: 'Pagina non trovata | Casa Vienna',
  },
  notFound: { title: 'Pagina non trovata', back: 'Torna alla home' },
  home: {
    checkAvailability: 'Verifica disponibilità',
    perNight: 'notte',
    from: 'da',
    upTo: (g: number) => `Fino a ${g} ospiti`,
    rooms: '2 camere da letto · 2 bagni',
    checkInFrom: (t: string) => `Check-in dalle ${t}`,
    checkOutBy: (t: string) => `Check-out entro le ${t}`,
    noFees: 'Nessuna commissione',
    bookDirect: 'Prenoti direttamente con noi',
    welcome: (name: string) => `Benvenuti a ${name}`,
    theRooms: 'Gli ambienti',
    gallery: 'Galleria',
    seeAll: (c: number) => `Vedi tutte le ${c} foto`,
    openPhoto: (alt: string) => `Apri foto: ${alt}`,
    photo: (i: number) => `Foto ${i}`,
    amenities: 'Servizi',
    houseRules: 'Regole della casa',
    prices: 'Prezzi e condizioni',
    priceFrom: (price: string, guests: number) => `Prezzo per notte da ${price} (variabile in base alla stagione), per ${guests} ospiti`,
    extraGuest: (price: string) => `Ospite aggiuntivo: ${price} a notte`,
    cleaning: (price: string) => `Pulizia finale: ${price}`,
    minStay: (nights: number) => `Soggiorno minimo: ${nights} notti`,
    location: 'Nel cuore del Salento',
    openMaps: 'Apri in Google Maps',
    ctaTitle: 'Pronto a partire?',
    ctaText: 'Scegli le date, ricevi subito il preventivo e conferma in pochi passaggi.',
    ctaButton: 'Prenota il tuo soggiorno',
    book: 'Prenota',
  },
  book: {
    steps: 'Passaggi',
    step1: 'Date e ospiti',
    step2: 'I tuoi dati',
    when: 'Quando vuoi venire?',
    who: 'Chi viene?',
    adults: 'Adulti',
    adultsHint: 'Dai 13 anni in su',
    children: 'Bambini',
    childrenHint: 'Da 0 a 12 anni',
    maxGuests: (g: number) => `Massimo ${n(g, 'ospite', 'ospiti')}.`,
    yourDetails: 'I tuoi dati',
    firstName: 'Nome',
    lastName: 'Cognome',
    email: 'Email',
    phone: 'Telefono',
    country: 'Paese di residenza',
    defaultCountry: 'Italia',
    arrivalTime: 'Orario di arrivo previsto',
    dontKnow: 'Non lo so ancora',
    after22: 'Dopo le 22:00',
    notes: 'Richieste particolari (facoltativo)',
    terms: (policy: string) =>
      `Accetto le condizioni di prenotazione e la politica di cancellazione: ${policy} Acconsento al trattamento dei dati personali ai fini della prenotazione.`,
    back: 'Indietro',
    sending: 'Invio in corso…',
    send: 'Invia prenotazione',
    noPayment:
      "Nessun pagamento online: riceverai un'email di riepilogo e ti contatteremo per la conferma e le modalità di pagamento.",
    yourStay: 'Il tuo soggiorno',
    selectDates: 'Seleziona le date per vedere il prezzo.',
    pickCheckout: (arrival: string, min: number, example: string) =>
      `Arrivo ${arrival}. Ora scegli la partenza (minimo ${min} notti, es. ${example}).`,
    calculating: 'Calcolo del prezzo…',
    continue: 'Continua',
    alreadyBooked: 'Hai già prenotato?',
    checkBooking: 'Controlla la tua prenotazione',
    chooseDeparture: 'Scegli la partenza',
    chooseDates: 'Scegli le date',
    unexpected: 'Si è verificato un errore imprevisto.',
  },
  calendar: {
    prev: 'Mese precedente',
    next: 'Mese successivo',
    selectArrival: 'Seleziona la data di arrivo',
    selectDeparture: 'Seleziona la data di partenza',
    booked: 'occupato',
    available: 'Disponibile',
    unavailable: 'Occupato',
    clear: 'Cancella date',
    weekdays: ['Lu', 'Ma', 'Me', 'Gi', 'Ve', 'Sa', 'Do'],
  },
  stepper: { decrease: (l: string) => `Diminuisci ${l}`, increase: (l: string) => `Aumenta ${l}` },
  lightbox: { close: 'Chiudi', prev: 'Foto precedente', next: 'Foto successiva' },
  price: {
    arrival: 'Arrivo',
    departure: 'Partenza',
    guests: 'Ospiti',
    extraGuests: 'Supplemento ospiti aggiuntivi',
    cleaning: 'Pulizia finale',
    touristTax: 'Tassa di soggiorno',
    total: 'Totale',
  },
  units: {
    nights: (c: number) => n(c, 'notte', 'notti'),
    guests: (adults: number, children: number) =>
      [n(adults, 'adulto', 'adulti'), children ? n(children, 'bambino', 'bambini') : null].filter(Boolean).join(', '),
  },
  status: { pending: 'In attesa di conferma', confirmed: 'Confermata', cancelled: 'Cancellata' },
  my: {
    thanks: (name: string) => `Grazie, ${name}!`,
    confirmed: 'La tua prenotazione è confermata.',
    received: 'Abbiamo ricevuto la tua richiesta di prenotazione. Ti contatteremo a breve per la conferma.',
    summarySent: 'Ti abbiamo inviato un riepilogo a',
    code: 'Codice prenotazione',
    times: (ci: string, co: string) => `Check-in dalle ${ci}, check-out entro le ${co}`,
    contacts: 'Contatti',
    keepCode: 'Conserva il codice: ti servirà per consultare la prenotazione.',
    backHome: 'Torna alla home',
    title: 'La mia prenotazione',
    intro: "Inserisci il codice ricevuto via email e l'indirizzo email usato per prenotare.",
    searching: 'Ricerca…',
    search: 'Cerca prenotazione',
  },
  network: 'Impossibile contattare il server. Controlla la connessione.',
};

export type Dict = typeof it;

const en: Dict = {
  locale: 'en-GB',
  loading: 'Loading',
  nav: {
    house: 'The house',
    amenities: 'Amenities',
    location: 'Location',
    myBooking: 'My booking',
    bookNow: 'Book now',
    menu: 'Menu',
    language: 'Italiano',
    languageLabel: 'Leggi questa pagina in italiano',
  },
  footer: {
    booking: 'Also on Booking.com',
    airbnb: 'Also on Airbnb',
    admin: 'Owner area',
  },
  titles: {
    home: 'Casa Vienna – Holiday rental in Salento, Puglia',
    book: 'Book Casa Vienna – Availability and prices, Salento',
    myBooking: 'Your booking | Casa Vienna',
    admin: 'Area gestore | Casa Vienna',
    notFound: 'Page not found | Casa Vienna',
  },
  notFound: { title: 'Page not found', back: 'Back to the home page' },
  home: {
    checkAvailability: 'Check availability',
    perNight: 'night',
    from: 'from',
    upTo: (g) => `Up to ${g} guests`,
    rooms: '2 bedrooms · 2 bathrooms',
    checkInFrom: (t) => `Check-in from ${t}`,
    checkOutBy: (t) => `Check-out by ${t}`,
    noFees: 'No booking fees',
    bookDirect: 'Book directly with the owner',
    welcome: (name) => `Welcome to ${name}`,
    theRooms: 'The rooms',
    gallery: 'Gallery',
    seeAll: (c) => `See all ${c} photos`,
    openPhoto: (alt) => `Open photo: ${alt}`,
    photo: (i) => `Photo ${i}`,
    amenities: 'Amenities',
    houseRules: 'House rules',
    prices: 'Prices and conditions',
    priceFrom: (price, guests) => `Nightly rate from ${price} (varies by season), for ${guests} guests`,
    extraGuest: (price) => `Extra guest: ${price} per night`,
    cleaning: (price) => `Final cleaning: ${price}`,
    minStay: (nights) => `Minimum stay: ${nights} nights`,
    location: 'In the heart of Salento',
    openMaps: 'Open in Google Maps',
    ctaTitle: 'Ready to go?',
    ctaText: 'Choose your dates, get an instant quote and confirm in a few steps.',
    ctaButton: 'Book your stay',
    book: 'Book',
  },
  book: {
    steps: 'Steps',
    step1: 'Dates and guests',
    step2: 'Your details',
    when: 'When would you like to come?',
    who: 'Who is coming?',
    adults: 'Adults',
    adultsHint: 'Aged 13 or over',
    children: 'Children',
    childrenHint: 'Aged 0 to 12',
    maxGuests: (g) => `Maximum ${n(g, 'guest', 'guests')}.`,
    yourDetails: 'Your details',
    firstName: 'First name',
    lastName: 'Last name',
    email: 'Email',
    phone: 'Phone',
    country: 'Country of residence',
    defaultCountry: '',
    arrivalTime: 'Expected arrival time',
    dontKnow: "I don't know yet",
    after22: 'After 10 pm',
    notes: 'Special requests (optional)',
    terms: (policy) =>
      `I accept the booking conditions and the cancellation policy: ${policy} I consent to the processing of my personal data for the purpose of this booking.`,
    back: 'Back',
    sending: 'Sending…',
    send: 'Send booking request',
    noPayment:
      'No online payment: you will receive a summary by email and we will contact you to confirm the booking and arrange payment.',
    yourStay: 'Your stay',
    selectDates: 'Select your dates to see the price.',
    pickCheckout: (arrival, min, example) =>
      `Arrival ${arrival}. Now choose your departure date (minimum ${min} nights, e.g. ${example}).`,
    calculating: 'Calculating the price…',
    continue: 'Continue',
    alreadyBooked: 'Already booked?',
    checkBooking: 'Check your booking',
    chooseDeparture: 'Choose departure',
    chooseDates: 'Choose your dates',
    unexpected: 'An unexpected error occurred.',
  },
  calendar: {
    prev: 'Previous month',
    next: 'Next month',
    selectArrival: 'Select your arrival date',
    selectDeparture: 'Select your departure date',
    booked: 'booked',
    available: 'Available',
    unavailable: 'Booked',
    clear: 'Clear dates',
    weekdays: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
  },
  stepper: { decrease: (l) => `Decrease ${l}`, increase: (l) => `Increase ${l}` },
  lightbox: { close: 'Close', prev: 'Previous photo', next: 'Next photo' },
  price: {
    arrival: 'Arrival',
    departure: 'Departure',
    guests: 'Guests',
    extraGuests: 'Extra guest supplement',
    cleaning: 'Final cleaning',
    touristTax: 'Tourist tax',
    total: 'Total',
  },
  units: {
    nights: (c) => n(c, 'night', 'nights'),
    guests: (adults, children) =>
      [n(adults, 'adult', 'adults'), children ? n(children, 'child', 'children') : null].filter(Boolean).join(', '),
  },
  status: { pending: 'Awaiting confirmation', confirmed: 'Confirmed', cancelled: 'Cancelled' },
  my: {
    thanks: (name) => `Thank you, ${name}!`,
    confirmed: 'Your booking is confirmed.',
    received: 'We have received your booking request and will contact you shortly to confirm it.',
    summarySent: 'We have sent a summary to',
    code: 'Booking code',
    times: (ci, co) => `Check-in from ${ci}, check-out by ${co}`,
    contacts: 'Contact',
    keepCode: 'Keep this code: you will need it to check your booking.',
    backHome: 'Back to the home page',
    title: 'My booking',
    intro: 'Enter the code you received by email and the email address you used to book.',
    searching: 'Searching…',
    search: 'Find booking',
  },
  network: 'Unable to reach the server. Please check your connection.',
};

export const DICTS: Record<Lang, Dict> = { it, en };

/** Lingua, testi e indirizzi della pagina corrente. */
export function useI18n() {
  const { pathname } = useLocation();
  const lang = langOfPath(pathname);
  return { lang, t: DICTS[lang], r: ROUTES[lang] };
}
