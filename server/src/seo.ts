/**
 * SEO lato server: per ogni pagina del sito il Worker inserisce nell'HTML titolo, descrizione,
 * URL canonico, anteprime social (Open Graph/Twitter), dati strutturati schema.org e, nella home,
 * il testo della pagina già pronto per i motori di ricerca. Genera anche robots.txt e sitemap.xml.
 */
import type { PropertyConfig } from './config/property.js';

export interface PageMeta {
  title: string;
  description: string;
  /** Pagina da indicizzare? (false = noindex) */
  index: boolean;
  /** Codice HTTP: 404 per gli indirizzi inesistenti, così Google non li indicizza */
  status: number;
  /** Inclusa nella sitemap */
  inSitemap: boolean;
}

const COVER = '/photos/soggiorno-soppalco-1600.jpg';

/** Foto (percorso, didascalia) usate nei dati strutturati e nelle anteprime social. */
export const seoPhotos: { path: string; alt: string }[] = [
  { path: COVER, alt: 'Soggiorno con divani rossi e soppalco in legno' },
  { path: '/photos/soggiorno-1600.jpg', alt: 'Soggiorno con soffitto a volta' },
  { path: '/photos/camera-matrimoniale-1600.jpg', alt: 'Camera con letto matrimoniale' },
  { path: '/photos/soppalco-1600.jpg', alt: 'Soppalco con due letti singoli' },
  { path: '/photos/cucina-1600.jpg', alt: 'Cucina con tavolo da pranzo' },
  { path: '/photos/bagno-1600.jpg', alt: 'Bagno con doccia' },
  { path: '/photos/esterno-1600.jpg', alt: 'Ingresso della casa' },
];

const town = (p: PropertyConfig) => p.city.split('(')[0].trim();

export function homeDescription(p: PropertyConfig): string {
  return (
    `Casa vacanze a ${town(p)}, nel cuore del Salento: giardino, terrazza, 2 camere, ${p.maxGuests} ospiti. ` +
    'A 20 minuti da mare e Lecce. Prenota diretto, senza commissioni.'
  );
}

export function pageMeta(pathname: string, p: PropertyConfig): PageMeta {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const t = town(p);
  if (path === '/' || path === '/index.html') {
    return {
      title: `${p.name} – Casa vacanze a ${t} (Salento)`,
      description: homeDescription(p),
      index: true,
      status: 200,
      inSitemap: true,
    };
  }
  if (path === '/prenota') {
    return {
      title: `Prenota ${p.name} – Disponibilità e prezzi, Salento`,
      description: `Verifica la disponibilità di ${p.name} a ${t} e ricevi subito il preventivo. Prenotazione diretta, senza commissioni dei portali.`,
      index: true,
      status: 200,
      inSitemap: true,
    };
  }
  if (path === '/prenotazione' || path.startsWith('/prenotazione/')) {
    return { title: `La tua prenotazione | ${p.name}`, description: `Consulta la tua prenotazione a ${p.name}.`, index: false, status: 200, inSitemap: false };
  }
  if (path === '/admin') {
    return { title: `Area gestore | ${p.name}`, description: `Area riservata di ${p.name}.`, index: false, status: 200, inSitemap: false };
  }
  return { title: `Pagina non trovata | ${p.name}`, description: `La pagina cercata non esiste su ${p.name}.`, index: false, status: 404, inSitemap: false };
}

