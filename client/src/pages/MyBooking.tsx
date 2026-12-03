import { useState, type FormEvent } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { PriceSummary } from '../components/PriceSummary';
import { api } from '../lib/api';
import { STATUS_LABEL } from '../lib/format';
import { useProperty } from '../lib/PropertyContext';
import type { Booking } from '../lib/types';

export function MyBooking() {
  const { code: codeParam } = useParams();
  const location = useLocation();
  const state = location.state as { booking?: Booking; justCreated?: boolean } | null;
  const { property } = useProperty();

  const [booking, setBooking] = useState<Booking | null>(state?.booking ?? null);
  const [code, setCode] = useState(codeParam ?? '');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function lookup(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      setBooking(await api.lookup(code, email));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  if (booking) {
    return (
      <div className="container page narrow">
        {state?.justCreated && (
          <div className="success-hero">
            <div className="success-hero__icon" aria-hidden>
              ✓
            </div>
            <h1>Grazie, {booking.firstName}!</h1>
            <p>
              {booking.status === 'confirmed'
                ? 'La tua prenotazione è confermata.'
                : 'Abbiamo ricevuto la tua richiesta di prenotazione. Ti contatteremo a breve per la conferma.'}{' '}
              Ti abbiamo inviato un riepilogo a <strong>{booking.email}</strong>.
            </p>
          </div>
        )}
        <div className="card">
          <div className="booking-head">
            <div>
              <span className="muted small">Codice prenotazione</span>
              <div className="booking-code">{booking.id}</div>
            </div>
            <span className={`badge badge--${booking.status}`}>{STATUS_LABEL[booking.status]}</span>
          </div>
          <PriceSummary quote={booking.quote} />
          {property && (
            <ul className="bullets small">
              <li>Check-in dalle {property.checkInFrom}, check-out entro le {property.checkOutBy}</li>
              <li>{property.address}, {property.city}</li>
              <li>
                Contatti: <a href={`mailto:${property.contactEmail}`}>{property.contactEmail}</a> ·{' '}
                <a href={`tel:${property.contactPhone.replace(/\s/g, '')}`}>{property.contactPhone}</a>
              </li>
            </ul>
          )}
          <p className="muted small">Conserva il codice: ti servirà per consultare la prenotazione.</p>
        </div>
        <p className="center">
          <Link to="/" className="btn btn--ghost">
            Torna alla home
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="container page narrow">
      <h1>La mia prenotazione</h1>
      <p className="muted">Inserisci il codice ricevuto via email e l'indirizzo email usato per prenotare.</p>
      <form className="card form" onSubmit={lookup}>
        <label className="field">
          <span className="field__label">Codice prenotazione</span>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="CV-XXXXXX"
            autoCapitalize="characters"
            required
          />
        </label>
        <label className="field">
          <span className="field__label">Email</span>
          <input type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        {error && <div className="alert alert--error">{error}</div>}
        <button className="btn btn--primary btn--block" disabled={loading}>
          {loading ? 'Ricerca…' : 'Cerca prenotazione'}
        </button>
      </form>
    </div>
  );
}
