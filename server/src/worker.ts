/**
 * Punto di ingresso del Cloudflare Worker.
 * - fetch: reindirizza www.<dominio> al dominio principale (PUBLIC_URL), gestisce API (/api/*)
 *   e calendario iCal (/calendar/*) e serve il sito React dagli asset statici.
 * - scheduled: sincronizzazione periodica con Booking.com (vedi "triggers" in wrangler.jsonc).
 */
import { createApp, services } from './app.js';
import type { Env } from './env.js';
import { cleanupRateLimits } from './lib/rateLimit.js';

const app = createApp();

/** Se la richiesta arriva su www.<host principale>, restituisce il redirect permanente all'host principale. */
export function canonicalRedirect(request: Request, publicUrl: string | undefined): Response | null {
  if (!publicUrl) return null;
  let canonical: URL;
  try {
    canonical = new URL(publicUrl);
  } catch {
    return null;
  }
  const url = new URL(request.url);
  if (url.hostname !== `www.${canonical.hostname}`) return null;
  url.protocol = canonical.protocol;
  url.hostname = canonical.hostname;
  url.port = canonical.port;
  return Response.redirect(url.toString(), 301);
}

export default {
  async fetch(request, env, ctx) {
    const redirect = canonicalRedirect(request, env.PUBLIC_URL);
    if (redirect) return redirect;

    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/api/') || pathname.startsWith('/calendar/') || !env.ASSETS) {
      return app.fetch(request, env, ctx);
    }
    return env.ASSETS.fetch(request);
  },

  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    const { sync } = services(env);
    ctx.waitUntil(Promise.all([sync.syncBookingCom(), cleanupRateLimits(env.DB, 24 * 60 * 60_000)]));
  },
} satisfies ExportedHandler<Env>;
