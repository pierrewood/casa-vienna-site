/**
 * Punto di ingresso del Cloudflare Worker.
 * - fetch: reindirizza www.<dominio> al dominio principale (PUBLIC_URL), gestisce API (/api/*)
 *   e calendario iCal (/calendar/*) e serve il sito React dagli asset statici.
 * - scheduled: sincronizzazione periodica con Booking.com (vedi "triggers" in wrangler.jsonc).
 */
import { createApp, services } from './app.js';
import type { Env } from './env.js';
import { cleanupRateLimits } from './lib/rateLimit.js';
import { property } from './config/property.js';
import { headTags, homeStaticHtml, normalizePath, pageMeta, robotsTxt, sitemapXml } from './seo.js';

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

const text = (body: string, type: string) =>
  new Response(body, { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=3600' } });

/** Richiesta di una pagina del sito (non di un file statico come foto, script o icone). */
export function isPage(request: Request, pathname: string): boolean {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false;
  return pathname === '/index.html' || !/\.[a-z0-9]+$/i.test(pathname);
}

/** Serve index.html con titolo, meta SEO, dati strutturati e (nella home) il testo già pronto. */
async function renderPage(assets: Fetcher, url: URL, baseUrl: string): Promise<Response> {
  const index = await assets.fetch(new Request(new URL('/', url)));
  if (!index.ok) return index;
  const meta = pageMeta(url.pathname, property);
  const path = normalizePath(url.pathname);
  const isHome = path === '/' || path === '/en';
  let rewriter = new HTMLRewriter()
    .on('html', { element: (el) => { el.setAttribute('lang', meta.lang); } })
    .on('head > title', { element: (el) => { el.setInnerContent(meta.title); } })
    .on('head > meta[name="description"]', { element: (el) => { el.setAttribute('content', meta.description); } })
    .on('head', { element: (el) => { el.append(`\n    ${headTags(url.pathname, property, baseUrl)}\n  `, { html: true }); } });
  if (isHome) rewriter = rewriter.on('#root', { element: (el) => { el.setInnerContent(homeStaticHtml(property, meta.lang), { html: true }); } });
  const headers = new Headers(index.headers);
  headers.delete('ETag');
  headers.delete('Content-Length');
  headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
  if (!meta.index) headers.set('X-Robots-Tag', 'noindex, nofollow');
  return rewriter.transform(new Response(index.body, { status: meta.status, headers }));
}

export default {
  async fetch(request, env, ctx) {
    const redirect = canonicalRedirect(request, env.PUBLIC_URL);
    if (redirect) return redirect;

    const url = new URL(request.url);
    const { pathname } = url;
    if (pathname.startsWith('/api/') || pathname.startsWith('/calendar/') || !env.ASSETS) {
      return app.fetch(request, env, ctx);
    }
    const baseUrl = (env.PUBLIC_URL || url.origin).replace(/\/+$/, '');
    if (pathname === '/robots.txt') return text(robotsTxt(baseUrl), 'text/plain; charset=utf-8');
    if (pathname === '/sitemap.xml') return text(sitemapXml(property, baseUrl), 'application/xml; charset=utf-8');
    if (isPage(request, pathname)) return renderPage(env.ASSETS, url, baseUrl);
    return env.ASSETS.fetch(request);
  },

  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    const { sync } = services(env);
    ctx.waitUntil(Promise.all([sync.syncBookingCom(), cleanupRateLimits(env.DB, 24 * 60 * 60_000)]));
  },
} satisfies ExportedHandler<Env>;
