/**
 * SEO lato server: per ogni pagina del sito il Worker inserisce nell'HTML titolo, descrizione,
 * URL canonico, versioni linguistiche (hreflang), anteprime social (Open Graph/Twitter), dati
 * strutturati schema.org e, nelle home, il testo della pagina già pronto per i motori di ricerca.
 * Genera anche robots.txt e sitemap.xml. Il sito è in italiano (/) e in inglese (/en).
 */
import { localizedProperty, type Lang, type PropertyConfig } from './config/property.js';

export interface PageMeta {
  lang: Lang;
  title: string;
  description: string;
  /** Pagina da indicizzare? (false = noindex) */
  index: boolean;
  /** Codice HTTP: 404 per gli indirizzi inesistenti, così Google non li indicizza */
  status: number;
  /** Stessa pagina nelle due lingue (per hreflang e sitemap) */
  alternates?: Record<Lang, string>;
}

const COVER = '/photos/soggiorno-soppalco-1600.jpg';

/** Pagine pubbliche indicizzabili, con il loro indirizzo in ciascuna lingua. */
export const PAGES = [
  { it: '/', en: '/en' },
  { it: '/prenota', en: '/en/book' },
] as const;

/** Foto (percorso, didascalie) usate nei dati strutturati, nella sitemap e nelle anteprime social. */
export const seoPhotos: { path: string; it: string; en: string }[] = [
  { path: COVER, it: 'Soggiorno con divani rossi e soppalco in legno', en: 'Living room with red sofas and wooden mezzanine' },
  { path: '/photos/soggiorno-1600.jpg', it: 'Salotto con soffitto a volta', en: 'Living room with vaulted ceiling' },
  { path: '/photos/camera-matrimoniale-1600.jpg', it: 'Camera matrimoniale', en: 'Double bedroom' },
  { path: '/photos/soppalco-1600.jpg', it: 'Camera doppia soppalcata con due letti singoli', en: 'Twin room on the mezzanine' },
  { path: '/photos/cucina-1600.jpg', it: 'Cucina con tavolo da pranzo', en: 'Kitchen with dining table' },
  { path: '/photos/bagno-1600.jpg', it: 'Bagno con doccia', en: 'Bathroom with shower' },
  { path: '/photos/esterno-1600.jpg', it: 'Ingresso della casa', en: 'Entrance of the house' },
];

const town = (p: PropertyConfig) => p.city.split('(')[0].trim();

export const normalizePath = (pathname: string) =>
  pathname === '/index.html' ? '/' : pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';

export const langOfPath = (pathname: string): Lang => (/^\/en(\/|$)/.test(pathname) ? 'en' : 'it');

export function homeDescription(p: PropertyConfig, lang: Lang = 'it'): string {
  return lang === 'en'
    ? `Short-term holiday rental in ${town(p)}, in the heart of Salento, Puglia: garden, terrace, 2 bedrooms, ${p.maxGuests} guests. 15 km from the sea. Book direct, no fees.`
    : `Locazione turistica breve a ${town(p)}, nel cuore del Salento: giardino, terrazza, 2 camere, ${p.maxGuests} ospiti. A 15 km dal mare, 20 da Lecce. Senza commissioni.`;
}

export function pageMeta(pathname: string, p: PropertyConfig): PageMeta {
  const path = normalizePath(pathname);
  const lang = langOfPath(path);
  const t = town(p);
  const page = PAGES.find((pg) => pg[lang] === path);
  const priv = (title: string, description: string): PageMeta => ({ lang, title, description, index: false, status: 200 });

  if (page?.it === '/') {
    return lang === 'en'
      ? { lang, title: `${p.name} – Holiday rental in Salento, Puglia`, description: homeDescription(p, 'en'), index: true, status: 200, alternates: page }
      : { lang, title: `${p.name} – Locazione turistica a ${t} (Salento)`, description: homeDescription(p, 'it'), index: true, status: 200, alternates: page };
  }
  if (page?.it === '/prenota') {
    return lang === 'en'
      ? {
          lang,
          title: `Book ${p.name} – Availability and prices, Salento`,
          description: `Check availability at ${p.name} in ${t}, Salento, and get an instant quote. Book direct with the owner, no booking-site fees.`,
          index: true,
          status: 200,
          alternates: page,
        }
      : {
          lang,
          title: `Prenota ${p.name} – Disponibilità e prezzi, Salento`,
          description: `Verifica la disponibilità di ${p.name} a ${t} e ricevi subito il preventivo. Prenotazione diretta, senza commissioni dei portali.`,
          index: true,
          status: 200,
          alternates: page,
        };
  }
  if (path === '/prenotazione' || path.startsWith('/prenotazione/')) return priv(`La tua prenotazione | ${p.name}`, `Consulta la tua prenotazione a ${p.name}.`);
  if (path === '/en/my-booking' || path.startsWith('/en/my-booking/')) return priv(`Your booking | ${p.name}`, `Check your booking at ${p.name}.`);
  if (path === '/admin') return priv(`Area gestore | ${p.name}`, `Area riservata di ${p.name}.`);
  return lang === 'en'
    ? { lang, title: `Page not found | ${p.name}`, description: `This page does not exist on ${p.name}.`, index: false, status: 404 }
    : { lang, title: `Pagina non trovata | ${p.name}`, description: `La pagina cercata non esiste su ${p.name}.`, index: false, status: 404 };
}

