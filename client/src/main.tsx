import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { installMockApi } from './demo/mockApi';
import { PropertyProvider } from './lib/PropertyContext';
import { Admin } from './pages/Admin';
import { Book } from './pages/Book';
import { Home } from './pages/Home';
import { MyBooking } from './pages/MyBooking';
import { useI18n } from './lib/i18n';
import './styles/global.css';

function NotFound() {
  const { t, r } = useI18n();
  return (
    <div className="container page narrow center">
      <h1>{t.notFound.title}</h1>
      <Link to={r.home} className="btn btn--primary">
        {t.notFound.back}
      </Link>
    </div>
  );
}

const isDemo = import.meta.env.VITE_DEMO === 'true';
// In anteprima la navigazione resta interna alla pagina
const Router = isDemo ? MemoryRouter : BrowserRouter;

if (isDemo) installMockApi();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router>
      <PropertyProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="prenota" element={<Book />} />
            <Route path="prenotazione" element={<MyBooking />} />
            <Route path="prenotazione/:code" element={<MyBooking />} />
            <Route path="admin" element={<Admin />} />
            {/* Versione inglese */}
            <Route path="en" element={<Home />} />
            <Route path="en/book" element={<Book />} />
            <Route path="en/my-booking" element={<MyBooking />} />
            <Route path="en/my-booking/:code" element={<MyBooking />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </PropertyProvider>
    </Router>
  </StrictMode>,
);
