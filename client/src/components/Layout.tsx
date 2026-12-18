import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { switchLangPath, useI18n } from '../lib/i18n';
import { useProperty } from '../lib/PropertyContext';

export function Layout() {
  const { property } = useProperty();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { lang, t, r } = useI18n();

  useEffect(() => {
    setOpen(false);
    if (!location.hash) window.scrollTo(0, 0);
  }, [location.pathname, location.hash]);

  // Titolo della scheda e lingua della pagina durante la navigazione interna
  // (al primo caricamento li imposta il server)
  useEffect(() => {
    const p = location.pathname.replace(/\/+$/, '') || '/';
    document.documentElement.lang = lang;
    document.title =
      p === r.home
        ? t.titles.home
        : p === r.book
          ? t.titles.book
          : p.startsWith(r.myBooking)
            ? t.titles.myBooking
            : p === '/admin'
              ? t.titles.admin
              : t.titles.notFound;
  }, [location.pathname, lang, t, r]);

  const otherLang = lang === 'it' ? 'en' : 'it';
  const otherPath = switchLangPath(location.pathname, location.search, otherLang);

  const name = property?.name ?? 'Casa Vienna';

  return (
    <>
      {import.meta.env.VITE_DEMO === 'true' && (
        <div className="demo-banner">
          Anteprima dimostrativa: date occupate e prenotazioni sono di esempio e non vengono salvate. Area gestore: password <code>demo</code>.
        </div>
      )}
      <header className="header">
        <div className="container header__inner">
          <Link to={r.home} className="brand">
            <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" width={40} height={40} />
            <span>{name}</span>
          </Link>
          <button
            className="header__toggle"
            aria-label={t.nav.menu}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            <span />
            <span />
            <span />
          </button>
          <nav className={`header__nav${open ? ' is-open' : ''}`}>
            <NavLink to={r.home} end>
              {t.nav.house}
            </NavLink>
            <Link to={{ pathname: r.home, hash: 'servizi' }}>{t.nav.amenities}</Link>
            <Link to={{ pathname: r.home, hash: 'posizione' }}>{t.nav.location}</Link>
            <NavLink to={r.myBooking}>{t.nav.myBooking}</NavLink>
            <Link to={otherPath} hrefLang={otherLang} lang={otherLang} aria-label={t.nav.languageLabel} className="lang-switch">
              {t.nav.language}
            </Link>
            <NavLink to={r.book} className="btn btn--primary btn--sm">
              {t.nav.bookNow}
            </NavLink>
          </nav>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="footer">
        <div className="container footer__inner">
          <div>
            <strong>{name}</strong>
            {property && (
              <p>
                {property.address} · {property.city}
              </p>
            )}
          </div>
          {property && (
            <div className="footer__contacts">
              <a href={`mailto:${property.contactEmail}`}>{property.contactEmail}</a>
              <a href={`tel:${property.contactPhone.replace(/\s/g, '')}`}>{property.contactPhone}</a>
              <a href={property.bookingComUrl} target="_blank" rel="noreferrer">
                {t.footer.booking}
              </a>
              <a href={property.airbnbUrl} target="_blank" rel="noreferrer">
                {t.footer.airbnb}
              </a>
            </div>
          )}
          <p className="footer__copy">
            © {new Date().getFullYear()} {name}
            {property && <> · CIN {property.cin}</>} · <a href="/admin">{t.footer.admin}</a>
          </p>
        </div>
      </footer>
    </>
  );
}
