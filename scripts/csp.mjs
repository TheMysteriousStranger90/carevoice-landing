#!/usr/bin/env node
/**
 * Adds a hash-based Content-Security-Policy <meta> tag to every prerendered HTML page.
 *
 *   node scripts/csp.mjs [dist/carevoice-landing/browser]
 *
 * Runs after `ng build` (see the build:prod / build:pages npm scripts). Angular's own
 * `security.autoCsp` cannot be combined with prerendering, and GitHub Pages cannot send
 * response headers, so the policy has to live in the HTML. Prerendering and hydration
 * add small inline scripts (event-replay contract, stylesheet loader); each one is
 * allowed by its SHA-256 hash, so no 'unsafe-inline' is needed for scripts.
 *
 * It also fails the build if a page references an asset by a root-absolute URL (see
 * assertUrlsRespectBaseHref), which would break under the GitHub Pages base href.
 *
 * Keep the third-party origins below in sync with what the page actually uses:
 * Formspree (waitlist POST) and the youtube-nocookie embed.
 */
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = process.argv[2] ?? join(root, 'dist', 'carevoice-landing', 'browser');

const POLICY = {
  'default-src': ["'self'"],
  'script-src': ["'self'"], // + hashes of the page's inline scripts
  // Angular sets inline style attributes (and component <style> tags).
  'style-src': ["'self'", "'unsafe-inline'"],
  'img-src': ["'self'", 'data:'],
  'font-src': ["'self'"],
  'connect-src': ["'self'", 'https://formspree.io'],
  'frame-src': ['https://www.youtube-nocookie.com'],
  'object-src': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'"]
};

/** Script types the browser does not execute (data blocks), so CSP does not apply. */
const DATA_TYPES = /type="application\/(ld\+)?json"/;
const MARKER = 'http-equiv="Content-Security-Policy"';

async function htmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((e) =>
      e.isDirectory()
        ? htmlFiles(join(dir, e.name))
        : e.name.endsWith('.html')
          ? [join(dir, e.name)]
          : []
    )
  );
  return nested.flat();
}

/**
 * Root-absolute URLs ignore <base href>: under GitHub Pages (base /carevoice-landing/) a
 * reference such as url("/media/font.woff2") 404s. URLs must be relative, or start with
 * the base href (as the router's links do).
 */
export function assertUrlsRespectBaseHref(html) {
  const base = html.match(/<base href="([^"]*)"/)?.[1] ?? '/';
  if (base === '/') {
    return;
  }
  const urls = [
    ...html.matchAll(/(?:url\(\s*["']?|\s(?:src|href|srcset)=["'])(\/(?!\/)[^"')\s]*)/g)
  ]
    .map((m) => m[1])
    .filter((url) => !url.startsWith(base));
  if (urls.length > 0) {
    throw new Error(`URL(s) that bypass <base href="${base}">: ${urls.join(', ')}`);
  }
}

export function addCsp(html) {
  if (html.includes(MARKER)) {
    throw new Error('page already has a CSP meta tag');
  }
  if (/\son[a-z]+="/i.test(html)) {
    throw new Error('inline event handler found; it would be blocked by the CSP');
  }

  const hashes = new Set();
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/\bsrc=/.test(attrs) || DATA_TYPES.test(attrs) || body.trim() === '') {
      continue;
    }
    hashes.add(`'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`);
  }

  const directives = Object.entries(POLICY).map(([name, values]) =>
    [name, ...values, ...(name === 'script-src' ? [...hashes] : [])].join(' ')
  );
  const meta = `<meta ${MARKER} content="${directives.join('; ')}">`;

  // Right after <meta charset> (which must stay within the first 1024 bytes) and before
  // any script or stylesheet, so the policy governs everything that follows.
  const charset = /<meta charset="utf-8"\s*\/?>/i;
  if (!charset.test(html)) {
    throw new Error('expected <meta charset="utf-8"> to anchor the CSP tag');
  }
  return html.replace(charset, (tag) => `${tag}\n    ${meta}`);
}

async function main() {
  const files = await htmlFiles(dist);
  if (files.length === 0) {
    throw new Error(`No HTML files in ${dist}; run the build first.`);
  }
  for (const file of files) {
    const html = await readFile(file, 'utf8');
    try {
      assertUrlsRespectBaseHref(html);
      await writeFile(file, addCsp(html));
    } catch (error) {
      throw new Error(`${file}: ${error.message}`);
    }
  }
  console.log(`CSP added to ${files.length} HTML files in ${dist}`);
}

// Run only when executed directly, so the checks can be imported on their own.
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await main();
}
