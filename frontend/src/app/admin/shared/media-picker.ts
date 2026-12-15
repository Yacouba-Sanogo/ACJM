import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { apiError } from '../../core/errors';
import { Media, MediaType, Page } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { Icon } from '../../shared/icon';
import { MediaUrlPipe } from '../../shared/pipes';
import { Pagination } from '../../shared/pagination';
import { UploadService } from './upload.service';

/** Sélecteur de médias : choisir dans la médiathèque ou téléverser un nouveau fichier. */
@Component({
  selector: 'app-media-picker',
  imports: [FormsModule, Icon, MediaUrlPipe, Pagination],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="modal-backdrop" (click)="closed.emit()"></div>
    <div class="modal modal--wide" role="dialog" aria-modal="true" aria-labelledby="picker-title">
      <div class="row row--between">
        <h2 id="picker-title" class="modal__title mb-0">{{ multiple() ? 'Ajouter des médias' : 'Choisir un média' }}</h2>
        <button type="button" class="btn btn--ghost btn--sm" (click)="closed.emit()" aria-label="Fermer"><app-icon name="x" [size]="16" /></button>
      </div>

      <div class="upload-box mt-1">
        <div class="form-grid form-grid--3">
          <div class="field">
            <label for="pk-file">Nouveau fichier</label>
            <input id="pk-file" class="input" type="file" [accept]="accept()" (change)="onFile($event)" />
          </div>
          <div class="field">
            <label for="pk-alt">Texte alternatif (obligatoire pour une image)</label>
            <input id="pk-alt" class="input" [(ngModel)]="altText" placeholder="Décrivez l'image" />
          </div>
          <div class="field">
            <label for="pk-cap">Légende</label>
            <input id="pk-cap" class="input" [(ngModel)]="caption" />
          </div>
        </div>
        <div class="row mt-1">
          <label class="checkbox"><input type="checkbox" [(ngModel)]="inGallery" /> <span>Afficher aussi dans la galerie publique</span></label>
          <button type="button" class="btn btn--primary btn--sm" [disabled]="!file() || uploading()" (click)="upload()">
            <app-icon name="upload" [size]="16" /> {{ uploading() ? 'Envoi…' : 'Téléverser' }}
          </button>
        </div>
      </div>

      <div class="row mt-1">
        <input class="input" style="max-width:320px" type="search" placeholder="Rechercher…" [(ngModel)]="q" (keyup.enter)="load(0)" />
        <button type="button" class="btn btn--ghost btn--sm" (click)="load(0)"><app-icon name="search" [size]="16" /> Rechercher</button>
      </div>

      @if (page(); as p) {
        @if (p.content.length) {
          <div class="picker-grid">
            @for (m of p.content; track m.id) {
              <button type="button" class="picker-item" [class.is-selected]="selected().includes(m.id)" (click)="toggle(m)"
                      [attr.aria-pressed]="selected().includes(m.id)" [title]="m.originalName || m.caption || ''">
                @if (m.mediaType === 'IMAGE') {
                  <img [src]="m.url | mediaUrl" [alt]="m.altText || ''" loading="lazy" />
                } @else {
                  <span class="picker-item__file"><app-icon [name]="m.mediaType === 'VIDEO' ? 'video' : 'file'" [size]="28" /></span>
                }
                @if (selected().includes(m.id)) {
                  <span class="picker-item__check"><app-icon name="check" [size]="16" /></span>
                }
              </button>
            }
          </div>
          <app-pagination [page]="p.page" [totalPages]="p.totalPages" (pageChange)="load($event)" />
        } @else {
          <p class="text-muted mt-1">Aucun média. Téléversez votre premier fichier ci-dessus.</p>
        }
      }

      <div class="modal__actions" style="justify-content:flex-end">
        <button type="button" class="btn btn--ghost" (click)="closed.emit()">Annuler</button>
        <button type="button" class="btn btn--primary" [disabled]="!selected().length" (click)="confirm()">
          {{ multiple() ? 'Ajouter (' + selected().length + ')' : 'Sélectionner' }}
        </button>
      </div>
    </div>
  `,
})
export class MediaPicker {
  private readonly api = inject(ApiService);
  private readonly uploader = inject(UploadService);
  private readonly toast = inject(ToastService);

  readonly multiple = input(false);
  readonly type = input<MediaType | null>('IMAGE');
  readonly picked = output<Media[]>();
  readonly closed = output<void>();

  protected readonly page = signal<Page<Media> | null>(null);
  protected readonly selected = signal<string[]>([]);
  protected readonly file = signal<File | null>(null);
  protected readonly uploading = signal(false);
  private readonly cache = new Map<string, Media>();
  protected q = '';
  protected altText = '';
  protected caption = '';
  protected inGallery = false;

  constructor() {
    queueMicrotask(() => this.load(0));
  }

  protected accept(): string {
    return this.type() === 'IMAGE' ? 'image/jpeg,image/png,image/webp,image/gif' : 'image/*,video/mp4,application/pdf';
  }

  load(page: number): void {
    this.api.get<Page<Media>>('/admin/media', { q: this.q, type: this.type(), page, size: 18 }).subscribe((p) => {
      p.content.forEach((m) => this.cache.set(m.id, m));
      this.page.set(p);
    });
  }

  onFile(e: Event): void {
    const f = (e.target as HTMLInputElement).files?.[0] ?? null;
    this.file.set(f);
    if (f && !this.altText) this.altText = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
  }

  upload(): void {
    const f = this.file();
    if (!f) return;
    this.uploading.set(true);
    this.uploader.upload(f, this.altText, this.caption, this.inGallery).subscribe({
      next: (m) => {
        this.uploading.set(false);
        this.cache.set(m.id, m);
        this.toast.success('Fichier téléversé.');
        this.file.set(null);
        this.altText = '';
        this.caption = '';
        this.selected.set(this.multiple() ? [...this.selected(), m.id] : [m.id]);
        this.load(0);
      },
      error: (err) => {
        this.uploading.set(false);
        const e = apiError(err);
        this.toast.error(e.details ? Object.values(e.details)[0]! : e.message);
      },
    });
  }

  toggle(m: Media): void {
    const s = this.selected();
    if (s.includes(m.id)) this.selected.set(s.filter((x) => x !== m.id));
    else this.selected.set(this.multiple() ? [...s, m.id] : [m.id]);
  }

  confirm(): void {
    this.picked.emit(this.selected().map((id) => this.cache.get(id)!).filter(Boolean));
  }
}
