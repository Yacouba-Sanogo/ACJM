import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ApiService } from '../../core/api.service';
import { Page, ProjectCard, ProjectPhase } from '../../core/models';
import { SeoService } from '../../core/seo.service';
import { ProjectCardComponent } from '../../shared/cards';
import { Icon } from '../../shared/icon';
import { PageHero } from '../../shared/page-hero';
import { Pagination } from '../../shared/pagination';
import { EmptyState, SkeletonCards } from '../../shared/states';

@Component({
  selector: 'app-projects',
  imports: [PageHero, ProjectCardComponent, Pagination, EmptyState, SkeletonCards, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero title="Nos projets" eyebrow="Sur le terrain" [crumbs]="[{ label: 'Projets' }]"
      subtitle="Découvrez les initiatives menées par l'ACJM pour un Mali meilleur." />

    <section class="section">
      <div class="container">
        <div class="toolbar">
          <div class="search">
            <app-icon name="search" [size]="18" />
            <input class="input" type="search" placeholder="Rechercher un projet…" aria-label="Rechercher un projet"
                   [value]="q()" (input)="onSearch($any($event.target).value)" />
          </div>
          <div class="tabs" role="tablist" aria-label="Filtrer par état">
            @for (t of tabs; track t.label) {
              <button type="button" role="tab" class="tab" [class.is-active]="phase() === t.value" [attr.aria-selected]="phase() === t.value"
                      (click)="setPhase(t.value)">{{ t.label }}</button>
            }
          </div>
        </div>

        @if (page(); as p) {
          @if (p.content.length) {
            <p class="text-muted" aria-live="polite">{{ p.totalElements }} projet{{ p.totalElements > 1 ? 's' : '' }}</p>
            <div class="grid grid--3">
              @for (item of p.content; track item.id) {
                <app-project-card [project]="item" />
              }
            </div>
            <app-pagination [page]="p.page" [totalPages]="p.totalPages" (pageChange)="load($event)" />
          } @else {
            <app-empty-state icon="folder" title="Aucun projet trouvé" text="Modifiez vos critères de recherche ou revenez bientôt." />
          }
        } @else if (error()) {
          <app-empty-state icon="alert" title="Chargement impossible" text="Veuillez réessayer dans quelques instants.">
            <button type="button" class="btn btn--primary btn--sm mt-1" (click)="load(0)">Réessayer</button>
          </app-empty-state>
        } @else {
          <app-skeleton-cards [count]="6" />
        }
      </div>
    </section>
  `,
})
export class ProjectsPage {
  private readonly api = inject(ApiService);
  protected readonly page = signal<Page<ProjectCard> | null>(null);
  protected readonly error = signal(false);
  protected readonly q = signal('');
  protected readonly phase = signal<ProjectPhase | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  protected readonly tabs: { label: string; value: ProjectPhase | null }[] = [
    { label: 'Tous', value: null },
    { label: 'En cours', value: 'ONGOING' },
    { label: 'À venir', value: 'PLANNED' },
    { label: 'Terminés', value: 'COMPLETED' },
  ];

  constructor() {
    inject(SeoService).set('Nos projets', "Les projets de l'ACJM : sensibilisation, formation, autonomisation des jeunes femmes, éducation et environnement.");
    this.load(0);
  }

  load(page: number): void {
    this.error.set(false);
    this.api.get<Page<ProjectCard>>('/public/projects', { q: this.q(), phase: this.phase(), page, size: 9 }).subscribe({
      next: (p) => {
        this.page.set(p);
        if (page > 0) window.scrollTo({ top: 260, behavior: 'smooth' });
      },
      error: () => this.error.set(true),
    });
  }

  setPhase(p: ProjectPhase | null): void {
    this.phase.set(p);
    this.page.set(null);
    this.load(0);
  }

  onSearch(value: string): void {
    this.q.set(value);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.load(0), 350);
  }
}