/** Dati strutturati schema.org (VacationRental) per Google, nella lingua della pagina. */
export function structuredData(base: PropertyConfig, baseUrl: string, lang: Lang = 'it'): Record<string, unknown> {
  const p = localizedProperty(base, lang);
  const cents = (v: number) => (v / 100).toFixed(0);
  const lowest = Math.min(p.baseNightlyPrice, ...p.seasons.map((s) => s.nightlyPrice));
  const phone = p.contactPhone.replace(/\s+/g, '');
  const home = `${baseUrl}${lang === 'en' ? '/en' : '/'}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'VacationRental',
    '@id': `${baseUrl}/#casa`,
    name: p.name,
    description: p.description.join(' '),
    url: home,
    inLanguage: lang,
    identifier: p.cin,
    additionalProperty: [
      { '@type': 'PropertyValue', name: 'CIN', value: p.cin },
      { '@type': 'PropertyValue', name: 'CIR', value: p.cir },
    ],
    image: seoPhotos.map((ph) => ({ '@type': 'ImageObject', url: `${baseUrl}${ph.path}`, caption: ph[lang] })),
    telephone: phone,
    email: p.contactEmail,
    priceRange: lang === 'en' ? `from €${cents(lowest)} per night` : `da ${cents(lowest)} € a notte`,
    checkinTime: p.checkInFrom,
    checkoutTime: p.checkOutBy,
    knowsLanguage: ['it', 'en'],
    address: {
      '@type': 'PostalAddress',
      streetAddress: p.address,
      addressLocality: town(p),
      addressRegion: 'LE',
      postalCode: p.postalCode,
      addressCountry: 'IT',
    },
    geo: { '@type': 'GeoCoordinates', latitude: p.geo.lat, longitude: p.geo.lng },
    hasMap: p.mapsUrl,
    sameAs: [p.bookingComUrl, p.airbnbUrl],
    containsPlace: {
      '@type': 'Accommodation',
      additionalType: 'EntirePlace',
      name: p.name,
      numberOfBedrooms: 2,
      numberOfBathroomsTotal: 2,
      numberOfRooms: p.rooms.length,
      occupancy: { '@type': 'QuantitativeValue', maxValue: p.maxGuests },
      bed: [
        { '@type': 'BedDetails', typeOfBed: lang === 'en' ? 'Double bed' : 'Letto matrimoniale', numberOfBeds: 1 },
        { '@type': 'BedDetails', typeOfBed: lang === 'en' ? 'Single bed' : 'Letto singolo', numberOfBeds: 2 },
      ],
      amenityFeature: p.amenities.map((a) => ({ '@type': 'LocationFeatureSpecification', name: a, value: true })),
      petsAllowed: true,
      smokingAllowed: false,
    },
  };
}

export const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** JSON sicuro dentro <script>: impedisce la chiusura anticipata del tag. */
export const jsonForScript = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c');

/**
 * Contenuto statico della home, inserito in <div id="root"> e sostituito da React al caricamento:
 * è lo stesso testo mostrato all'utente, disponibile subito anche ai motori di ricerca.
 */
