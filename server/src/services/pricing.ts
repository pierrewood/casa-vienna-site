import type { PropertyConfig } from '../config/property.js';
import { addDays, addMonths, diffDays, eachNight, inSeason } from '../lib/dates.js';

export interface NightPrice {
  date: string;
  price: number;
  season: string;
}

export interface Quote {
  checkIn: string;
  checkOut: string;
  nights: number;
  adults: number;
  children: number;
  nightly: NightPrice[];
  accommodation: number;
  extraGuests: number;
  cleaningFee: number;
  touristTax: number;
  total: number;
  currency: 'EUR';
}

export class StayError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
  }
}

export function priceForNight(config: PropertyConfig, date: string): NightPrice {
  const season = config.seasons.find((s) => inSeason(date, s.from, s.to));
  return season
    ? { date, price: season.nightlyPrice, season: season.name }
    : { date, price: config.baseNightlyPrice, season: 'Bassa stagione' };
}

export function minNightsFor(config: PropertyConfig, checkIn: string): number {
  const season = config.seasons.find((s) => inSeason(checkIn, s.from, s.to));
  return Math.max(config.minNights, season?.minNights ?? 0);
}

/** Verifica le regole del soggiorno (date, durata, ospiti). Lancia StayError se non valido. */
export function assertValidStay(
  config: PropertyConfig,
  stay: { checkIn: string; checkOut: string; adults: number; children: number },
  todayIso: string,
): void {
  const { checkIn, checkOut, adults, children } = stay;
  const nights = diffDays(checkIn, checkOut);

  if (nights <= 0) throw new StayError('La data di partenza deve essere successiva a quella di arrivo.', 'INVALID_RANGE');
  if (checkIn < addDays(todayIso, config.minAdvanceDays)) {
    throw new StayError(
      config.minAdvanceDays === 0
        ? 'La data di arrivo non può essere nel passato.'
        : `Le prenotazioni online richiedono almeno ${config.minAdvanceDays} giorno/i di anticipo.`,
      'TOO_SOON',
    );
  }
  if (checkOut > addMonths(todayIso, config.bookingWindowMonths)) {
    throw new StayError(
      `È possibile prenotare al massimo ${config.bookingWindowMonths} mesi in anticipo.`,
      'TOO_FAR',
    );
  }
  const minNights = minNightsFor(config, checkIn);
  if (nights < minNights) {
    throw new StayError(`Il soggiorno minimo per queste date è di ${minNights} notti.`, 'MIN_NIGHTS');
  }
  if (nights > config.maxNights) {
    throw new StayError(`Il soggiorno massimo è di ${config.maxNights} notti.`, 'MAX_NIGHTS');
  }
  if (adults < 1) throw new StayError('È necessario almeno un adulto.', 'NO_ADULTS');
  if (adults + children > config.maxGuests) {
    throw new StayError(`La casa può ospitare al massimo ${config.maxGuests} persone.`, 'TOO_MANY_GUESTS');
  }
}

export function calculateQuote(
  config: PropertyConfig,
  stay: { checkIn: string; checkOut: string; adults: number; children: number },
): Quote {
  const { checkIn, checkOut, adults, children } = stay;
  const nightly = eachNight(checkIn, checkOut).map((d) => priceForNight(config, d));
  const nights = nightly.length;
  const accommodation = nightly.reduce((sum, n) => sum + n.price, 0);
  const extraGuestCount = Math.max(0, adults + children - config.includedGuests);
  const extraGuests = extraGuestCount * config.extraGuestFee * nights;
  const touristTax = adults * Math.min(nights, config.touristTaxMaxNights) * config.touristTaxPerAdultPerNight;
  const cleaningFee = config.cleaningFee;

  return {
    checkIn,
    checkOut,
    nights,
    adults,
    children,
    nightly,
    accommodation,
    extraGuests,
    cleaningFee,
    touristTax,
    total: accommodation + extraGuests + cleaningFee + touristTax,
    currency: 'EUR',
  };
}