/** Dati strutturati schema.org (VacationRental) per Google. */
export function structuredData(p: PropertyConfig, baseUrl: string): Record<string, unknown> {
  const cents = (v: number) => (v / 100).toFixed(0);
  const lowest = Math.min(p.baseNightlyPrice, ...p.seasons.map((s) => s.nightlyPrice));
  const bedrooms = p.rooms.filter((r) => /camera|soppalco/i.test(r.name)).length;
  const phone = p.contactPhone.replace(/\s+/g, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'VacationRental',
    '@id': `${baseUrl}/#casa`,
    name: p.name,
    description: p.description.join(' '),
    url: `${baseUrl}/`,
    identifier: 'casa-vienna',
    image: seoPhotos.map((ph) => `${baseUrl}${ph.path}`),
    telephone: phone,
    email: p.contactEmail,
    priceRange: `da ${cents(lowest)} € a notte`,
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
      name: `${p.name} – casa intera`,
      numberOfBedrooms: bedrooms,
      numberOfBathroomsTotal: 1,
      numberOfRooms: p.rooms.length,
      occupancy: { '@type': 'QuantitativeValue', maxValue: p.maxGuests },
      bed: [
        { '@type': 'BedDetails', typeOfBed: 'Letto matrimoniale', numberOfBeds: 1 },
        { '@type': 'BedDetails', typeOfBed: 'Letto singolo', numberOfBeds: 2 },
      ],
      amenityFeature: p.amenities.map((a) => ({ '@type': 'LocationFeatureSpecification', name: a, value: true })),
      petsAllowed: p.houseRules.some((r) => /animali ammessi/i.test(r)),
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
export function homeStaticHtml(p: PropertyConfig): string {
  const e = escapeHtml;
  const li = (items: string[]) => items.map((i) => `<li>${e(i)}</li>`).join('');
  return [
    '<main class="container page seo-static">',
    `<p>${e(p.city)}</p>`,
    `<h1>${e(p.name)} – casa vacanze a ${e(town(p))}, Salento</h1>`,
    `<p>${e(p.tagline)}</p>`,
    `<h2>Benvenuti a ${e(p.name)}</h2>`,
    ...p.description.map((d) => `<p>${e(d)}</p>`),
    '<h2>Gli ambienti</h2>',
    `<ul>${li(p.rooms.map((r) => `${r.name}: ${r.detail}`))}</ul>`,
    '<h2>Servizi</h2>',
    `<ul>${li(p.amenities)}</ul>`,
    '<h2>Nel cuore del Salento</h2>',
    `<ul>${li(p.distances.map((d) => `${d.place}: ${d.distance}`))}</ul>`,
    `<p>${e(p.address)}, ${e(p.postalCode)} ${e(town(p))} (LE) · <a href="${e(p.mapsUrl)}">Google Maps</a></p>`,
    '<h2>Regole della casa</h2>',
    `<ul>${li([`Check-in dalle ${p.checkInFrom}`, `Check-out entro le ${p.checkOutBy}`, ...p.houseRules])}</ul>`,
    `<p><a href="/prenota">Verifica disponibilità e prenota</a></p>`,
    `<p>Contatti: <a href="tel:${e(p.contactPhone.replace(/\s+/g, ''))}">${e(p.contactPhone)}</a> · <a href="mailto:${e(p.contactEmail)}">${e(p.contactEmail)}</a></p>`,
    '</main>',
  ].join('');
}

/** Tag da inserire in <head> per una pagina. */
export function headTags(pathname: string, p: PropertyConfig, baseUrl: string): string {
  const m = pageMeta(pathname, p);
  const e = escapeHtml;
  const canonicalPath = pathname === '/index.html' ? '/' : pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
  const url = `${baseUrl}${canonicalPath}`;
  const image = `${baseUrl}${COVER}`;
  const tags = [
    `<meta name="robots" content="${m.index ? 'index, follow, max-image-preview:large' : 'noindex, nofollow'}" />`,
  ];
  if (m.index) {
    tags.push(
      `<link rel="canonical" href="${e(url)}" />`,
      `<link rel="alternate" hreflang="it" href="${e(url)}" />`,
      '<meta property="og:type" content="website" />',
      '<meta property="og:locale" content="it_IT" />',
      `<meta property="og:site_name" content="${e(p.name)}" />`,
      `<meta property="og:title" content="${e(m.title)}" />`,
      `<meta property="og:description" content="${e(m.description)}" />`,
      `<meta property="og:url" content="${e(url)}" />`,
      `<meta property="og:image" content="${e(image)}" />`,
      '<meta property="og:image:width" content="1600" />',
      `<meta property="og:image:alt" content="${e(seoPhotos[0].alt)}" />`,
      '<meta name="twitter:card" content="summary_large_image" />',
      `<meta name="geo.region" content="IT-LE" />`,
      `<meta name="geo.placename" content="${e(town(p))}" />`,
      `<meta name="geo.position" content="${p.geo.lat};${p.geo.lng}" />`,
      `<meta name="ICBM" content="${p.geo.lat}, ${p.geo.lng}" />`,
      `<script type="application/ld+json">${jsonForScript(structuredData(p, baseUrl))}</script>`,
    );
  }
  return tags.join('\n    ');
}

export function robotsTxt(baseUrl: string): string {
  return ['User-agent: *', 'Disallow: /admin', 'Disallow: /api/', 'Disallow: /calendar/', 'Disallow: /prenotazione', '', `Sitemap: ${baseUrl}/sitemap.xml`, ''].join('\n');
}

export function sitemapXml(p: PropertyConfig, baseUrl: string): string {
  const paths = ['/', '/prenota'].filter((x) => pageMeta(x, p).inSitemap);
  const urls = paths
    .map((path) => {
      const images =
        path === '/'
          ? seoPhotos
              .map((ph) => `<image:image><image:loc>${escapeHtml(baseUrl + ph.path)}</image:loc></image:image>`)
              .join('')
          : '';
      return `<url><loc>${escapeHtml(baseUrl + path)}</loc><changefreq>${path === '/' ? 'weekly' : 'daily'}</changefreq><priority>${path === '/' ? '1.0' : '0.8'}</priority>${images}</url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls}\n</urlset>\n`;
}
