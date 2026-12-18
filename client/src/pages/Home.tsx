import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Lightbox } from '../components/Lightbox';
import { localizedGallery, photoSrc, photoSrcSet } from '../lib/gallery';
import { useI18n } from '../lib/i18n';
import { euroRounded } from '../lib/format';
import { useProperty } from '../lib/PropertyContext';

export function Home() {
  const { property, error } = useProperty();
  const location = useLocation();
  const [viewer, setViewer] = useState<number | null>(null);
  const { lang, t, r } = useI18n();
  const gallery = localizedGallery(lang);
  const money = (c: number) => euroRounded(c, t.locale);

  useEffect(() => {
    if (location.hash && property) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash, property]);

  if (error) return <div className="container page"><div className="alert alert--error">{error}</div></div>;
  if (!property) return <div className="page-loader" aria-label={t.loading} />;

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
            <Link to={r.book} className="btn btn--primary btn--lg">
              {t.home.checkAvailability}
            </Link>
            <span className="hero__price">
              {t.home.from} <strong>{money(lowest)}</strong> / {t.home.perNight}
            </span>
          </div>
        </div>
      </section>

      <section className="container highlights">
        <div className="highlight">
          <span className="highlight__icon" aria-hidden>👥</span>
          <strong>{t.home.upTo(property.maxGuests)}</strong>
          <span>{t.home.rooms}</span>
        </div>
        <div className="highlight">
          <span className="highlight__icon" aria-hidden>🔑</span>
          <strong>{t.home.checkInFrom(property.checkInFrom)}</strong>
          <span>{t.home.checkOutBy(property.checkOutBy)}</span>
        </div>
        <div className="highlight">
          <span className="highlight__icon" aria-hidden>💶</span>
          <strong>{t.home.noFees}</strong>
          <span>{t.home.bookDirect}</span>
        </div>
      </section>

      <section className="container section two-col">
        <div>
          <h2>{t.home.welcome(property.name)}</h2>
          {property.description.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <div className="card">
          <h3>{t.home.theRooms}</h3>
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
            <h2>{t.home.gallery}</h2>
            {gallery.length > 0 && (
              <button className="btn btn--ghost btn--sm" onClick={() => setViewer(0)}>
                {t.home.seeAll(gallery.length)}
              </button>
            )}
          </div>
          <div className="gallery">
            {gallery.length
              ? gallery.slice(0, 6).map((p, i) => (
                  <button key={p.name} className="gallery__item" onClick={() => setViewer(i)} aria-label={t.home.openPhoto(p.alt)}>
                    <img src={photoSrc(p, 800)} alt={p.alt} loading="lazy" width={800} height={534} />
                    {i === 5 && gallery.length > 6 && <span className="gallery__more">+{gallery.length - 6}</span>}
                  </button>
                ))
              : Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className="gallery__placeholder">
                    {t.home.photo(i + 1)}
                  </div>
                ))}
          </div>
        </div>
      </section>

      <section id="servizi" className="container section">
        <h2>{t.home.amenities}</h2>
        <ul className="amenities">
          {property.amenities.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </section>

      <section className="container section two-col">
        <div className="card">
          <h3>{t.home.houseRules}</h3>
          <ul className="bullets">
            {property.houseRules.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3>{t.home.prices}</h3>
          <ul className="bullets">
            <li>{t.home.priceFrom(money(lowest), property.includedGuests)}</li>
            {property.extraGuestFee > 0 && <li>{t.home.extraGuest(money(property.extraGuestFee))}</li>}
            <li>{t.home.cleaning(money(property.cleaningFee))}</li>
            <li>{t.home.minStay(property.minNights)}</li>
            <li>{property.cancellationPolicy}</li>
          </ul>
        </div>
      </section>

      <section id="posizione" className="container section">
        <h2>{t.home.location}</h2>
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
            {t.home.openMaps}
          </a>
        </div>
      </section>

      <section className="container section cta">
        <h2>{t.home.ctaTitle}</h2>
        <p>{t.home.ctaText}</p>
        <Link to={r.book} className="btn btn--primary btn--lg">
          {t.home.ctaButton}
        </Link>
      </section>

      {viewer !== null && (
        <Lightbox photos={gallery} index={viewer} onChange={setViewer} onClose={() => setViewer(null)} />
      )}

      {/* Barra fissa per dispositivi mobili */}
      <div className="mobile-bar">
        <span>
          {t.home.from} <strong>{money(lowest)}</strong> / {t.home.perNight}
        </span>
        <Link to={r.book} className="btn btn--primary">
          {t.home.book}
        </Link>
      </div>
    </>
  );
}
