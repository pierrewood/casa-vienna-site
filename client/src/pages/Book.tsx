import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { DateRangePicker } from '../components/DateRangePicker';
import { PriceSummary } from '../components/PriceSummary';
import { Stepper } from '../components/Stepper';
import { api, ApiError } from '../lib/api';
import { addDays, diffDays } from '../lib/dates';
import { euro, mediumDate, plural } from '../lib/format';
import { useMediaQuery, useProperty } from '../lib/PropertyContext';
import type { GuestForm, Quote } from '../lib/types';

const EMPTY_GUEST: GuestForm = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  country: 'Italia',
  arrivalTime: '',
  notes: '',
  acceptTerms: false,
  website: '',
};

export function Book() {
  const { property } = useProperty();
  const navigate = useNavigate();
  const isWide = useMediaQuery('(min-width: 760px)');
  const [params, setParams] = useSearchParams();

  const checkIn = params.get('arrivo');
  const checkOut = params.get('partenza');
  const adults = Number(params.get('adulti') ?? 2);
  const children = Number(params.get('bambini') ?? 0);
  const step = params.get('step') === '2' && checkIn && checkOut ? 2 : 1;

  const update = (patch: Record<string, string | number | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') next.delete(k);
      else next.set(k, String(v));
    }
    setParams(next, { replace: true });
  };

  const [unavailable, setUnavailable] = useState<Set<string>>(new Set());
  const [loadingAvailability, setLoadingAvailability] = useState(true);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [guest, setGuest] = useState<GuestForm>(EMPTY_GUEST);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Disponibilità per tutta la finestra prenotabile
  const loadAvailability = useMemo(
    () => () => {
      if (!property) return;
      setLoadingAvailability(true);
      api
        .availability(property.bookingWindow.firstCheckIn, property.bookingWindow.lastCheckOut)
        .then((r) => setUnavailable(new Set(r.unavailable)))
        .catch(() => setUnavailable(new Set()))
        .finally(() => setLoadingAvailability(false));
    },
    [property],
  );
  useEffect(loadAvailability, [loadAvailability]);

  // Preventivo automatico quando cambiano date/ospiti
  useEffect(() => {
    setQuote(null);
    setQuoteError(null);
    if (!checkIn || !checkOut) return;
    let cancelled = false;
    setQuoting(true);
    const t = setTimeout(() => {
      api
        .quote({ checkIn, checkOut, adults, children })
        .then((q) => !cancelled && setQuote(q))
        .catch((e: Error) => !cancelled && setQuoteError(e.message))
        .finally(() => !cancelled && setQuoting(false));
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [checkIn, checkOut, adults, children]);

  if (!property) return <div className="page-loader" aria-label="Caricamento" />;

  const maxGuests = property.maxGuests;
  const nights = checkIn && checkOut ? diffDays(checkIn, checkOut) : 0;

  const setField = <K extends keyof GuestForm>(key: K, value: GuestForm[K]) => {
    setGuest((g) => ({ ...g, [key]: value }));
    setFieldErrors((e) => {
      const { [key]: _removed, ...rest } = e;
      return rest;
    });
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!checkIn || !checkOut) return;
    setSubmitting(true);
    setSubmitError(null);
    setFieldErrors({});
    try {
      const booking = await api.book({ checkIn, checkOut, adults, children }, guest);
      navigate(`/prenotazione/${booking.id}`, { state: { booking, justCreated: true } });
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
        if (err.fields) setFieldErrors(err.fields);
        if (err.code === 'NOT_AVAILABLE') loadAvailability();
      } else setSubmitError('Si è verificato un errore imprevisto.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container page book">
      <nav className="steps" aria-label="Passaggi">
        <button className={`steps__item${step === 1 ? ' is-active' : ''}`} onClick={() => update({ step: null })}>
          <span>1</span> Date e ospiti
        </button>
        <span className={`steps__item${step === 2 ? ' is-active' : ''}`}>
          <span>2</span> I tuoi dati
        </span>
      </nav>

      <div className="book__layout">
        <div className="book__main">
          {step === 1 ? (
            <>
              <section className="card">
                <h2 className="card__title">Quando vuoi venire?</h2>
                <DateRangePicker
                  checkIn={checkIn}
                  checkOut={checkOut}
                  onChange={(a, p) => update({ arrivo: a, partenza: p })}
                  unavailable={unavailable}
                  minDate={property.bookingWindow.firstCheckIn}
                  maxDate={property.bookingWindow.lastCheckOut}
                  months={isWide ? 2 : 1}
                  loading={loadingAvailability}
                />
              </section>
              <section className="card">
                <h2 className="card__title">Chi viene?</h2>
                <Stepper
                  label="Adulti"
                  hint="Dai 13 anni in su"
                  value={adults}
                  min={1}
                  max={maxGuests - children}
                  onChange={(v) => update({ adulti: v })}
                />
                <Stepper
                  label="Bambini"
                  hint="Da 0 a 12 anni"
                  value={children}
                  min={0}
                  max={maxGuests - adults}
                  onChange={(v) => update({ bambini: v })}
                />
                <p className="muted small">Massimo {plural(maxGuests, 'ospite', 'ospiti')}.</p>
              </section>
            </>
          ) : (
            <form className="card form" onSubmit={submit} noValidate>
              <h2 className="card__title">I tuoi dati</h2>
              <div className="form__row">
                <Field label="Nome" error={fieldErrors.firstName}>
                  <input
                    autoComplete="given-name"
                    required
                    value={guest.firstName}
                    onChange={(e) => setField('firstName', e.target.value)}
                  />
                </Field>
                <Field label="Cognome" error={fieldErrors.lastName}>
                  <input
                    autoComplete="family-name"
                    required
                    value={guest.lastName}
                    onChange={(e) => setField('lastName', e.target.value)}
                  />
                </Field>
              </div>
              <div className="form__row">
                <Field label="Email" error={fieldErrors.email}>
                  <input
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    required
                    value={guest.email}
                    onChange={(e) => setField('email', e.target.value)}
                  />
                </Field>
                <Field label="Telefono" error={fieldErrors.phone}>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    placeholder="+39 ..."
                    value={guest.phone}
                    onChange={(e) => setField('phone', e.target.value)}
                  />
                </Field>
              </div>
              <div className="form__row">
                <Field label="Paese di residenza" error={fieldErrors.country}>
                  <input
                    autoComplete="country-name"
                    value={guest.country}
                    onChange={(e) => setField('country', e.target.value)}
                  />
                </Field>
                <Field label="Orario di arrivo previsto" error={fieldErrors.arrivalTime}>
                  <select value={guest.arrivalTime} onChange={(e) => setField('arrivalTime', e.target.value)}>
                    <option value="">Non lo so ancora</option>
                    {['14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00', 'Dopo le 22:00'].map(
                      (t) => (
                        <option key={t}>{t}</option>
                      ),
                    )}
                  </select>
                </Field>
              </div>
              <Field label="Richieste particolari (facoltativo)" error={fieldErrors.notes}>
                <textarea rows={3} value={guest.notes} onChange={(e) => setField('notes', e.target.value)} />
              </Field>
              {/* Campo nascosto anti-spam */}
              <input
                className="hp"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden
                value={guest.website}
                onChange={(e) => setField('website', e.target.value)}
              />
              <label className={`checkbox${fieldErrors.acceptTerms ? ' has-error' : ''}`}>
                <input
                  type="checkbox"
                  checked={guest.acceptTerms}
                  onChange={(e) => setField('acceptTerms', e.target.checked)}
                />
                <span>
                  Accetto le condizioni di prenotazione e la politica di cancellazione: {property.cancellationPolicy}{' '}
                  Acconsento al trattamento dei dati personali ai fini della prenotazione.
                </span>
              </label>
              {submitError && <div className="alert alert--error">{submitError}</div>}
              <div className="form__actions">
                <button type="button" className="btn btn--ghost" onClick={() => update({ step: null })}>
                  Indietro
                </button>
                <button type="submit" className="btn btn--primary" disabled={submitting || !guest.acceptTerms}>
                  {submitting ? 'Invio in corso…' : 'Invia prenotazione'}
                </button>
              </div>
              <p className="muted small">
                Nessun pagamento online: riceverai un'email di riepilogo e ti contatteremo per la conferma e le modalità
                di pagamento.
              </p>
            </form>
          )}
        </div>

        <aside className="book__aside">
          <div className="card sticky">
            <h2 className="card__title">Il tuo soggiorno</h2>
            {!checkIn && <p className="muted">Seleziona le date per vedere il prezzo.</p>}
            {checkIn && !checkOut && (
              <p className="muted">
                Arrivo {mediumDate(checkIn)}. Ora scegli la partenza (minimo {property.minNights} notti, es.{' '}
                {mediumDate(addDays(checkIn, property.minNights))}).
              </p>
            )}
            {quoting && nights > 0 && <p className="muted">Calcolo del prezzo…</p>}
            {quoteError && <div className="alert alert--warning">{quoteError}</div>}
            {quote && <PriceSummary quote={quote} />}
            {step === 1 && (
              <button
                className="btn btn--primary btn--block"
                disabled={!quote}
                onClick={() => update({ step: 2 })}
              >
                Continua
              </button>
            )}
          </div>
          <p className="muted small center">
            Hai già prenotato? <Link to="/prenotazione">Controlla la tua prenotazione</Link>
          </p>
        </aside>
      </div>

      {/* Riepilogo fisso in basso su mobile */}
      {step === 1 && (
        <div className="mobile-bar mobile-bar--book">
          <span>
            {quote ? (
              <>
                <strong>{euro(quote.total)}</strong>
                <small> · {plural(quote.nights, 'notte', 'notti')}</small>
              </>
            ) : quoteError ? (
              <small className="text-error">{quoteError}</small>
            ) : (
              <small>{checkIn ? 'Scegli la partenza' : 'Scegli le date'}</small>
            )}
          </span>
          <button className="btn btn--primary" disabled={!quote} onClick={() => update({ step: 2 })}>
            Continua
          </button>
        </div>
      )}
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className={`field${error ? ' has-error' : ''}`}>
      <span className="field__label">{label}</span>
      {children}
      {error && <span className="field__error">{error}</span>}
    </label>
  );
}
