/**
 * Foto della galleria (in `client/public/photos/`, ciascuna in versione 800px e 1600px).
 * La prima foto è usata come copertina della home.
 */
export interface Photo {
  /** Nome base del file, senza suffisso -800/-1600 */
  name: string;
  alt: string;
  /** Didascalia in inglese */
  altEn: string;
}

export const gallery: Photo[] = [
  { name: 'soggiorno-soppalco', alt: 'Soggiorno con divani rossi e soppalco in legno', altEn: 'Living room with red sofas and wooden mezzanine' },
  { name: 'soggiorno', alt: 'Soggiorno con soffitto a volta', altEn: 'Living room with vaulted ceiling' },
  { name: 'camera-matrimoniale', alt: 'Camera con letto matrimoniale', altEn: 'Double bedroom' },
  { name: 'soppalco', alt: 'Camera doppia soppalcata con due letti singoli', altEn: 'Twin room on the mezzanine with two single beds' },
  { name: 'cucina', alt: 'Cucina con tavolo da pranzo', altEn: 'Kitchen with dining table' },
  { name: 'soggiorno-2', alt: 'Soggiorno e zona giorno', altEn: 'Living area' },
  { name: 'cucina-2', alt: 'Zona pranzo luminosa', altEn: 'Bright dining area' },
  { name: 'cucina-3', alt: 'Cucina con forno e tavolo', altEn: 'Kitchen with oven and table' },
  { name: 'cucina-4', alt: 'Cucina attrezzata', altEn: 'Fully equipped kitchen' },
  { name: 'bagno', alt: 'Bagno con doccia', altEn: 'Bathroom with shower' },
  { name: 'esterno', alt: 'Ingresso della casa', altEn: 'Entrance of the house' },
  { name: 'esterno-2', alt: 'Facciata esterna', altEn: 'Outside of the house' },
];

const base = import.meta.env.BASE_URL;
export const photoSrc = (p: Photo, size: 800 | 1600 = 1600) => `${base}photos/${p.name}-${size}.jpg`;
export const photoSrcSet = (p: Photo) =>
  `${base}photos/${p.name}-800.jpg 800w, ${base}photos/${p.name}-1600.jpg 1600w`;

/** Foto con la didascalia nella lingua richiesta. */
export const localizedGallery = (lang: 'it' | 'en'): Photo[] =>
  lang === 'en' ? gallery.map((p) => ({ ...p, alt: p.altEn })) : gallery;
