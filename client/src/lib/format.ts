const euroFmt = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });
const euroShort = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

export const euro = (cents: number) => euroFmt.format(cents / 100);
export const euroRounded = (cents: number) => euroShort.format(cents / 100);

const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);

export const shortDate = (iso: string) =>
  new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(toDate(iso));

export const mediumDate = (iso: string) =>
  new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    toDate(iso),
  );

export const longDate = (iso: string) =>
  new Intl.DateTimeFormat('it-IT', { dateStyle: 'full', timeZone: 'UTC' }).format(toDate(iso));

export const monthTitle = (year: number, month: number) =>
  new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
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
