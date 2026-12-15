import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ConfirmService } from '../../core/confirm.service';
import { apiError } from '../../core/errors';
import { Media, Partner } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { applyServerErrors, fieldError } from '../../shared/form-utils';
import { Icon } from '../../shared/icon';
import { MediaUrlPipe } from '../../shared/pipes';
import { EmptyState, Loader } from '../../shared/states';
import { AdminHeader } from '../shared/admin-header';
import { MediaField } from '../shared/media-field';

@Component({
  selector: 'app-partners-admin',
  imports: [ReactiveFormsModule, AdminHeader, Icon, Loader, EmptyState, MediaField, MediaUrlPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header title="Partenaires" subtitle="N'affichez que les partenaires ayant donné leur accord écrit.">
      <button type="button" class="btn btn--primary" (click)="edit(null)"><app-icon name="plus" [size]="18" /> Nouveau partenaire</button>
    </app-admin-header>
    @if (items(); as list) {
      @if (list.length) {
        <div class="panel">
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Partenaire</th><th class="hide-sm">Site web</th><th>État</th><th class="table__actions">Actions</th></tr></thead>
              <tbody>
                @for (p of list; track p.id) {
                  <tr>
                    <td>
                      <div class="row">
                        <span class="thumb">@if (p.logo) { <img [src]="p.logo.url | mediaUrl" [alt]="p.logo.altText || p.name" /> } @else { <app-icon name="handshake" [size]="18" /> }</span>
                        <div><span class="table__title">{{ p.name }}</span><small class="table__sub">Ordre {{ p.displayOrder }}</small></div>
                      </div>
                    </td>
                    <td class="hide-sm">@if (p.websiteUrl) { <a [href]="p.websiteUrl" target="_blank" rel="noopener">{{ p.websiteUrl }}</a> } @else { — }</td>
                    <td>@if (p.active) { <span class="badge badge--green">Visible</span> } @else { <span class="badge badge--gray">Masqué</span> }</td>
                    <td class="table__actions">
                      <button type="button" class="icon-btn" title="Modifier" aria-label="Modifier" (click)="edit(p)"><app-icon name="edit" [size]="16" /></button>
                      @if (auth.isAdmin()) {
                        <button type="button" class="icon-btn icon-btn--danger" title="Supprimer" aria-label="Supprimer" (click)="remove(p)"><app-icon name="trash" [size]="16" /></button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      } @else {
        <app-empty-state icon="handshake" title="Aucun partenaire" text="Ajoutez les partenaires validés par l'association." />
      }
    } @else { <app-loader /> }

    @if (open()) {
      <div class="modal-backdrop" (click)="open.set(false)"></div>
      <form class="modal modal--wide" role="dialog" aria-modal="true" aria-labelledby="partner-title" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <h2 id="partner-title" class="modal__title">{{ editing() ? 'Modifier le partenaire' : 'Nouveau partenaire' }}</h2>
        <div class="form-grid">
          <div class="field">
            <label for="p-name">Nom<span class="req">*</span></label>
            <input id="p-name" class="input" formControlName="name" />
            @if (err('name'); as e) { <span class="field__error">{{ e }}</span> }
          </div>
          <div class="field">
            <label for="p-url">Site web</label>
            <input id="p-url" class="input" type="url" formControlName="websiteUrl" placeholder="https://" />
            @if (err('websiteUrl'); as e) { <span class="field__error">{{ e }}</span> }
          </div>
          <div class="field field--full">
            <label for="p-desc">Description</label>
            <textarea id="p-desc" class="textarea" rows="3" formControlName="description"></textarea>
          </div>
          <div class="field">
            <span class="label">Logo</span>
            <app-media-field [(value)]="logo" placeholder="Choisir un logo" />
          </div>
          <div class="stack">
            <div class="field">
              <label for="p-order">Ordre d'affichage</label>
              <input id="p-order" class="input" type="number" min="0" formControlName="displayOrder" />
            </div>
            <label class="checkbox"><input type="checkbox" formControlName="active" /> <span>Afficher sur le site</span></label>
          </div>
        </div>
        <div class="modal__actions">
          <button type="button" class="btn btn--ghost" (click)="open.set(false)">Annuler</button>
          <button type="submit" class="btn btn--primary" [disabled]="saving()">Enregistrer</button>
        </div>
      </form>
    }
  `,
})
export class PartnersAdminPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly auth = inject(AuthService);
  protected readonly items = signal<Partner[] | null>(null);
  protected readonly open = signal(false);
  protected readonly editing = signal<Partner | null>(null);
  protected readonly saving = signal(false);
  protected readonly logo = signal<Media | null>(null);

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    description: ['', [Validators.maxLength(1000)]],
    websiteUrl: ['', [Validators.pattern(/^https?:\/\/.+/), Validators.maxLength(300)]],
    displayOrder: [0],
    active: [true],
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.api.get<Partner[]>('/admin/partners').subscribe({ next: (p) => this.items.set(p), error: (e) => this.toast.error(apiError(e).message) });
  }

  protected err(name: string): string | null { return fieldError(this.form.get(name)); }

  edit(p: Partner | null): void {
    this.editing.set(p);
    this.logo.set((p?.logo as Media | null | undefined) ?? null);
    this.form.reset({
      name: p?.name ?? '', description: p?.description ?? '', websiteUrl: p?.websiteUrl ?? '',
      displayOrder: p?.displayOrder ?? (this.items()?.length ?? 0) + 1, active: p?.active ?? true,
    });
    this.open.set(true);
  }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const p = this.editing();
    const body = { ...this.form.getRawValue(), logoMediaId: this.logo()?.id ?? null };
    const req = p ? this.api.put(`/admin/partners/${p.id}`, body) : this.api.post('/admin/partners', body);
    req.subscribe({
      next: () => { this.saving.set(false); this.open.set(false); this.toast.success('Partenaire enregistré.'); this.load(); },
      error: (e) => { this.saving.set(false); const err = apiError(e); applyServerErrors(this.form, err.details); if (!err.details) this.toast.error(err.message); },
    });
  }

  async remove(p: Partner): Promise<void> {
    if (!(await this.confirm.ask('Supprimer le partenaire', `Le partenaire « ${p.name} » sera définitivement supprimé.`, 'Supprimer'))) return;
    this.api.delete(`/admin/partners/${p.id}`).subscribe({
      next: () => { this.toast.success('Partenaire supprimé.'); this.load(); },
      error: (e) => this.toast.error(apiError(e).message),
    });
  }
}
