import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, setApiLang } from './api';
import { useI18n } from './i18n';
import type { Property } from './types';

interface State {
  property: Property | null;
  error: string | null;
}

const PropertyContext = createContext<State>({ property: null, error: null });

export function PropertyProvider({ children }: { children: ReactNode }) {
  const { lang } = useI18n();
  const [state, setState] = useState<State & { lang?: string }>({ property: null, error: null });
  setApiLang(lang);

  useEffect(() => {
    let cancelled = false;
    api
      .property(lang)
      .then((property) => !cancelled && setState({ property, error: null, lang }))
      .catch((err: Error) => !cancelled && setState({ property: null, error: err.message, lang }));
    return () => {
      cancelled = true;
    };
  }, [lang]);

  return <PropertyContext.Provider value={state}>{children}</PropertyContext.Provider>;
}

export const useProperty = () => useContext(PropertyContext);

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}
