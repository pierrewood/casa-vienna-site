import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Lightbox } from '../components/Lightbox';
import { gallery, photoSrc, photoSrcSet } from '../lib/gallery';
import { euroRounded } from '../lib/format';
import { useProperty } from '../lib/PropertyContext';

export function Home() {
  const { property, error } = useProperty();
  const location = useLocation();
  const [viewer, setViewer] = useState<number | null>(null);

  useEffect(() => {
    if (location.hash && property) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash, property]);

  if (error) return <div className="container page"><div className="alert alert--error">{error}</div></div>;
  if (!property) return <div className="page-loader" aria-label="Caricamento" />;

  const lowest = Math.min(property.baseNightlyPrice, ...property.seasons.map((s) => s.nightlyPrice));

  return (
    <>
      <section className="hero">
        <div className="hero__media">
          {gallery[0] ? (
            <img src={photoSrc(gallery[0])} srcSet={photoSrcSet(gallery[0])} sizes="100vw" alt={gallery[0].alt} fetchPriority="high" />
          ) : (
            <div className="hero__placeholder" />
          )}
        </div>
        <div className="container hero__content">
          <p className="eyebrow">{property.city}</p>
          <h1>{property.name}</h1>
          <p className="hero__tagline">{property.tagline}</p>
          <div className="hero__actions">
            <Link to="/prenota" className="btn btn--primary btn--lg">
              Verifica disponibilità
            </Link>
            <span className="hero__price">
              da <strong>{euroRounded(lowest)}</strong> / notte
            </span>
          </div>
        </div>
      </section>

      <section className="container highlights">
        <div className="highlight">
          <span className="highlight__icon" aria-hidden>👥</span>
          <strong>Fino a {property.maxGuests} ospiti</strong>
          <span>{property.rooms.length} ambienti</span>
        </div>
        <div className="highlight">
          <span className="highlight__icon" aria-hidden>🔑</span>
          <strong>Check-in dalle {property.checkInFrom}</strong>
          <span>Check-out entro le {property.checkOutBy}</span>
        </div>
        <div className="highlight">
          <span className="highlight__icon" aria-hidden>💶</span>
          <strong>Nessuna commissione</strong>
          <span>Prenoti direttamente con noi</span>
        </div>
      </section>

      <section className="container section two-col">
        <div>
          <h2>Benvenuti a {property.name}</h2>
          {property.description.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <div className="card">
          <h3>Gli ambienti</h3>
          <ul className="rooms">
            {property.rooms.map((r) => (
              <li key={r.name}>
                <strong>{r.name}</strong>
                <span>{r.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section section--tint">
        <div className="container">
          <div className="section__head">
            <h2>Galleria</h2>
            {gallery.length > 0 && (
              <button className="btn btn--ghost btn--sm" onClick={() => setViewer(0)}>
                Vedi tutte le {gallery.length} foto
              </button>
            )}
          </div>
          <div className="gallery">
            {gallery.length
              ? gallery.slice(0, 6).map((p, i) => (
                  <button key={p.name} className="gallery__item" onClick={() => setViewer(i)} aria-label={`Apri foto: ${p.alt}`}>
                    <img src={photoSrc(p, 800)} alt={p.alt} loading="lazy" width={800} height={534} />
                    {i === 5 && gallery.length > 6 && <span className="gallery__more">+{gallery.length - 6}</span>}
                  </button>
                ))
              : Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className="gallery__placeholder">
                    Foto {i + 1}
                  </div>
                ))}
          </div>
        </div>
      </section>

      <section id="servizi" className="container section">
        <h2>Servizi</h2>
        <ul className="amenities">
          {property.amenities.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </section>

      <section className="container section two-col">
        <div className="card">
          <h3>Regole della casa</h3>
          <ul className="bullets">
            {property.houseRules.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3>Prezzi e condizioni</h3>
          <ul className="bullets">
            <li>
              Prezzo per notte da {euroRounded(lowest)} (variabile in base alla stagione), per {property.includedGuests}{' '}
              ospiti
            </li>
            {property.extraGuestFee > 0 && (
              <li>Ospite aggiuntivo: {euroRounded(property.extraGuestFee)} a notte</li>
            )}
            <li>Pulizia finale: {euroRounded(property.cleaningFee)}</li>
            <li>Soggiorno minimo: {property.minNights} notti</li>
            <li>{property.cancellationPolicy}</li>
          </ul>
        </div>
      </section>

      <section id="posizione" className="container section">
        <h2>Nel cuore del Salento</h2>
        <ul className="distances">
          {property.distances.map((d) => (
            <li key={d.place}>
              <span>{d.place}</span>
              <strong>{d.distance}</strong>
            </li>
          ))}
        </ul>
        <div className="card location">
          <div>
            <strong>{property.address}</strong>
            <p>{property.city}</p>
          </div>
          <a className="btn btn--ghost" href={property.mapsUrl} target="_blank" rel="noreferrer">
            Apri in Google Maps
          </a>
        </div>
      </section>

      <section className="container section cta">
        <h2>Pronto a partire?</h2>
        <p>Scegli le date, ricevi subito il preventivo e conferma in pochi passaggi.</p>
        <Link to="/prenota" className="btn btn--primary btn--lg">
          Prenota il tuo soggiorno
        </Link>
      </section>

      {viewer !== null && (
        <Lightbox photos={gallery} index={viewer} onChange={setViewer} onClose={() => setViewer(null)} />
      )}

      {/* Barra fissa per dispositivi mobili */}
      <div className="mobile-bar">
        <span>
          da <strong>{euroRounded(lowest)}</strong> / notte
        </span>
        <Link to="/prenota" className="btn btn--primary">
          Prenota
        </Link>
      </div>
    </>
  );
}
