/**
 * Punto di ingresso del Cloudflare Worker.
 * - fetch: API (/api/*) e calendario iCal (/calendar/*); il sito React è servito come asset statico.
 * - scheduled: sincronizzazione periodica con Booking.com (vedi "triggers" in wrangler.jsonc).
 */
import { createApp, services } from './app.js';
import type { Env } from './env.js';
import { cleanupRateLimits } from './lib/rateLimit.js';

const app = createApp();

export default {
  fetch: app.fetch,

  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    const { sync } = services(env);
    ctx.waitUntil(Promise.all([sync.syncBookingCom(), cleanupRateLimits(env.DB, 24 * 60 * 60_000)]));
  },
} satisfies ExportedHandler<Env>;
