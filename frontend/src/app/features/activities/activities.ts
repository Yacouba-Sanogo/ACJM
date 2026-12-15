import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ApiService } from '../../core/api.service';
import { ActivityCard, Page } from '../../core/models';
import { SeoService } from '../../core/seo.service';
import { ActivityItemComponent } from '../../shared/cards';
import { Icon } from '../../shared/icon';
import { PageHero } from '../../shared/page-hero';
import { Pagination } from '../../shared/pagination';
import { EmptyState, Loader } from '../../shared/states';

type When = 'upcoming' | 'past' | null;

@Component({
  selector: 'app-activities',
  imports: [PageHero, ActivityItemComponent, Pagination, EmptyState, Loader, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero title="Nos activités" eyebrow="Agenda" [crumbs]="[{ label: 'Activités' }]"
      subtitle="Événements, causeries, formations et actions de terrain organisés par l'ACJM." />

    <section class="section">
      <div class="container container--narrow">
        <div class="toolbar">
          <div class="search">
            <app-icon name="search" [size]="18" />
            <input class="input" type="search" placeholder="Rechercher une activité…" aria-label="Rechercher une activité"
                   (input)="onSearch($any($event.target).value)" />
          </div>
          <div class="tabs" role="tablist" aria-label="Période">
            @for (t of tabs; track t.label) {
              <button type="button" role="tab" class="tab" [class.is-active]="when() === t.value" [attr.aria-selected]="when() === t.value"
                      (click)="setWhen(t.value)">{{ t.label }}</button>
            }
          </div>
        </div>

        @if (page(); as p) {
          @if (p.content.length) {
            <div class="stack">
              @for (a of p.content; track a.id) {
                <app-activity-item [activity]="a" />
              }
            </div>
            <app-pagination [page]="p.page" [totalPages]="p.totalPages" (pageChange)="load($event)" />
          } @else {
            <app-empty-state icon="calendar" [title]="when() === 'upcoming' ? 'Aucune activité programmée pour le moment' : 'Aucune activité trouvée'"
              text="Suivez nos actualités pour être informé des prochains rendez-vous." />
          }
        } @else if (error()) {
          <app-empty-state icon="alert" title="Chargement impossible" text="Veuillez réessayer dans quelques instants." />
        } @else {
          <app-loader />
        }
      </div>
    </section>
  `,
})
export class ActivitiesPage {
  private readonly api = inject(ApiService);
  protected readonly page = signal<Page<ActivityCard> | null>(null);
  protected readonly error = signal(false);
  protected readonly when = signal<When>(null);
  private q = '';
  private timer?: ReturnType<typeof setTimeout>;

  protected readonly tabs: { label: string; value: When }[] = [
    { label: 'Toutes', value: null },
    { label: 'À venir', value: 'upcoming' },
    { label: 'Passées', value: 'past' },
  ];

  constructor() {
    inject(SeoService).set('Nos activités', "Agenda des activités de l'ACJM : événements, causeries éducatives, formations et actions communautaires.");
    this.load(0);
  }

  load(page: number): void {
    this.error.set(false);
    this.api.get<Page<ActivityCard>>('/public/activities', { q: this.q, when: this.when(), page, size: 10 }).subscribe({
      next: (p) => this.page.set(p),
      error: () => this.error.set(true),
    });
  }

  setWhen(w: When): void {
    this.when.set(w);
    this.page.set(null);
    this.load(0);
  }

  onSearch(v: string): void {
    this.q = v;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.load(0), 350);
  }
}
