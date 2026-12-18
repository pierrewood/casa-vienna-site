import { DICTS, type Lang } from './i18n';
import type { Booking, BookingStatus, Dashboard, GuestForm, Property, Quote, SyncResult } from './types';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

let apiLang: Lang = 'it';
/** Lingua usata per testi dei dati e messaggi di errore restituiti dal server. */
export const setApiLang = (lang: Lang) => {
  apiLang = lang;
};

async function request<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set('Content-Type', 'application/json');
  if (init.token) headers.set('Authorization', `Bearer ${init.token}`);
  if (!path.startsWith('/api/admin')) headers.set('X-Lang', apiLang);

  let res: Response;
  try {
    res = await fetch(path, { ...init, headers });
  } catch {
    throw new ApiError(DICTS[apiLang].network, 0, 'NETWORK');
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new ApiError(
      String(data.error ?? `Errore ${res.status}`),
      res.status,
      data.code as string | undefined,
      data.fields as Record<string, string> | undefined,
    );
  }
  return data as T;
}

interface Stay {
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
}

export const api = {
  property: (lang: Lang = 'it') => request<Property>(`/api/property?lang=${lang}`),
  availability: (from: string, to: string) =>
    request<{ unavailable: string[] }>(`/api/availability?from=${from}&to=${to}`),
  quote: (stay: Stay) => request<Quote>('/api/quote', { method: 'POST', body: JSON.stringify(stay) }),
  book: (stay: Stay, guest: GuestForm) =>
    request<Booking>('/api/bookings', { method: 'POST', body: JSON.stringify({ ...stay, ...guest }) }),
  lookup: (code: string, email: string) =>
    request<Booking>('/api/bookings/lookup', { method: 'POST', body: JSON.stringify({ code, email }) }),

  admin: {
    login: (password: string) =>
      request<{ token: string; expiresAt: string }>('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ password }),
      }),
    dashboard: (token: string) => request<Dashboard>('/api/admin/dashboard', { token }),
    bookings: (token: string, params: { status?: BookingStatus; upcoming?: boolean }) => {
      const q = new URLSearchParams();
      if (params.status) q.set('status', params.status);
      if (params.upcoming) q.set('upcoming', 'true');
      return request<Booking[]>(`/api/admin/bookings?${q}`, { token });
    },
    setStatus: (token: string, id: string, status: BookingStatus) =>
      request<Booking>(`/api/admin/bookings/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status }),
      }),
    sync: (token: string) => request<SyncResult>('/api/admin/sync', { method: 'POST', token }),
  },
};
