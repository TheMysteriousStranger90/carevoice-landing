import { ApplicationConfig } from '@angular/core';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideRouter, TitleStrategy, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { routes } from './app.routes';
import { SeoTitleStrategy } from './seo';

/**
 * The app is zoneless (Angular's default since v21): no zone.js, change detection
 * is driven by signals and template events. Components are OnPush + signals, so
 * scroll listeners and timers no longer trigger application-wide checks.
 *
 * Pages are prerendered at build time (see app.routes.server.ts) and hydrated in the
 * browser; event replay keeps clicks made before hydration finishes.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(
      routes,
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' })
    ),
    provideHttpClient(withFetch()),
    provideClientHydration(withEventReplay()),
    { provide: TitleStrategy, useClass: SeoTitleStrategy }
  ]
};
