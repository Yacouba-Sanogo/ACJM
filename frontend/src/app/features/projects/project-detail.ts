import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { absoluteUrl } from '../../core/config';
import { ProjectDetail } from '../../core/models';
import { SeoService } from '../../core/seo.service';
import { ActivityItemComponent } from '../../shared/cards';
import { Cover } from '../../shared/cover';
import { Icon } from '../../shared/icon';
import { MediaGallery } from '../../shared/media-gallery';
import { PageHero } from '../../shared/page-hero';
import { StatusLabelPipe } from '../../shared/pipes';
import { EmptyState, Loader } from '../../shared/states';

@Component({
  selector: 'app-project-detail',
  imports: [RouterLink, DatePipe, PageHero, Cover, Icon, MediaGallery, ActivityItemComponent, Loader, EmptyState, StatusLabelPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (project(); as p) {
      <app-page-hero [title]="p.title" [subtitle]="p.summary" eyebrow="Projet" [crumbs]="[{ label: 'Projets', link: '/projets' }, { label: p.title }]" />
      <section class="section">
        <div class="container detail">
          <article class="detail__main">
            <div class="detail__cover"><app-cover [media]="p.coverMedia" [title]="p.title" icon="target" /></div>
            @if (p.description) {
              <div class="prose" [innerHTML]="p.description"></div>
            }
            @if (p.objectives) {
              <h2 class="detail__h2"><app-icon name="target" /> Objectifs</h2>
              <div class="prose" [innerHTML]="p.objectives"></div>
            }
            @if (p.results) {
              <h2 class="detail__h2"><app-icon name="check-circle" /> Résultats</h2>
              <div class="prose" [innerHTML]="p.results"></div>
            }
            @if (p.media.length) {
              <h2 class="detail__h2"><app-icon name="image" /> En images</h2>
              <app-media-gallery [items]="p.media" />
            }
            @if (p.activities.length) {
              <h2 class="detail__h2"><app-icon name="calendar" /> Activités liées</h2>
              <div class="stack">
                @for (a of p.activities; track a.id) {
                  <app-activity-item [activity]="a" />
                }
              </div>
            }
          </article>
          <aside class="detail__aside">
            <div class="info-card">
              <h2 class="info-card__title">Informations</h2>
              <dl class="info-list">
                <div><dt><app-icon name="flag" [size]="18" /> État</dt><dd>{{ p.phase | statusLabel }}</dd></div>
                @if (p.location) {
                  <div><dt><app-icon name="map-pin" [size]="18" /> Lieu</dt><dd>{{ p.location }}</dd></div>
                }
                @if (p.startDate) {
                  <div><dt><app-icon name="calendar" [size]="18" /> Début</dt><dd>{{ p.startDate | date: 'd MMMM y' }}</dd></div>
                }
                @if (p.endDate) {
                  <div><dt><app-icon name="calendar" [size]="18" /> Fin</dt><dd>{{ p.endDate | date: 'd MMMM y' }}</dd></div>
                }
              </dl>
            </div>
            <div class="info-card info-card--green">
              <h2 class="info-card__title">Soutenir ce projet</h2>
              <p>Vous souhaitez contribuer ou devenir partenaire de ce projet ?</p>
              <a routerLink="/contact" class="btn btn--accent btn--block">Nous contacter</a>
            </div>
            <a routerLink="/projets" class="link-arrow"><app-icon name="arrow-left" [size]="16" /> Tous les projets</a>
          </aside>
        </div>
      </section>
    } @else if (notFound()) {
      <app-page-hero title="Projet introuvable" [crumbs]="[{ label: 'Projets', link: '/projets' }]" />
      <section class="section"><div class="container">
        <app-empty-state icon="folder" title="Ce projet n'existe pas ou n'est plus disponible.">
          <a routerLink="/projets" class="btn btn--primary btn--sm mt-1">Retour aux projets</a>
        </app-empty-state>
      </div></section>
    } @else {
      <app-loader />
    }
  `,
})
export class ProjectDetailPage {
  private readonly api = inject(ApiService);
  private readonly seo = inject(SeoService);
  readonly slug = input.required<string>();
  protected readonly project = signal<ProjectDetail | null>(null);
  protected readonly notFound = signal(false);

  constructor() {
    effect(() => {
      const slug = this.slug();
      this.project.set(null);
      this.notFound.set(false);
      this.api.get<ProjectDetail>(`/public/projects/${encodeURIComponent(slug)}`).subscribe({
        next: (p) => {
          this.project.set(p);
          this.seo.set(p.seoTitle || p.title, p.seoDescription || p.summary, absoluteUrl(p.coverMedia?.url));
        },
        error: () => {
          this.notFound.set(true);
          this.seo.set('Projet introuvable');
        },
      });
    });
  }
}
