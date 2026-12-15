import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ApiService } from '../../core/api.service';
import { MediaType, Page, PublicMedia } from '../../core/models';
import { SeoService } from '../../core/seo.service';
import { MediaGallery } from '../../shared/media-gallery';
import { PageHero } from '../../shared/page-hero';
import { Pagination } from '../../shared/pagination';
import { EmptyState, Loader } from '../../shared/states';

@Component({
  selector: 'app-gallery',
  imports: [PageHero, MediaGallery, Pagination, EmptyState, Loader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero title="Galerie" eyebrow="Photos & vidéos" [crumbs]="[{ label: 'Galerie' }]"
      subtitle="Revivez en images les moments forts de nos actions." />
    <section class="section">
      <div class="container">
        <div class="toolbar">
          <div class="tabs" role="tablist" aria-label="Type de média">
            @for (t of tabs; track t.label) {
              <button type="button" role="tab" class="tab" [class.is-active]="type() === t.value" [attr.aria-selected]="type() === t.value"
                      (click)="setType(t.value)">{{ t.label }}</button>
            }
          </div>
        </div>
        @if (page(); as p) {
          @if (p.content.length) {
            <app-media-gallery [items]="p.content" />
            <app-pagination [page]="p.page" [totalPages]="p.totalPages" (pageChange)="load($event)" />
          } @else {
            <app-empty-state icon="image" title="La galerie sera bientôt enrichie" text="Les photos et vidéos de nos activités seront publiées ici." />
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
export class GalleryPage {
  private readonly api = inject(ApiService);
  protected readonly page = signal<Page<PublicMedia> | null>(null);
  protected readonly type = signal<MediaType | null>(null);
  protected readonly error = signal(false);
  protected readonly tabs: { label: string; value: MediaType | null }[] = [
    { label: 'Tout', value: null },
    { label: 'Photos', value: 'IMAGE' },
    { label: 'Vidéos', value: 'VIDEO' },
  ];

  constructor() {
    inject(SeoService).set('Galerie', "Photos et vidéos des activités et projets de l'ACJM.");
    this.load(0);
  }

  load(page: number): void {
    this.error.set(false);
    this.api.get<Page<PublicMedia>>('/public/gallery', { type: this.type(), page, size: 24 }).subscribe({
      next: (p) => this.page.set(p),
      error: () => this.error.set(true),
    });
  }

  setType(t: MediaType | null): void {
    this.type.set(t);
    this.page.set(null);
    this.load(0);
  }
}
