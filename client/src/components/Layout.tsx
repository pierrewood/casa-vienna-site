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

  const name = property?.name ?? 'Casa Vienna';

  return (
    <>
      <header className="header">
        <div className="container header__inner">
          <Link to="/" className="brand">
            <img src="/logo.png" alt="" width={40} height={40} />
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
            <a href="/#servizi">Servizi</a>
            <a href="/#posizione">Posizione</a>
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
            </div>
          )}
          <p className="footer__copy">
            © {new Date().getFullYear()} {name} · <Link to="/admin">Area gestore</Link>
          </p>
        </div>
      </footer>
    </>
  );
}
