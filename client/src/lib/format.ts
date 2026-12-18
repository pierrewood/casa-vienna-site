/** Formattazione di prezzi e date. `locale` è "it-IT" (predefinito) o "en-GB". */
const nf = (locale: string, max?: number) =>
  new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: max });

export const euro = (cents: number, locale = 'it-IT') => nf(locale).format(cents / 100);
export const euroRounded = (cents: number, locale = 'it-IT') => nf(locale, 0).format(cents / 100);

const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);

export const shortDate = (iso: string, locale = 'it-IT') =>
  new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(toDate(iso));

export const mediumDate = (iso: string, locale = 'it-IT') =>
  new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    toDate(iso),
  );

export const longDate = (iso: string, locale = 'it-IT') =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'UTC' }).format(toDate(iso));

export const monthTitle = (year: number, month: number, locale = 'it-IT') =>
  new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month, 1)),
  );

export const dateTime = (iso: string) =>
  new Intl.DateTimeFormat('it-IT', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso));

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const guestsLabel = (adults: number, children: number) =>
  [plural(adults, 'adulto', 'adulti'), children ? plural(children, 'bambino', 'bambini') : null]
    .filter(Boolean)
    .join(', ');

export const STATUS_LABEL = {
  pending: 'In attesa di conferma',
  confirmed: 'Confermata',
  cancelled: 'Cancellata',
} as const;
