import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { absoluteUrl } from '../../core/config';
import { ArticleCard, ArticleDetail, Page } from '../../core/models';
import { SeoService } from '../../core/seo.service';
import { ArticleCardComponent } from '../../shared/cards';
import { Cover } from '../../shared/cover';
import { Icon } from '../../shared/icon';
import { MediaGallery } from '../../shared/media-gallery';
import { PageHero } from '../../shared/page-hero';
import { EmptyState, Loader } from '../../shared/states';

@Component({
  selector: 'app-article-detail',
  imports: [RouterLink, DatePipe, PageHero, Cover, Icon, MediaGallery, Loader, EmptyState, ArticleCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (article(); as a) {
      <app-page-hero [title]="a.title" eyebrow="Actualité" [crumbs]="[{ label: 'Actualités', link: '/actualites' }, { label: a.title }]">
        <div class="article-meta">
          @if (a.category) {
            <span class="chip">{{ a.category.name }}</span>
          }
          @if (a.publishedAt) {
            <span><app-icon name="calendar" [size]="16" /> {{ a.publishedAt | date: 'd MMMM y' }}</span>
          }
          @if (a.authorName) {
            <span><app-icon name="edit" [size]="16" /> {{ a.authorName }}</span>
          }
        </div>
      </app-page-hero>
      <section class="section">
        <div class="container container--narrow">
          <article>
            @if (a.coverMedia) {
              <div class="detail__cover"><app-cover [media]="a.coverMedia" [title]="a.title" /></div>
            }
            @if (a.summary) {
              <p class="lead article-lead">{{ a.summary }}</p>
            }
            <div class="prose" [innerHTML]="a.body"></div>
            @if (a.media.length) {
              <h2 class="detail__h2"><app-icon name="image" /> Photos</h2>
              <app-media-gallery [items]="a.media" />
            }
          </article>
          <div class="share">
            <span>Partager :</span>
            <a [href]="'https://www.facebook.com/sharer/sharer.php?u=' + shareUrl()" target="_blank" rel="noopener noreferrer" aria-label="Partager sur Facebook"><app-icon name="facebook" [size]="18" /></a>
            <a [href]="'https://www.linkedin.com/sharing/share-offsite/?url=' + shareUrl()" target="_blank" rel="noopener noreferrer" aria-label="Partager sur LinkedIn"><app-icon name="linkedin" [size]="18" /></a>
            <a [href]="'https://wa.me/?text=' + shareUrl()" target="_blank" rel="noopener noreferrer" aria-label="Partager sur WhatsApp"><app-icon name="whatsapp" [size]="18" /></a>
          </div>
          <a routerLink="/actualites" class="link-arrow"><app-icon name="arrow-left" [size]="16" /> Toutes les actualités</a>
        </div>
      </section>
      @if (related().length) {
        <section class="section section--white">
          <div class="container">
            <div class="section__head"><h2>À lire aussi</h2></div>
            <div class="grid grid--3">
              @for (r of related(); track r.id) {
                <app-article-card [article]="r" />
              }
            </div>
          </div>
        </section>
      }
    } @else if (notFound()) {
      <app-page-hero title="Article introuvable" [crumbs]="[{ label: 'Actualités', link: '/actualites' }]" />
      <section class="section"><div class="container">
        <app-empty-state icon="newspaper" title="Cet article n'existe pas ou n'est plus disponible.">
          <a routerLink="/actualites" class="btn btn--primary btn--sm mt-1">Retour aux actualités</a>
        </app-empty-state>
      </div></section>
    } @else {
      <app-loader />
    }
  `,
})
export class ArticleDetailPage {
  private readonly api = inject(ApiService);
  private readonly seo = inject(SeoService);
  readonly slug = input.required<string>();
  protected readonly article = signal<ArticleDetail | null>(null);
  protected readonly related = signal<ArticleCard[]>([]);
  protected readonly notFound = signal(false);
  protected readonly shareUrl = signal('');

  constructor() {
    effect(() => {
      const slug = this.slug();
      this.article.set(null);
      this.notFound.set(false);
      this.shareUrl.set(encodeURIComponent(window.location.href));
      this.api.get<ArticleDetail>(`/public/articles/${encodeURIComponent(slug)}`).subscribe({
        next: (a) => {
          this.article.set(a);
          this.seo.set(a.seoTitle || a.title, a.seoDescription || a.summary, absoluteUrl(a.coverMedia?.url));
          this.api.get<Page<ArticleCard>>('/public/articles', { size: 4 }).subscribe((p) =>
            this.related.set(p.content.filter((x) => x.id !== a.id).slice(0, 3)),
          );
        },
        error: () => {
          this.notFound.set(true);
          this.seo.set('Article introuvable');
        },
      });
    });
  }
}
