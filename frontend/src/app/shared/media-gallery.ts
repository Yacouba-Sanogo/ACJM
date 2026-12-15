import { ChangeDetectionStrategy, Component, HostListener, computed, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { PublicMedia } from '../core/models';
import { Icon } from './icon';
import { MediaUrlPipe, embedUrl } from './pipes';

/** Grille de médias + visionneuse plein écran accessible au clavier. */
@Component({
  selector: 'app-media-gallery',
  imports: [Icon, MediaUrlPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="gallery-grid">
      @for (m of items(); track m.id; let i = $index) {
        <button type="button" class="gallery-item" (click)="open(i)" [attr.aria-label]="'Agrandir : ' + (m.caption || m.altText || 'média ' + (i + 1))">
          @if (m.mediaType === 'IMAGE') {
            <img [src]="m.url | mediaUrl" [alt]="m.altText || ''" loading="lazy" decoding="async" />
          } @else {
            <div class="cover-placeholder cover-placeholder--deep"></div>
            <span class="gallery-item__play"><span><app-icon name="play" [size]="26" /></span></span>
          }
          @if (m.caption) {
            <span class="gallery-item__caption">{{ m.caption }}</span>
          }
        </button>
      }
    </div>

    @if (current(); as m) {
      <div class="lightbox" role="dialog" aria-modal="true" [attr.aria-label]="m.caption || 'Visionneuse'">
        <button type="button" class="lightbox__btn lightbox__close" (click)="close()" aria-label="Fermer"><app-icon name="x" /></button>
        @if (items().length > 1) {
          <button type="button" class="lightbox__btn lightbox__prev" (click)="step(-1)" aria-label="Précédent"><app-icon name="chevron-left" /></button>
          <button type="button" class="lightbox__btn lightbox__next" (click)="step(1)" aria-label="Suivant"><app-icon name="chevron-right" /></button>
        }
        <div>
          @if (m.mediaType === 'IMAGE') {
            <img [src]="m.url | mediaUrl" [alt]="m.altText || ''" />
          } @else if (embed()) {
            <iframe [src]="embed()" title="Vidéo" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe>
          } @else {
            <video [src]="m.url | mediaUrl" controls preload="metadata"></video>
          }
        </div>
        <p class="lightbox__caption">{{ m.caption }} @if (items().length > 1) { <span class="text-muted"> — {{ index()! + 1 }}/{{ items().length }}</span> }</p>
      </div>
    }
  `,
})
export class MediaGallery {
  private readonly sanitizer = inject(DomSanitizer);
  readonly items = input.required<PublicMedia[]>();
  protected readonly index = signal<number | null>(null);
  protected readonly current = computed(() => {
    const i = this.index();
    return i === null ? null : this.items()[i] ?? null;
  });

  protected readonly embed = computed<SafeResourceUrl | null>(() => {
    const m = this.current();
    if (!m || m.mediaType !== 'VIDEO' || m.url.startsWith('/')) return null;
    const url = embedUrl(m.url);
    // URL construite uniquement pour des hôtes YouTube / Vimeo connus (voir embedUrl)
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  });

  open(i: number): void {
    this.index.set(i);
    document.body.style.overflow = 'hidden';
  }

  close(): void {
    this.index.set(null);
    document.body.style.overflow = '';
  }

  step(delta: number): void {
    const n = this.items().length;
    this.index.update((i) => (i === null ? null : (i + delta + n) % n));
  }

  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if (this.index() === null) return;
    if (e.key === 'Escape') this.close();
    if (e.key === 'ArrowRight') this.step(1);
    if (e.key === 'ArrowLeft') this.step(-1);
  }
}
