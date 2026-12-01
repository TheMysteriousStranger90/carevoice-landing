import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Component, DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, TitleStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { SITE } from './content/site';
import { PageSeo, SeoTitleStrategy } from './seo';

@Component({ template: '' })
class BlankComponent {}

const ROOT = join(__dirname, '..', '..');
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');

/** The routes with SEO data are the real pages: every one is prerendered and in the sitemap. */
const pages = routes.flatMap((r) => {
  const seo = r.data?.['seo'] as PageSeo | undefined;
  return seo ? [{ path: r.path!, title: r.title as string, seo }] : [];
});

describe('SeoTitleStrategy', () => {
  let doc: Document;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          pages.map((p) => ({
            path: p.path,
            title: p.title,
            data: { seo: p.seo },
            component: BlankComponent
          }))
        ),
        { provide: TitleStrategy, useClass: SeoTitleStrategy }
      ]
    });
    doc = TestBed.inject(DOCUMENT);
  });

  const meta = (attr: string, value: string) =>
    doc.head.querySelector(`meta[${attr}="${value}"]`)?.getAttribute('content');

  it.each(pages.map((p) => [p.path || '(home)', p] as const))(
    'sets title, description, canonical and og:url for %s',
    async (_label, page) => {
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl(`/${page.path}`);

      const url = SITE.url + page.seo.path;
      expect(doc.title).toBe(page.title);
      expect(meta('name', 'description')).toBe(page.seo.description);
      expect(meta('property', 'og:title')).toBe(page.title);
      expect(meta('property', 'og:url')).toBe(url);
      expect(doc.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(url);
      expect(doc.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    }
  );
});

describe('SEO data: one source, static files in sync', () => {
  it('gives every real page a unique title and a description', () => {
    expect(pages.map((p) => p.path)).toEqual(['', 'privacy', 'terms', 'hipaa']);
    expect(new Set(pages.map((p) => p.title)).size).toBe(pages.length);
    for (const page of pages) {
      expect(page.seo.description.length).toBeGreaterThan(50);
      expect(page.seo.path).toBe(page.path ? `${page.path}/` : '');
    }
  });

  it('keeps index.html title, description, canonical and og:url equal to SITE', () => {
    const html = read('src/index.html');
    expect(html).toContain(`<title>${SITE.title}</title>`);
    expect(html.replace(/\s+/g, ' ')).toContain(`content="${SITE.description}"`);
    expect(html).toContain(`<link rel="canonical" href="${SITE.url}" />`);
    expect(html.replace(/\s+/g, ' ')).toContain(`property="og:url" content="${SITE.url}"`);
  });

  it('lists exactly the real pages in sitemap.xml', () => {
    const locs = [...read('public/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toEqual(pages.map((p) => SITE.url + p.seo.path));
  });

  it('points robots.txt at the sitemap on the canonical host', () => {
    expect(read('public/robots.txt')).toContain(`Sitemap: ${SITE.url}sitemap.xml`);
  });
});
