# CareVoice Landing

Landing page for CareVoice — AI-assisted SOAP notes for therapists. Pre-launch (waitlist).

## Tech stack

- Angular 22 (standalone components, signals, **zoneless**, `@angular/build` application builder)
- Static prerendering (SSG, `outputMode: "static"`) with hydration: every page ships as real HTML
  with its own title, description and canonical link (`src/app/seo.ts`)
- Self-hosted Inter variable font (`@fontsource-variable/inter`), no third-party requests on load
- Hash-based Content-Security-Policy added to every page after the build (`scripts/csp.mjs`)
- TypeScript 6, SCSS
- Jest (unit) · Playwright + axe (e2e / accessibility) · Lighthouse CI
- ESLint (with template accessibility rules) · Prettier
- Hosting: GitHub Pages and Azure Static Web Apps (see [DEPLOY.md](DEPLOY.md))

Requires Node `^22.22.3` (see `.nvmrc` / `engines`).

## Local development

```bash
npm install
npm run dev        # http://localhost:4200
```

## Scripts

| Command                           | What it does                                                          |
| --------------------------------- | --------------------------------------------------------------------- |
| `npm run build:prod`              | Prerendered production build (base href `/`) + CSP → `dist/…/browser` |
| `npm run build:pages`             | Same, for GitHub Pages (base href `/carevoice-landing/`)              |
| `npm test` / `npm run test:ci`    | Jest unit tests                                                       |
| `npm run test:e2e`                | Playwright smoke + axe tests (builds and serves the site on `:4300`)  |
| `npm run lint`                    | ESLint (TypeScript + inline templates, incl. accessibility rules)     |
| `npm run format` / `format:check` | Prettier                                                              |
| `npm run typecheck:e2e`           | Type-check Playwright tests and config                                |
| `npm run images`                  | Regenerate WebP screenshots and `og-image.png` from `assets-src/`     |
| `npm run audit:prod`              | `npm audit` for production dependencies (fails on high severity)      |
| `npm run verify`                  | Everything CI checks, in one go                                       |

First e2e run on a new machine: `npx playwright install chromium`.

## Project structure

```text
src/app/
  content/        Single source of truth for copy: plans, features, security, pipeline, nav/footer, launch date
  components/     Page sections (hero, pricing, …) plus shared icon/ and logo/ components
  directives/     reveal (scroll fade-in, progressive enhancement)
  pages/          home and the legal pages (lazy-loaded)
e2e/              Playwright tests (smoke + accessibility)
assets-src/       Original screenshot PNGs (not deployed)
public/           Static files copied as-is (screenshots/*.webp, staticwebapp.config.json, …)
scripts/          Build helpers (screenshot optimizer)
```

### Editing content

- **Prices and plan features:** `src/app/content/plans.ts`. The JSON-LD offers in
  `src/index.html` must match — a unit test fails if they drift.
- **Launch date:** `LAUNCH` in `src/app/content/site.ts` (a UTC instant). The countdown is shown
  as a _target_; after it passes the timer is replaced by a message.
- **Site URL, page titles and descriptions:** `SITE` in `site.ts` and the `title` / `data.seo` of
  each route in `app.routes.ts`. `src/index.html`, `public/sitemap.xml` and `public/robots.txt`
  repeat the URL; `seo.spec.ts` fails if they drift. A new page also needs an entry in
  `app.routes.server.ts` (prerender) and `sitemap.xml`.
- **Waitlist endpoint:** `waitlistEndpoint` in `src/environments/`. It is empty in development, so
  local sign-ups are simulated and never reach the real Formspree list.
- **Third-party origins:** if the page starts calling a new external service, add it to the policy
  in `scripts/csp.mjs` (and to the privacy policy), or the browser will block it.
- **Compliance wording:** `COMPLIANCE_COPY` in `site.ts`. A guard test (`content.spec.ts`) blocks
  phrases that were deliberately removed (e.g. "HIPAA compliant", "E2E encrypted",
  unmeasured speed claims). Change the wording on purpose, not by accident.

## Video Overview

<details>
<summary>YouTube Walkthrough</summary>

[![YouTube](https://img.youtube.com/vi/55LaswfdIHc/maxresdefault.jpg)](https://youtu.be/55LaswfdIHc)

</details>

## Author

Bohdan Harabadzhyu (Bogdan Garabagiu) and CareVoice

## License

MIT — see [LICENSE](./LICENSE).
