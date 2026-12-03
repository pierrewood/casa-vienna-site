import { createHmac, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 ore

function sign(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function checkPassword(given: string, expected: string): boolean {
  if (!expected) return false;
  // Confronto su hash per non rivelare la lunghezza della password
  const h = (s: string) => createHmac('sha256', 'pw').update(s).digest('hex');
  return safeEqual(h(given), h(expected));
}

export function issueToken(secret: string, now = Date.now()): { token: string; expiresAt: string } {
  const exp = now + TOKEN_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ sub: 'admin', exp })).toString('base64url');
  return { token: `${payload}.${sign(payload, secret)}`, expiresAt: new Date(exp).toISOString() };
}

export function verifyToken(token: string, secret: string, now = Date.now()): boolean {
  const [payload, signature] = token.split('.');
  if (!payload || !signature || !safeEqual(signature, sign(payload, secret))) return false;
  try {
    const { exp } = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { exp: number };
    return typeof exp === 'number' && exp > now;
  } catch {
    return false;
  }
}

export function requireAdmin(secret: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const header = req.get('authorization') ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (token && verifyToken(token, secret)) return next();
    res.status(401).json({ error: 'Accesso non autorizzato', code: 'UNAUTHORIZED' });
  };
}
