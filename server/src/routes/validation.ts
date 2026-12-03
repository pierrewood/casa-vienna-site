import { z } from 'zod';
import { isIsoDate } from '../lib/dates.js';

const isoDate = z.string().refine(isIsoDate, 'Data non valida (formato atteso AAAA-MM-GG)');

export const staySchema = z.object({
  checkIn: isoDate,
  checkOut: isoDate,
  adults: z.coerce.number().int().min(1).max(20),
  children: z.coerce.number().int().min(0).max(20).default(0),
});

export const bookingSchema = staySchema.extend({
  firstName: z.string().trim().min(1, 'Nome obbligatorio').max(80),
  lastName: z.string().trim().min(1, 'Cognome obbligatorio').max(80),
  email: z.string().trim().email('Email non valida').max(160),
  phone: z
    .string()
    .trim()
    .min(6, 'Telefono non valido')
    .max(30)
    .regex(/^[+()\d\s.-]+$/, 'Telefono non valido'),
  country: z.string().trim().max(60).default(''),
  arrivalTime: z
    .string()
    .trim()
    .max(20)
    .default(''),
  notes: z.string().trim().max(1000).default(''),
  acceptTerms: z.literal(true, { errorMap: () => ({ message: 'È necessario accettare le condizioni' }) }),
  /** Campo trappola anti-spam: deve restare vuoto */
  website: z.string().max(0).optional(),
});

export const availabilityQuerySchema = z.object({
  from: isoDate,
  to: isoDate,
});

export const lookupSchema = z.object({
  code: z.string().trim().min(4).max(20),
  email: z.string().trim().email(),
});

export const statusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'cancelled']),
});

export const loginSchema = z.object({
  password: z.string().min(1).max(200),
});
