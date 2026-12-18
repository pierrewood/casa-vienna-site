import { describe, expect, it } from 'vitest';
import { property } from '../src/config/property.js';
import { headTags, homeStaticHtml, pageMeta, robotsTxt, sitemapXml, structuredData } from '../src/seo.js';
import { isPage } from '../src/worker.js';

const base = 'https://casa-vienna.it';

describe('SEO', () => {
  it('indicizza home e prenota, esclude area gestore e pagine inesistenti', () => {
    expect(pageMeta('/', property)).toMatchObject({ index: true, status: 200 });
    expect(pageMeta('/prenota/', property)).toMatchObject({ index: true, status: 200 });
    expect(pageMeta('/admin', property)).toMatchObject({ index: false, status: 200 });
    expect(pageMeta('/prenotazione/ABC', property)).toMatchObject({ index: false });
    expect(pageMeta('/non-esiste', property)).toMatchObject({ index: false, status: 404 });
  });

  it('titoli e descrizioni entro le lunghezze consigliate', () => {
    for (const path of ['/', '/prenota']) {
      const m = pageMeta(path, property);
      expect(m.title.length).toBeLessThanOrEqual(65);
      expect(m.description.length).toBeLessThanOrEqual(160);
    }
  });

  it('head con canonical, Open Graph e dati strutturati validi', () => {
    const tags = headTags('/prenota/', property, base);
    expect(tags).toContain('<link rel="canonical" href="https://casa-vienna.it/prenota" />');
    expect(tags).toContain('og:image');
    const json = /<script type="application\/ld\+json">(.*)<\/script>/.exec(tags)![1];
    const data = JSON.parse(json);
    expect(data['@type']).toBe('VacationRental');
    expect(data.address.postalCode).toBe('73015');
    expect(data.containsPlace.occupancy.maxValue).toBe(property.maxGuests);
    expect(headTags('/admin', property, base)).toContain('noindex');
    expect(headTags('/admin', property, base)).not.toContain('canonical');
  });

  it('dati strutturati con almeno 5 immagini assolute', () => {
    const d = structuredData(property, base) as { image: string[] };
    expect(d.image.length).toBeGreaterThanOrEqual(5);
    expect(d.image.every((u) => u.startsWith(base))).toBe(true);
  });

  it('testo statico della home con h1 ed escape HTML', () => {
    const html = homeStaticHtml({ ...property, tagline: '<script>x</script>' });
    expect(html).toContain('<h1>');
    expect(html).not.toContain('<script>');
  });

  it('robots.txt e sitemap', () => {
    expect(robotsTxt(base)).toContain('Sitemap: https://casa-vienna.it/sitemap.xml');
    expect(robotsTxt(base)).toContain('Disallow: /admin');
    const sm = sitemapXml(property, base);
    expect(sm).toContain('<loc>https://casa-vienna.it/</loc>');
    expect(sm).toContain('<loc>https://casa-vienna.it/prenota</loc>');
    expect(sm).not.toContain('/admin');
  });

  it('distingue pagine e file statici', () => {
    const get = new Request('https://x/');
    expect(isPage(get, '/')).toBe(true);
    expect(isPage(get, '/prenota')).toBe(true);
    expect(isPage(get, '/photos/a.jpg')).toBe(false);
    expect(isPage(new Request('https://x/', { method: 'POST' }), '/')).toBe(false);
  });
});
