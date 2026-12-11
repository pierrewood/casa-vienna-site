import { describe, expect, it } from 'vitest';
import { canonicalRedirect } from '../src/worker.js';

const PUBLIC_URL = 'https://casa-vienna.it';

describe('canonicalRedirect', () => {
  it('reindirizza www al dominio principale mantenendo percorso e query', () => {
    const res = canonicalRedirect(new Request('https://www.casa-vienna.it/prenota?ospiti=2'), PUBLIC_URL);
    expect(res?.status).toBe(301);
    expect(res?.headers.get('Location')).toBe('https://casa-vienna.it/prenota?ospiti=2');
  });

  it('non tocca il dominio principale né altri host', () => {
    expect(canonicalRedirect(new Request('https://casa-vienna.it/'), PUBLIC_URL)).toBeNull();
    expect(canonicalRedirect(new Request('http://localhost:8787/'), PUBLIC_URL)).toBeNull();
    expect(canonicalRedirect(new Request('https://www.casa-vienna.it/'), undefined)).toBeNull();
  });
});
