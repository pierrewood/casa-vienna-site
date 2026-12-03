import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '../lib/api';
import { dateTime, euro, guestsLabel, mediumDate, plural, STATUS_LABEL } from '../lib/format';
import type { Booking, BookingStatus, Dashboard } from '../lib/types';

const TOKEN_KEY = 'cv-admin-token';

function readToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function saveToken(token: string | null) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage non disponibile */
  }
}

export function Admin() {
  const [token, setToken] = useState<string | null>(readToken);

  const logout = useCallback(() => {
    saveToken(null);
    setToken(null);
  }, []);

  if (!token) {
    return (
      <Login
        onLogin={(t) => {
          saveToken(t);
          setToken(t);
        }}
      />
    );
  }
  return <AdminPanel token={token} onLogout={logout} />;
}

function Login({ onLogin }: { onLogin: (token: string) => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      onLogin((await api.admin.login(password)).token);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container page narrow">
      <h1>Area gestore</h1>
      <form className="card form" onSubmit={submit}>
        <label className="field">
          <span className="field__label">Password</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && <div className="alert alert--error">{error}</div>}
        <button className="btn btn--primary btn--block" disabled={loading}>
          {loading ? 'Accesso…' : 'Accedi'}
        </button>
      </form>
    </div>
  );
}

type Filter = 'upcoming' | BookingStatus | 'all';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'upcoming', label: 'Prossime' },
  { key: 'pending', label: 'Da confermare' },
  { key: 'confirmed', label: 'Confermate' },
  { key: 'cancelled', label: 'Cancellate' },
  { key: 'all', label: 'Tutte' },
];

