import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ConfirmService } from '../../core/confirm.service';
import { apiError } from '../../core/errors';
import { Media, Page } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { Icon } from '../../shared/icon';
import { Pagination } from '../../shared/pagination';
import { FileSizePipe, MediaUrlPipe } from '../../shared/pipes';
import { EmptyState, Loader } from '../../shared/states';
import { AdminHeader } from '../shared/admin-header';
import { UploadService } from '../shared/upload.service';

@Component({
  selector: 'app-media-library',
  imports: [FormsModule, DatePipe, AdminHeader, Icon, Pagination, Loader, EmptyState, MediaUrlPipe, FileSizePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header title="Médiathèque" subtitle="Photos, vidéos et documents. N'ajoutez que des médias dont l'ACJM détient les droits et les autorisations." />

    <div class="dash-grid dash-grid--even">
      <div class="panel stack">
        <h2 class="panel__title">Téléverser un fichier</h2>
        <div class="field">
          <label for="ml-file">Fichier (JPG, PNG, WebP, GIF, MP4, WebM, PDF)</label>
          <input id="ml-file" class="input" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,application/pdf" (change)="onFile($event)" />
          <span class="field__hint">Images : 8 Mo maximum · vidéos : 25 Mo maximum.</span>
        </div>
        <div class="field">
          <label for="ml-alt">Texte alternatif <span class="text-muted">(obligatoire pour une image)</span></label>
          <input id="ml-alt" class="input" [(ngModel)]="altText" placeholder="Ex. : Atelier de sensibilisation avec des jeunes femmes à Bamako" />
        </div>
        <div class="field">
          <label for="ml-cap">Légende</label>
          <input id="ml-cap" class="input" [(ngModel)]="caption" />
        </div>
        <label class="checkbox"><input type="checkbox" [(ngModel)]="inGallery" /> <span>Afficher dans la galerie publique</span></label>
        <div><button type="button" class="btn btn--primary" [disabled]="!file() || uploading()" (click)="upload()"><app-icon name="upload" [size]="17" /> {{ uploading() ? 'Envoi…' : 'Téléverser' }}</button></div>
      </div>
      <div class="panel stack">
        <h2 class="panel__title">Ajouter une vidéo en ligne</h2>
        <p class="text-muted mt-0">Lien YouTube, Vimeo ou Facebook (https). La vidéo reste hébergée sur la plateforme d'origine.</p>
        <div class="field">
          <label for="ml-url">Adresse de la vidéo</label>
          <input id="ml-url" class="input" type="url" [(ngModel)]="videoUrl" placeholder="https://www.youtube.com/watch?v=…" />
        </div>
        <div class="field">
          <label for="ml-vcap">Légende</label>
          <input id="ml-vcap" class="input" [(ngModel)]="videoCaption" />
        </div>
        <label class="checkbox"><input type="checkbox" [(ngModel)]="videoInGallery" /> <span>Afficher dans la galerie publique</span></label>
        <div><button type="button" class="btn btn--outline" [disabled]="!videoUrl" (click)="addVideo()"><app-icon name="video" [size]="17" /> Ajouter la vidéo</button></div>
      </div>
    </div>

    <div class="panel mt-2">
      <div class="filters">
        <div class="search">
          <app-icon name="search" [size]="18" />
          <input class="input" type="search" placeholder="Rechercher (nom, légende…)" [(ngModel)]="q" (ngModelChange)="load(0)" aria-label="Rechercher" />
        </div>
        <select class="select" [(ngModel)]="type" (ngModelChange)="load(0)" aria-label="Type">
          <option value="">Tous les types</option>
          <option value="IMAGE">Images</option>
          <option value="VIDEO">Vidéos</option>
          <option value="DOCUMENT">Documents</option>
        </select>
        <select class="select" [(ngModel)]="gallery" (ngModelChange)="load(0)" aria-label="Galerie">
          <option value="">Galerie : tous</option>
          <option value="true">Dans la galerie</option>
          <option value="false">Hors galerie</option>
        </select>
      </div>
      @if (page(); as p) {
        @if (p.content.length) {
          <div class="library-grid">
            @for (m of p.content; track m.id) {
              <figure class="library-item">
                <button type="button" class="library-item__media" (click)="select(m)" [attr.aria-label]="'Modifier ' + (m.originalName || m.caption || 'média')">
                  @if (m.mediaType === 'IMAGE') {
                    <img [src]="m.url | mediaUrl" [alt]="m.altText || ''" loading="lazy" />
                  } @else {
                    <span class="library-item__file"><app-icon [name]="m.mediaType === 'VIDEO' ? 'play' : 'file'" [size]="30" /></span>
                  }
                  @if (m.inGallery) { <span class="library-item__badge" title="Dans la galerie"><app-icon name="star" [size]="13" /></span> }
                </button>
                <figcaption>
                  <strong>{{ m.caption || m.originalName || (m.mediaType === 'VIDEO' ? 'Vidéo en ligne' : 'Sans titre') }}</strong>
                  <small>{{ m.createdAt | date: 'd MMM y' }}@if (m.sizeBytes) { · {{ m.sizeBytes | fileSize }} }</small>
                </figcaption>
              </figure>
            }
          </div>
          <div class="table-foot">
            <span class="text-muted">{{ p.totalElements }} média(s)</span>
            <app-pagination [page]="p.page" [totalPages]="p.totalPages" (pageChange)="load($event)" />
          </div>
        } @else {
          <app-empty-state icon="image" title="Aucun média" text="Téléversez vos premières photos autorisées." />
        }
      } @else { <app-loader /> }
    </div>

    @if (selected(); as m) {
      <div class="modal-backdrop" (click)="selected.set(null)"></div>
      <div class="modal modal--wide" role="dialog" aria-modal="true" aria-labelledby="media-edit-title">
        <h2 id="media-edit-title" class="modal__title">Détails du média</h2>
        <div class="media-detail">
          <div class="media-detail__preview">
            @if (m.mediaType === 'IMAGE') { <img [src]="m.url | mediaUrl" [alt]="m.altText || ''" /> }
            @else { <span class="library-item__file"><app-icon [name]="m.mediaType === 'VIDEO' ? 'play' : 'file'" [size]="40" /></span> }
          </div>
          <div class="stack">
            <dl class="meta-list">
              <div><dt>Type</dt><dd>{{ m.mediaType === 'IMAGE' ? 'Image' : m.mediaType === 'VIDEO' ? 'Vidéo' : 'Document' }}</dd></div>
              @if (m.originalName) { <div><dt>Fichier</dt><dd>{{ m.originalName }}</dd></div> }
              @if (m.sizeBytes) { <div><dt>Taille</dt><dd>{{ m.sizeBytes | fileSize }}</dd></div> }
              <div><dt>Adresse</dt><dd><a [href]="m.url | mediaUrl" target="_blank" rel="noopener">Ouvrir <app-icon name="external" [size]="13" /></a></dd></div>
            </dl>
            <div class="field">
              <label for="me-alt">Texte alternatif</label>
              <input id="me-alt" class="input" [(ngModel)]="editAlt" />
            </div>
            <div class="field">
              <label for="me-cap">Légende</label>
              <input id="me-cap" class="input" [(ngModel)]="editCaption" />
            </div>
            <label class="checkbox"><input type="checkbox" [(ngModel)]="editGallery" /> <span>Afficher dans la galerie publique</span></label>
          </div>
        </div>
        <div class="modal__actions">
          @if (auth.isAdmin()) {
            <button type="button" class="btn btn--danger mr-auto" (click)="remove(m)"><app-icon name="trash" [size]="16" /> Supprimer</button>
          }
          <button type="button" class="btn btn--ghost" (click)="selected.set(null)">Annuler</button>
          <button type="button" class="btn btn--primary" (click)="saveEdit(m)">Enregistrer</button>
        </div>
      </div>
    }
  `,
})
export class MediaLibraryPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly uploader = inject(UploadService);
  protected readonly auth = inject(AuthService);

  protected readonly page = signal<Page<Media> | null>(null);
  protected readonly file = signal<File | null>(null);
  protected readonly uploading = signal(false);
  protected readonly selected = signal<Media | null>(null);
  protected q = '';
  protected type = '';
  protected gallery = '';
  protected altText = '';
  protected caption = '';
  protected inGallery = false;
  protected videoUrl = '';
  protected videoCaption = '';
  protected videoInGallery = true;
  protected editAlt = '';
  protected editCaption = '';
  protected editGallery = false;

  ngOnInit(): void { this.load(0); }

  load(page: number): void {
    this.api.get<Page<Media>>('/admin/media', { q: this.q, type: this.type, gallery: this.gallery, page, size: 24 }).subscribe({
      next: (p) => this.page.set(p),
      error: (e) => this.toast.error(apiError(e).message),
    });
  }

  onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.file.set(input.files?.[0] ?? null);
  }

  upload(): void {
    const f = this.file();
    if (!f) return;
    if (f.type.startsWith('image/') && !this.altText.trim()) {
      this.toast.error("Le texte alternatif est obligatoire pour une image (accessibilité).");
      return;
    }
    this.uploading.set(true);
    this.uploader.upload(f, this.altText.trim(), this.caption.trim(), this.inGallery).subscribe({
      next: () => {
        this.uploading.set(false);
        this.file.set(null);
        this.altText = this.caption = '';
        const input = document.getElementById('ml-file') as HTMLInputElement | null;
        if (input) input.value = '';
        this.toast.success('Média téléversé.');
        this.load(0);
      },
      error: (e) => { this.uploading.set(false); this.toast.error(apiError(e).message); },
    });
  }

  addVideo(): void {
    this.api.post<Media>('/admin/media/external', { url: this.videoUrl.trim(), caption: this.videoCaption.trim(), inGallery: this.videoInGallery }).subscribe({
      next: () => { this.videoUrl = this.videoCaption = ''; this.toast.success('Vidéo ajoutée.'); this.load(0); },
      error: (e) => this.toast.error(apiError(e).message),
    });
  }

  select(m: Media): void {
    this.editAlt = m.altText ?? '';
    this.editCaption = m.caption ?? '';
    this.editGallery = m.inGallery;
    this.selected.set(m);
  }

  saveEdit(m: Media): void {
    this.api.patch<Media>(`/admin/media/${m.id}`, { altText: this.editAlt, caption: this.editCaption, inGallery: this.editGallery }).subscribe({
      next: () => { this.selected.set(null); this.toast.success('Média mis à jour.'); this.load(this.page()?.page ?? 0); },
      error: (e) => this.toast.error(apiError(e).message),
    });
  }

  async remove(m: Media): Promise<void> {
    if (!(await this.confirm.ask('Supprimer le média', 'Ce média sera définitivement supprimé et retiré des contenus qui l\'utilisent.', 'Supprimer'))) return;
    this.api.delete(`/admin/media/${m.id}`).subscribe({
      next: () => { this.selected.set(null); this.toast.success('Média supprimé.'); this.load(this.page()?.page ?? 0); },
      error: (e) => this.toast.error(apiError(e).message),
    });
  }
}
