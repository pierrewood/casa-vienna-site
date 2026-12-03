/** Autenticazione dell'area gestore con token firmati HMAC (Web Crypto, compatibile con Workers). */

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 ore
const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s: string): string {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4);
  return atob(b64);
}

async function hmac(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
  ]);
  return toBase64Url(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(data))));
}

/** Confronto a tempo costante di due stringhe. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function checkPassword(given: string, expected: string): Promise<boolean> {
  if (!expected) return false;
  // Confronto tra hash, così non si rivela la lunghezza della password
  const [a, b] = await Promise.all([hmac('pw', given), hmac('pw', expected)]);
  return safeEqual(a, b);
}

export async function issueToken(secret: string, now = Date.now()): Promise<{ token: string; expiresAt: string }> {
  const exp = now + TOKEN_TTL_MS;
  const payload = toBase64Url(encoder.encode(JSON.stringify({ sub: 'admin', exp })));
  return { token: `${payload}.${await hmac(secret, payload)}`, expiresAt: new Date(exp).toISOString() };
}

export async function verifyToken(token: string, secret: string, now = Date.now()): Promise<boolean> {
  const [payload, signature] = token.split('.');
  if (!payload || !signature || !safeEqual(signature, await hmac(secret, payload))) return false;
  try {
    const { exp } = JSON.parse(fromBase64Url(payload)) as { exp: number };
    return typeof exp === 'number' && exp > now;
  } catch {
    return false;
  }
}

export function randomCode(alphabet: string, length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let out = '';
  // 256 % 32 === 0 → nessuna distorsione con l'alfabeto da 32 caratteri
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return out;
}
