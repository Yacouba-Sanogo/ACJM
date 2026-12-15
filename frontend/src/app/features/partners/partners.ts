import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { Partner } from '../../core/models';
import { SeoService } from '../../core/seo.service';
import { Icon } from '../../shared/icon';
import { PageHero } from '../../shared/page-hero';
import { MediaUrlPipe } from '../../shared/pipes';
import { EmptyState, Loader } from '../../shared/states';

@Component({
  selector: 'app-partners',
  imports: [RouterLink, PageHero, Icon, MediaUrlPipe, EmptyState, Loader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero title="Nos partenaires" eyebrow="Ensemble, plus loin" [crumbs]="[{ label: 'Partenaires' }]"
      subtitle="Institutions, organisations et acteurs qui soutiennent l'action de l'ACJM." />
    <section class="section">
      <div class="container">
        @if (partners(); as list) {
          @if (list.length) {
            <div class="grid grid--3">
              @for (p of list; track p.id) {
                <article class="partner-card">
                  <div class="partner-card__logo">
                    @if (p.logo) {
                      <img [src]="p.logo.url | mediaUrl" [alt]="p.logo.altText || 'Logo ' + p.name" loading="lazy" />
                    } @else {
                      <span class="partner-card__initials">{{ initials(p.name) }}</span>
                    }
                  </div>
                  <h2 class="partner-card__name">{{ p.name }}</h2>
                  @if (p.description) {
                    <p class="partner-card__text">{{ p.description }}</p>
                  }
                  @if (p.websiteUrl) {
                    <a [href]="p.websiteUrl" target="_blank" rel="noopener noreferrer" class="link-arrow">Site web <app-icon name="external" [size]="15" /></a>
                  }
                </article>
              }
            </div>
          } @else {
            <app-empty-state icon="handshake" title="Nos partenaires seront bientôt présentés" />
          }
        } @else {
          <app-loader />
        }
      </div>
    </section>
    <section class="cta-band">
      <div class="container cta-band__inner">
        <div>
          <h2>Devenez partenaire de l'ACJM</h2>
          <p>Associez-vous à nos actions en faveur de la jeunesse malienne.</p>
        </div>
        <div class="cta-band__actions">
          <a routerLink="/contact" class="btn btn--accent btn--lg">Proposer un partenariat</a>
        </div>
      </div>
    </section>
  `,
})
export class PartnersPage {
  protected readonly partners = signal<Partner[] | null>(null);

  constructor() {
    inject(SeoService).set('Nos partenaires', "Les partenaires qui accompagnent l'ACJM dans ses actions en faveur de la jeunesse.");
    inject(ApiService).get<Partner[]>('/public/partners').subscribe({
      next: (p) => this.partners.set(p),
      error: () => this.partners.set([]),
    });
  }

  protected initials(name: string): string {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
  }
}
