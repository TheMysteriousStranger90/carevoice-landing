import { DOCUMENT, inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { SITE } from './content/site';

/** Per-page SEO data, set as `data: { seo }` on a route. */
export interface PageSeo {
  /** Path relative to `SITE.url`, with a trailing slash ('' for home). */
  readonly path: string;
  readonly description: string;
}

/**
 * Sets the document title from the route's `title`, plus the meta description,
 * Open Graph title/description/url and the canonical link from `data.seo`.
 * Runs during prerendering too, so every static page ships with its own tags.
 */
@Injectable()
export class SeoTitleStrategy extends TitleStrategy {
  private readonly titleService = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const title = this.buildTitle(snapshot) ?? SITE.title;
    this.titleService.setTitle(title);
    this.meta.updateTag({ property: 'og:title', content: title });

    const seo = deepest(snapshot.root).data['seo'] as PageSeo | undefined;
    if (!seo) {
      return;
    }
    const url = new URL(seo.path, SITE.url).href;
    this.meta.updateTag({ name: 'description', content: seo.description });
    this.meta.updateTag({ property: 'og:description', content: seo.description });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.canonicalLink().setAttribute('href', url);
  }

  private canonicalLink(): HTMLLinkElement {
    const head = this.document.head;
    let link = head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      head.appendChild(link);
    }
    return link;
  }
}

function deepest(route: ActivatedRouteSnapshot): ActivatedRouteSnapshot {
  return route.firstChild ? deepest(route.firstChild) : route;
}
