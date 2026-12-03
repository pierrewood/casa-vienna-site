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
import './styles/global.css';

function NotFound() {
  return (
    <div className="container page narrow center">
      <h1>Pagina non trovata</h1>
      <Link to="/" className="btn btn--primary">
        Torna alla home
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
    <PropertyProvider>
      <Router>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="prenota" element={<Book />} />
            <Route path="prenotazione" element={<MyBooking />} />
            <Route path="prenotazione/:code" element={<MyBooking />} />
            <Route path="admin" element={<Admin />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Router>
    </PropertyProvider>
  </StrictMode>,
);
