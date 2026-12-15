import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ApiService } from '../../core/api.service';
import { ArticleCard, Category, Page } from '../../core/models';
import { SeoService } from '../../core/seo.service';
import { ArticleCardComponent } from '../../shared/cards';
import { Icon } from '../../shared/icon';
import { PageHero } from '../../shared/page-hero';
import { Pagination } from '../../shared/pagination';
import { EmptyState, SkeletonCards } from '../../shared/states';

@Component({
  selector: 'app-news',
  imports: [PageHero, ArticleCardComponent, Pagination, EmptyState, SkeletonCards, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero title="Actualités" eyebrow="Le fil de l'ACJM" [crumbs]="[{ label: 'Actualités' }]"
      subtitle="Les dernières nouvelles, annonces et retours sur nos actions." />

    <section class="section">
      <div class="container">
        <div class="toolbar">
          <div class="search">
            <app-icon name="search" [size]="18" />
            <input class="input" type="search" placeholder="Rechercher un article…" aria-label="Rechercher un article"
                   (input)="onSearch($any($event.target).value)" />
          </div>
          @if (categories().length) {
            <div class="tabs" role="tablist" aria-label="Catégories">
              <button type="button" role="tab" class="tab" [class.is-active]="!category()" [attr.aria-selected]="!category()" (click)="setCategory(null)">Toutes</button>
              @for (c of categories(); track c.id) {
                <button type="button" role="tab" class="tab" [class.is-active]="category() === c.slug" [attr.aria-selected]="category() === c.slug"
                        (click)="setCategory(c.slug)">{{ c.name }}</button>
              }
            </div>
          }
        </div>

        @if (page(); as p) {
          @if (p.content.length) {
            <div class="grid grid--3">
              @for (a of p.content; track a.id) {
                <app-article-card [article]="a" />
              }
            </div>
            <app-pagination [page]="p.page" [totalPages]="p.totalPages" (pageChange)="load($event)" />
          } @else {
            <app-empty-state icon="newspaper" title="Aucun article trouvé" text="Revenez bientôt pour suivre nos actualités." />
          }
        } @else if (error()) {
          <app-empty-state icon="alert" title="Chargement impossible" text="Veuillez réessayer dans quelques instants." />
        } @else {
          <app-skeleton-cards [count]="6" />
        }
      </div>
    </section>
  `,
})
export class NewsPage {
  private readonly api = inject(ApiService);
  protected readonly page = signal<Page<ArticleCard> | null>(null);
  protected readonly categories = signal<Category[]>([]);
  protected readonly category = signal<string | null>(null);
  protected readonly error = signal(false);
  private q = '';
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(SeoService).set('Actualités', "Toutes les actualités de l'ACJM : annonces, événements et retours sur nos actions au Mali.");
    this.api.get<Category[]>('/public/categories').subscribe((c) => this.categories.set(c));
    this.load(0);
  }

  load(page: number): void {
    this.error.set(false);
    this.api.get<Page<ArticleCard>>('/public/articles', { q: this.q, category: this.category(), page, size: 9 }).subscribe({
      next: (p) => this.page.set(p),
      error: () => this.error.set(true),
    });
  }

  setCategory(slug: string | null): void {
    this.category.set(slug);
    this.page.set(null);
    this.load(0);
  }

  onSearch(v: string): void {
    this.q = v;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.load(0), 350);
  }
}
