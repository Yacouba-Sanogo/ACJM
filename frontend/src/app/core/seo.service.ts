import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

const SITE = 'ACJM';
const DEFAULT_DESCRIPTION =
  "Association pour le Changement de Comportements de la Jeunesse Malienne : missions, projets, activités et actualités. Rejoignez-nous pour une jeunesse responsable.";

/** Titres, descriptions et métadonnées de partage (EF-20, ENF-08). */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly doc = inject(DOCUMENT);

  set(pageTitle: string | null, description?: string | null, image?: string | null): void {
    const fullTitle = pageTitle ? `${pageTitle} | ${SITE}` : `${SITE} — Association pour le Changement de Comportements de la Jeunesse Malienne`;
    const desc = (description || DEFAULT_DESCRIPTION).slice(0, 300);
    const url = this.doc.location?.href ?? '';
    const img = image || `${this.doc.location?.origin ?? ''}/assets/img/logo-acjm.png`;
    this.title.setTitle(fullTitle);
    this.meta.updateTag({ name: 'description', content: desc });
    this.meta.updateTag({ property: 'og:title', content: fullTitle });
    this.meta.updateTag({ property: 'og:description', content: desc });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:image', content: img });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.setCanonical(url.split('?')[0].split('#')[0]);
  }

  private setCanonical(url: string): void {
    let link = this.doc.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.doc.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.doc.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }
}
