import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from './api';
import type { Property } from './types';

interface State {
  property: Property | null;
  error: string | null;
}

const PropertyContext = createContext<State>({ property: null, error: null });

export function PropertyProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ property: null, error: null });

  useEffect(() => {
    api
      .property()
      .then((property) => setState({ property, error: null }))
      .catch((err: Error) => setState({ property: null, error: err.message }));
  }, []);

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
