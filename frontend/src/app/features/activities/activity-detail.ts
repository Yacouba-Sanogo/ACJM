import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { absoluteUrl } from '../../core/config';
import { ActivityDetail } from '../../core/models';
import { SeoService } from '../../core/seo.service';
import { Cover } from '../../shared/cover';
import { Icon } from '../../shared/icon';
import { MediaGallery } from '../../shared/media-gallery';
import { PageHero } from '../../shared/page-hero';
import { EmptyState, Loader } from '../../shared/states';

@Component({
  selector: 'app-activity-detail',
  imports: [RouterLink, DatePipe, PageHero, Cover, Icon, MediaGallery, Loader, EmptyState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (activity(); as a) {
      <app-page-hero [title]="a.title" [subtitle]="a.summary" eyebrow="Activité" [crumbs]="[{ label: 'Activités', link: '/activites' }, { label: a.title }]" />
      <section class="section">
        <div class="container detail">
          <article class="detail__main">
            <div class="detail__cover"><app-cover [media]="a.coverMedia" [title]="a.title" icon="calendar" /></div>
            @if (a.description) {
              <div class="prose" [innerHTML]="a.description"></div>
            }
            @if (a.media.length) {
              <h2 class="detail__h2"><app-icon name="image" /> Galerie de l'activité</h2>
              <app-media-gallery [items]="a.media" />
            }
          </article>
          <aside class="detail__aside">
            <div class="info-card">
              <h2 class="info-card__title">En pratique</h2>
              <dl class="info-list">
                @if (a.eventDate) {
                  <div><dt><app-icon name="calendar" [size]="18" /> Date</dt><dd>{{ a.eventDate | date: 'EEEE d MMMM y' }}</dd></div>
                }
                @if (a.eventTime) {
                  <div><dt><app-icon name="clock" [size]="18" /> Heure</dt><dd>{{ a.eventTime }}</dd></div>
                }
                @if (a.location) {
                  <div><dt><app-icon name="map-pin" [size]="18" /> Lieu</dt><dd>{{ a.location }}</dd></div>
                }
                @if (a.project) {
                  <div><dt><app-icon name="folder" [size]="18" /> Projet</dt><dd><a [routerLink]="['/projets', a.project.slug]">{{ a.project.title }}</a></dd></div>
                }
              </dl>
            </div>
            <div class="info-card info-card--green">
              <h2 class="info-card__title">Participer</h2>
              <p>Pour toute information sur cette activité, contactez l'équipe de l'ACJM.</p>
              <a routerLink="/contact" class="btn btn--accent btn--block">Nous contacter</a>
            </div>
            <a routerLink="/activites" class="link-arrow"><app-icon name="arrow-left" [size]="16" /> Toutes les activités</a>
          </aside>
        </div>
      </section>
    } @else if (notFound()) {
      <app-page-hero title="Activité introuvable" [crumbs]="[{ label: 'Activités', link: '/activites' }]" />
      <section class="section"><div class="container">
        <app-empty-state icon="calendar" title="Cette activité n'existe pas ou n'est plus disponible.">
          <a routerLink="/activites" class="btn btn--primary btn--sm mt-1">Retour à l'agenda</a>
        </app-empty-state>
      </div></section>
    } @else {
      <app-loader />
    }
  `,
})
export class ActivityDetailPage {
  private readonly api = inject(ApiService);
  private readonly seo = inject(SeoService);
  readonly slug = input.required<string>();
  protected readonly activity = signal<ActivityDetail | null>(null);
  protected readonly notFound = signal(false);

  constructor() {
    effect(() => {
      const slug = this.slug();
      this.activity.set(null);
      this.notFound.set(false);
      this.api.get<ActivityDetail>(`/public/activities/${encodeURIComponent(slug)}`).subscribe({
        next: (a) => {
          this.activity.set(a);
          this.seo.set(a.title, a.summary, absoluteUrl(a.coverMedia?.url));
        },
        error: () => {
          this.notFound.set(true);
          this.seo.set('Activité introuvable');
        },
      });
    });
  }
}
