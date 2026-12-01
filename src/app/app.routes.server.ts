import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * Every real page is prerendered to static HTML at build time, so crawlers and
 * link previews get real content without running JavaScript. Unknown paths fall
 * back to the client-rendered shell (index.csr.html), which redirects home.
 */
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'privacy', renderMode: RenderMode.Prerender },
  { path: 'terms', renderMode: RenderMode.Prerender },
  { path: 'hipaa', renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Client }
];