function AdminPanel({ token, onLogout }: { token: string; onLogout: () => void }) {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState<Filter>('upcoming');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<{ id: string; status: BookingStatus } | null>(null);

  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) return onLogout();
      setError((err as Error).message);
    },
    [onLogout],
  );

  const load = useCallback(async () => {
    try {
      const params =
        filter === 'upcoming' ? { upcoming: true } : filter === 'all' ? {} : { status: filter as BookingStatus };
      const [d, b] = await Promise.all([api.admin.dashboard(token), api.admin.bookings(token, params)]);
      setDashboard(d);
      setBookings(b);
      setError(null);
    } catch (err) {
      handleError(err);
    }
  }, [token, filter, handleError]);

  useEffect(() => {
    void load();
  }, [load]);

  async function changeStatus(b: Booking, status: BookingStatus) {
    setConfirming(null);
    setBusyId(b.id);
    try {
      await api.admin.setStatus(token, b.id, status);
      setNotice(`Prenotazione ${b.id}: ${STATUS_LABEL[status].toLowerCase()}.`);
      await load();
    } catch (err) {
      handleError(err);
    } finally {
      setBusyId(null);
    }
  }

  async function sync() {
    setSyncing(true);
    try {
      const r = await api.admin.sync(token);
      setNotice(
        r.ok
          ? `${r.message}: ${plural(r.events, 'periodo occupato importato', 'periodi occupati importati')}.` +
              (r.conflicts.length ? ` Controlla: ${r.conflicts.join(', ')}` : '')
          : `Sincronizzazione non riuscita: ${r.message}`,
      );
      await load();
    } catch (err) {
      handleError(err);
    } finally {
      setSyncing(false);
    }
  }

  const exportUrl = dashboard ? `${window.location.origin}${dashboard.icalExportPath}` : '';

  return (
    <div className="container page admin">
      <div className="admin__head">
        <h1>Prenotazioni</h1>
        <button className="btn btn--ghost btn--sm" onClick={onLogout}>
          Esci
        </button>
      </div>

      {error && <div className="alert alert--error">{error}</div>}
      {notice && (
        <div className="alert alert--info" role="status">
          {notice}
          <button className="link-btn" onClick={() => setNotice(null)} aria-label="Chiudi">
            ✕
          </button>
        </div>
      )}

      {dashboard && (
        <div className="stats">
          <Stat label="Da confermare" value={String(dashboard.stats.pending)} accent={dashboard.stats.pending > 0} />
          <Stat label="Arrivi nei prossimi 30 giorni" value={String(dashboard.stats.upcoming)} />
          <Stat label="Notti occupate (30 gg)" value={`${dashboard.stats.occupiedNext30}/30`} />
          <Stat label="Incasso confermato futuro" value={euro(dashboard.stats.revenueConfirmed)} />
        </div>
      )}

      {dashboard && (
        <section className="card sync">
          <div>
            <h2 className="card__title">Sincronizzazione Booking.com</h2>
            {dashboard.sync.enabled ? (
              dashboard.sync.status ? (
                <p className={dashboard.sync.status.ok ? 'muted' : 'text-error'}>
                  Ultimo aggiornamento {dateTime(dashboard.sync.status.lastRun)} · {dashboard.sync.status.message}
                  {dashboard.sync.status.ok && ` · ${dashboard.sync.status.events} periodi occupati`}
                </p>
              ) : (
                <p className="muted">In attesa della prima sincronizzazione.</p>
              )
            ) : (
              <p className="text-error">
                Non configurata: imposta BOOKING_ICAL_URL con l'URL di esportazione del calendario Booking.com.
              </p>
            )}
            <label className="field">
              <span className="field__label">URL da importare su Booking.com (Sincronizza calendari → Importa)</span>
              <div className="copy">
                <input readOnly value={exportUrl} onFocus={(e) => e.target.select()} />
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => navigator.clipboard?.writeText(exportUrl).then(() => setNotice('URL copiato.'))}
                >
                  Copia
                </button>
              </div>
            </label>
          </div>
          <button className="btn btn--primary" onClick={sync} disabled={!dashboard.sync.enabled || syncing}>
            {syncing ? 'Sincronizzazione…' : 'Sincronizza ora'}
          </button>
        </section>
      )}

      <div className="tabs" role="tablist">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            role="tab"
            aria-selected={filter === f.key}
            className={`tabs__item${filter === f.key ? ' is-active' : ''}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {bookings.length === 0 ? (
        <p className="muted center">Nessuna prenotazione in questa vista.</p>
      ) : (
        <ul className="booking-list">
          {bookings.map((b) => (
            <li key={b.id} className="card booking-item">
              <div className="booking-item__top">
                <div>
                  <strong>
                    {b.firstName} {b.lastName}
                  </strong>
                  <span className="muted small nowrap"> · {b.id}</span>
                </div>
                <span className={`badge badge--${b.status}`}>{STATUS_LABEL[b.status]}</span>
              </div>
              <div className="booking-item__dates">
                {mediumDate(b.checkIn)} → {mediumDate(b.checkOut)} · {plural(b.nights, 'notte', 'notti')} ·{' '}
                {guestsLabel(b.adults, b.children)}
              </div>
              <div className="booking-item__meta">
                <a href={`mailto:${b.email}`}>{b.email}</a>
                <a href={`tel:${b.phone.replace(/\s/g, '')}`}>{b.phone}</a>
                {b.country && <span>{b.country}</span>}
                {b.arrivalTime && <span>Arrivo: {b.arrivalTime}</span>}
              </div>
              {b.notes && <p className="booking-item__notes">“{b.notes}”</p>}
              <div className="booking-item__bottom">
                <strong>{euro(b.totalCents)}</strong>
                <span className="muted small">Ricevuta {dateTime(b.createdAt)}</span>
                {confirming?.id === b.id ? (
                  <div className="booking-item__actions booking-item__confirm" role="group">
                    <span>{confirming.status === 'confirmed' ? 'Confermare la prenotazione?' : 'Cancellare la prenotazione?'}</span>
                    <button className="btn btn--ghost btn--sm" onClick={() => setConfirming(null)}>
                      No
                    </button>
                    <button
                      className={`btn btn--sm ${confirming.status === 'cancelled' ? 'btn--danger-solid' : 'btn--primary'}`}
                      disabled={busyId === b.id}
                      onClick={() => changeStatus(b, confirming.status)}
                    >
                      {confirming.status === 'cancelled' ? 'Sì, cancella' : 'Sì, conferma'}
                    </button>
                  </div>
                ) : (
                  <div className="booking-item__actions">
                    {b.status !== 'confirmed' && (
                      <button
                        className="btn btn--primary btn--sm"
                        disabled={busyId === b.id}
                        onClick={() => setConfirming({ id: b.id, status: 'confirmed' })}
                      >
                        Conferma
                      </button>
                    )}
                    {b.status !== 'cancelled' && (
                      <button
                        className="btn btn--danger btn--sm"
                        disabled={busyId === b.id}
                        onClick={() => setConfirming({ id: b.id, status: 'cancelled' })}
                      >
                        Cancella
                      </button>
                    )}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`stat${accent ? ' stat--accent' : ''}`}>
      <span className="stat__value">{value}</span>
      <span className="stat__label">{label}</span>
    </div>
  );
}
