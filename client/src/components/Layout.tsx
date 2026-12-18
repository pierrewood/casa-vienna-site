import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useProperty } from '../lib/PropertyContext';

export function Layout() {
  const { property } = useProperty();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
    if (!location.hash) window.scrollTo(0, 0);
  }, [location.pathname, location.hash]);

  // Titolo della scheda durante la navigazione interna (al primo caricamento lo imposta il server)
  useEffect(() => {
    const p = location.pathname.replace(/\/+$/, '') || '/';
    const titles: Record<string, string> = {
      '/': 'Casa Vienna – Casa vacanze a Salice Salentino (Salento)',
      '/prenota': 'Prenota Casa Vienna – Disponibilità e prezzi, Salento',
      '/admin': 'Area gestore | Casa Vienna',
    };
    document.title = titles[p] ?? (p.startsWith('/prenotazione') ? 'La tua prenotazione | Casa Vienna' : 'Pagina non trovata | Casa Vienna');
  }, [location.pathname]);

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
          <Link to="/" className="brand">
            <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" width={40} height={40} />
            <span>{name}</span>
          </Link>
          <button
            className="header__toggle"
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            <span />
            <span />
            <span />
          </button>
          <nav className={`header__nav${open ? ' is-open' : ''}`}>
            <NavLink to="/" end>
              La casa
            </NavLink>
            <Link to={{ pathname: '/', hash: 'servizi' }}>Servizi</Link>
            <Link to={{ pathname: '/', hash: 'posizione' }}>Posizione</Link>
            <NavLink to="/prenotazione">La mia prenotazione</NavLink>
            <NavLink to="/prenota" className="btn btn--primary btn--sm">
              Prenota ora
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
                Ci trovi anche su Booking.com
              </a>
              <a href={property.airbnbUrl} target="_blank" rel="noreferrer">
                Ci trovi anche su Airbnb
              </a>
            </div>
          )}
          <p className="footer__copy">
            © {new Date().getFullYear()} {name} · <a href="/admin">Area gestore</a>
          </p>
        </div>
      </footer>
    </>
  );
}
