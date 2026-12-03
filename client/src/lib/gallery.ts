/**
 * Foto della galleria (in `client/public/photos/`, ciascuna in versione 800px e 1600px).
 * La prima foto è usata come copertina della home.
 */
export interface Photo {
  /** Nome base del file, senza suffisso -800/-1600 */
  name: string;
  alt: string;
}

export const gallery: Photo[] = [
  { name: 'soggiorno-soppalco', alt: 'Soggiorno con divani rossi e soppalco in legno' },
  { name: 'soggiorno', alt: 'Soggiorno con soffitto a volta' },
  { name: 'camera-matrimoniale', alt: 'Camera con letto matrimoniale' },
  { name: 'soppalco', alt: 'Soppalco con due letti singoli' },
  { name: 'cucina', alt: 'Cucina con tavolo da pranzo' },
  { name: 'soggiorno-2', alt: 'Soggiorno e zona giorno' },
  { name: 'cucina-2', alt: 'Zona pranzo luminosa' },
  { name: 'cucina-3', alt: 'Cucina con forno e tavolo' },
  { name: 'cucina-4', alt: 'Cucina attrezzata' },
  { name: 'bagno', alt: 'Bagno con doccia' },
  { name: 'esterno', alt: 'Ingresso della casa' },
  { name: 'esterno-2', alt: 'Facciata esterna' },
];

const base = import.meta.env.BASE_URL;
export const photoSrc = (p: Photo, size: 800 | 1600 = 1600) => `${base}photos/${p.name}-${size}.jpg`;
export const photoSrcSet = (p: Photo) =>
  `${base}photos/${p.name}-800.jpg 800w, ${base}photos/${p.name}-1600.jpg 1600w`;
