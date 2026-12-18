export interface Season {
  name: string;
  from: string;
  to: string;
  nightlyPrice: number;
  minNights?: number;
}

export interface Property {
  name: string;
  tagline: string;
  description: string[];
  address: string;
  city: string;
  mapsUrl: string;
  bookingComUrl: string;
  airbnbUrl: string;
  contactEmail: string;
  contactPhone: string;
  checkInFrom: string;
  checkOutBy: string;
  maxGuests: number;
  includedGuests: number;
  extraGuestFee: number;
  baseNightlyPrice: number;
  cleaningFee: number;
  touristTaxPerAdultPerNight: number;
  touristTaxMaxNights: number;
  minNights: number;
  maxNights: number;
  minAdvanceDays: number;
  bookingWindowMonths: number;
  seasons: Season[];
  amenities: string[];
  rooms: { name: string; detail: string }[];
  distances: { place: string; distance: string }[];
  houseRules: string[];
  cancellationPolicy: string;
  cin: string;
  bookingWindow: { firstCheckIn: string; lastCheckOut: string };
}

export interface Quote {
  checkIn: string;
  checkOut: string;
  nights: number;
  adults: number;
  children: number;
  nightly: { date: string; price: number; season: string }[];
  accommodation: number;
  extraGuests: number;
  cleaningFee: number;
  touristTax: number;
  total: number;
  currency: 'EUR';
  minNights?: number;
}

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled';

export interface Booking {
  id: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  adults: number;
  children: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  arrivalTime: string;
  notes: string;
  totalCents: number;
  quote: Quote;
  status: BookingStatus;
  source: string;
  createdAt: string;
  updatedAt: string;
}

export interface GuestForm {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  arrivalTime: string;
  notes: string;
  acceptTerms: boolean;
  website: string;
}

export interface Dashboard {
  stats: { pending: number; upcoming: number; revenueConfirmed: number; occupiedNext30: number };
  sync: {
    enabled: boolean;
    status: { lastRun: string; ok: boolean; message: string; events: number } | null;
  };
  icalExportPath: string;
}

export interface SyncResult {
  ok: boolean;
  events: number;
  message: string;
  conflicts: string[];
}
