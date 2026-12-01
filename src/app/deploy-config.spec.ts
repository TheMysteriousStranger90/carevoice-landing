import { readFileSync } from 'node:fs';
import { join } from 'node:path';

interface SwaRoute {
  route: string;
  headers?: Record<string, string>;
}
interface SwaConfig {
  globalHeaders: Record<string, string>;
  routes: SwaRoute[];
  mimeTypes: Record<string, string>;
  navigationFallback: { rewrite: string; exclude: string[] };
}

const config: SwaConfig = JSON.parse(
  readFileSync(join(__dirname, '..', '..', 'public', 'staticwebapp.config.json'), 'utf8')
);
const cacheFor = (route: string) =>
  config.routes.find((r) => r.route === route)?.headers?.['Cache-Control'];

describe('staticwebapp.config.json — security headers', () => {
  it('denies powerful features the landing page never uses', () => {
    const policy = config.globalHeaders['Permissions-Policy'];
    for (const feature of ['camera', 'microphone', 'geolocation']) {
      expect(policy).toContain(`${feature}=()`);
    }
  });

  // The script/style policy is a hash-based <meta> CSP added by scripts/csp.mjs (it must
  // work on GitHub Pages too). frame-ancestors is only honoured as a header, so it lives here;
  // the header must not restrict scripts, or it would override the hashes in the page.
  it('blocks framing by other sites without overriding the page CSP', () => {
    const csp = config.globalHeaders['Content-Security-Policy'];
    expect(csp).toBe("frame-ancestors 'self'");
  });

  it('keeps the classic hardening headers', () => {
    expect(config.globalHeaders['X-Content-Type-Options']).toBe('nosniff');
    expect(config.globalHeaders['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
  });
});

describe('staticwebapp.config.json — caching', () => {
  it('never marks everything immutable by default (index.html must revalidate after a deploy)', () => {
    expect(config.globalHeaders['Cache-Control']).toBe('no-cache');
    expect(config.globalHeaders['Cache-Control']).not.toMatch(/immutable|max-age=31536000/);
  });

  it.each(['/*.js', '/*.css', '/media/*'])('caches content-hashed %s files for a year', (route) => {
    expect(cacheFor(route)).toBe('public, max-age=31536000, immutable');
  });

  it('gives un-hashed screenshots a short cache', () => {
    expect(cacheFor('/screenshots/*')).toMatch(/max-age=86400/);
    expect(cacheFor('/screenshots/*')).not.toMatch(/immutable/);
  });

  it('serves JSON with the correct MIME type', () => {
    expect(config.mimeTypes['.json']).toBe('application/json');
  });

  it('falls back to the client-rendered shell, not the prerendered home page', () => {
    expect(config.navigationFallback.rewrite).toBe('/index.csr.html');
  });

  it('keeps static files out of the SPA fallback', () => {
    expect(config.navigationFallback.exclude).toContain('/screenshots/*');
    expect(config.navigationFallback.exclude).toContain('/media/*');
    expect(config.navigationFallback.exclude.join(',')).toMatch(/js,css/);
  });
});