export function homeStaticHtml(base: PropertyConfig, lang: Lang = 'it'): string {
  const p = localizedProperty(base, lang);
  const e = escapeHtml;
  const en = lang === 'en';
  const li = (items: string[]) => items.map((i) => `<li>${e(i)}</li>`).join('');
  return [
    '<main class="container page seo-static">',
    `<p>${e(p.city)}</p>`,
    `<h1>${e(p.name)} – ${en ? `short-term holiday rental in ${e(town(p))}, Salento` : `locazione turistica breve a ${e(town(p))}, Salento`}</h1>`,
    `<p>${e(p.tagline)}</p>`,
    `<h2>${en ? `Welcome to ${e(p.name)}` : `Benvenuti a ${e(p.name)}`}</h2>`,
    ...p.description.map((d) => `<p>${e(d)}</p>`),
    `<h2>${en ? 'The rooms' : 'Gli ambienti'}</h2>`,
    `<ul>${li(p.rooms.map((r) => `${r.name}: ${r.detail}`))}</ul>`,
    `<h2>${en ? 'Amenities' : 'Servizi'}</h2>`,
    `<ul>${li(p.amenities)}</ul>`,
    `<h2>${en ? 'In the heart of Salento' : 'Nel cuore del Salento'}</h2>`,
    `<ul>${li(p.distances.map((d) => `${d.place}: ${d.distance}`))}</ul>`,
    `<p>${e(p.address)}, ${e(p.postalCode)} ${e(town(p))} (LE) · <a href="${e(p.mapsUrl)}">Google Maps</a></p>`,
    `<h2>${en ? 'House rules' : 'Regole della casa'}</h2>`,
    `<ul>${li(p.houseRules)}</ul>`,
    `<p><a href="${en ? '/en/book' : '/prenota'}">${en ? 'Check availability and book' : 'Verifica disponibilità e prenota'}</a></p>`,
    `<p>${en ? 'Contact' : 'Contatti'}: <a href="tel:${e(p.contactPhone.replace(/\s+/g, ''))}">${e(p.contactPhone)}</a> · <a href="mailto:${e(p.contactEmail)}">${e(p.contactEmail)}</a> · CIN ${e(p.cin)}</p>`,
    '</main>',
  ].join('');
}

/** Tag da inserire in <head> per una pagina. */
export function headTags(pathname: string, p: PropertyConfig, baseUrl: string): string {
  const m = pageMeta(pathname, p);
  const e = escapeHtml;
  const url = `${baseUrl}${normalizePath(pathname)}`;
  const image = `${baseUrl}${COVER}`;
  const tags = [
    `<meta name="robots" content="${m.index ? 'index, follow, max-image-preview:large' : 'noindex, nofollow'}" />`,
  ];
  if (m.index) {
    tags.push(`<link rel="canonical" href="${e(url)}" />`);
    if (m.alternates) {
      tags.push(
        `<link rel="alternate" hreflang="it" href="${e(baseUrl + m.alternates.it)}" />`,
        `<link rel="alternate" hreflang="en" href="${e(baseUrl + m.alternates.en)}" />`,
        `<link rel="alternate" hreflang="x-default" href="${e(baseUrl + m.alternates.it)}" />`,
      );
    }
    tags.push(
      '<meta property="og:type" content="website" />',
      `<meta property="og:locale" content="${m.lang === 'en' ? 'en_GB' : 'it_IT'}" />`,
      `<meta property="og:locale:alternate" content="${m.lang === 'en' ? 'it_IT' : 'en_GB'}" />`,
      `<meta property="og:site_name" content="${e(p.name)}" />`,
      `<meta property="og:title" content="${e(m.title)}" />`,
      `<meta property="og:description" content="${e(m.description)}" />`,
      `<meta property="og:url" content="${e(url)}" />`,
      `<meta property="og:image" content="${e(image)}" />`,
      '<meta property="og:image:width" content="1600" />',
      `<meta property="og:image:alt" content="${e(seoPhotos[0][m.lang])}" />`,
      '<meta name="twitter:card" content="summary_large_image" />',
      '<meta name="geo.region" content="IT-LE" />',
      `<meta name="geo.placename" content="${e(town(p))}" />`,
      `<meta name="geo.position" content="${p.geo.lat};${p.geo.lng}" />`,
      `<meta name="ICBM" content="${p.geo.lat}, ${p.geo.lng}" />`,
      `<script type="application/ld+json">${jsonForScript(structuredData(p, baseUrl, m.lang))}</script>`,
    );
  }
  return tags.join('\n    ');
}

export function robotsTxt(baseUrl: string): string {
  return [
    'User-agent: *',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /calendar/',
    'Disallow: /prenotazione',
    'Disallow: /en/my-booking',
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    '',
  ].join('\n');
}

export function sitemapXml(_p: PropertyConfig, baseUrl: string): string {
  const e = escapeHtml;
  const urls = PAGES.flatMap((page) =>
    (['it', 'en'] as const).map((lang) => {
      const links = (['it', 'en'] as const)
        .map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${e(baseUrl + page[l])}"/>`)
        .concat(`<xhtml:link rel="alternate" hreflang="x-default" href="${e(baseUrl + page.it)}"/>`)
        .join('');
      const images =
        page.it === '/'
          ? seoPhotos.map((ph) => `<image:image><image:loc>${e(baseUrl + ph.path)}</image:loc></image:image>`).join('')
          : '';
      const home = page.it === '/';
      return `<url><loc>${e(baseUrl + page[lang])}</loc>${links}<changefreq>${home ? 'weekly' : 'daily'}</changefreq><priority>${home ? '1.0' : '0.8'}</priority>${images}</url>`;
    }),
  ).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls}\n</urlset>\n`;
}
