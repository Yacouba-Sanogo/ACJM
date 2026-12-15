import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ConfirmService } from '../../core/confirm.service';
import { apiError } from '../../core/errors';
import { Mission } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { applyServerErrors, fieldError } from '../../shared/form-utils';
import { Icon } from '../../shared/icon';
import { EmptyState, Loader } from '../../shared/states';
import { AdminHeader } from '../shared/admin-header';

const ICONS = ['heart', 'rocket', 'users', 'leaf', 'target', 'book', 'graduation', 'handshake', 'shield', 'star', 'globe', 'sun', 'flag', 'sparkles'];

@Component({
  selector: 'app-missions-admin',
  imports: [ReactiveFormsModule, AdminHeader, Icon, Loader, EmptyState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header title="Missions" subtitle="Les axes d'intervention présentés sur l'accueil et la page Missions.">
      <button type="button" class="btn btn--primary" (click)="edit(null)"><app-icon name="plus" [size]="18" /> Nouvelle mission</button>
    </app-admin-header>
    @if (items(); as list) {
      @if (list.length) {
        <div class="panel">
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Ordre</th><th>Mission</th><th>État</th><th class="table__actions">Actions</th></tr></thead>
              <tbody>
                @for (m of list; track m.id) {
                  <tr>
                    <td>{{ m.displayOrder }}</td>
                    <td>
                      <div class="row"><span class="mini-icon"><app-icon [name]="m.icon || 'heart'" [size]="18" /></span>
                        <div><span class="table__title">{{ m.title }}</span><small class="table__sub">{{ m.summary }}</small></div></div>
                    </td>
                    <td>@if (m.active) { <span class="badge badge--green">Visible</span> } @else { <span class="badge badge--gray">Masquée</span> }</td>
                    <td class="table__actions">
                      <button type="button" class="icon-btn" title="Modifier" aria-label="Modifier" (click)="edit(m)"><app-icon name="edit" [size]="16" /></button>
                      @if (auth.isAdmin()) {
                        <button type="button" class="icon-btn icon-btn--danger" title="Supprimer" aria-label="Supprimer" (click)="remove(m)"><app-icon name="trash" [size]="16" /></button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      } @else {
        <app-empty-state icon="target" title="Aucune mission" text="Ajoutez les axes d'intervention de l'association." />
      }
    } @else { <app-loader /> }

    @if (open()) {
      <div class="modal-backdrop" (click)="open.set(false)"></div>
      <form class="modal modal--wide" role="dialog" aria-modal="true" aria-labelledby="mission-title" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <h2 id="mission-title" class="modal__title">{{ editing() ? 'Modifier la mission' : 'Nouvelle mission' }}</h2>
        <div class="form-grid">
          <div class="field field--full">
            <label for="m-title">Titre<span class="req">*</span></label>
            <input id="m-title" class="input" formControlName="title" />
            @if (err('title'); as e) { <span class="field__error">{{ e }}</span> }
          </div>
          <div class="field field--full">
            <label for="m-summary">Résumé</label>
            <textarea id="m-summary" class="textarea" rows="2" formControlName="summary"></textarea>
            @if (err('summary'); as e) { <span class="field__error">{{ e }}</span> }
          </div>
          <div class="field field--full">
            <label for="m-desc">Description détaillée</label>
            <textarea id="m-desc" class="textarea" rows="5" formControlName="description"></textarea>
          </div>
          <div class="field field--full">
            <span class="label">Pictogramme</span>
            <div class="icon-choices" role="radiogroup" aria-label="Pictogramme">
              @for (i of icons; track i) {
                <button type="button" class="icon-choice" role="radio" [attr.aria-checked]="form.controls.icon.value === i" [class.is-selected]="form.controls.icon.value === i" (click)="form.controls.icon.setValue(i)" [attr.aria-label]="i">
                  <app-icon [name]="i" [size]="20" />
                </button>
              }
            </div>
          </div>
          <div class="field">
            <label for="m-order">Ordre d'affichage</label>
            <input id="m-order" class="input" type="number" min="0" formControlName="displayOrder" />
          </div>
          <div class="field">
            <span class="label">Visibilité</span>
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
export class MissionsAdminPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly auth = inject(AuthService);
  protected readonly icons = ICONS;
  protected readonly items = signal<Mission[] | null>(null);
  protected readonly open = signal(false);
  protected readonly editing = signal<Mission | null>(null);
  protected readonly saving = signal(false);

  protected readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(150)]],
    summary: ['', [Validators.maxLength(300)]],
    description: [''],
    icon: ['heart'],
    displayOrder: [0],
    active: [true],
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.api.get<Mission[]>('/admin/missions').subscribe({ next: (m) => this.items.set(m), error: (e) => this.toast.error(apiError(e).message) });
  }

  protected err(name: string): string | null { return fieldError(this.form.get(name)); }

  edit(m: Mission | null): void {
    this.editing.set(m);
    this.form.reset({
      title: m?.title ?? '', summary: m?.summary ?? '', description: m?.description ?? '', icon: m?.icon ?? 'heart',
      displayOrder: m?.displayOrder ?? (this.items()?.length ?? 0) + 1, active: m?.active ?? true,
    });
    this.open.set(true);
  }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const m = this.editing();
    const req = m ? this.api.put<Mission>(`/admin/missions/${m.id}`, this.form.getRawValue()) : this.api.post<Mission>('/admin/missions', this.form.getRawValue());
    req.subscribe({
      next: () => { this.saving.set(false); this.open.set(false); this.toast.success('Mission enregistrée.'); this.load(); },
      error: (e) => { this.saving.set(false); const err = apiError(e); applyServerErrors(this.form, err.details); if (!err.details) this.toast.error(err.message); },
    });
  }

  async remove(m: Mission): Promise<void> {
    if (!(await this.confirm.ask('Supprimer la mission', `La mission « ${m.title} » sera définitivement supprimée.`, 'Supprimer'))) return;
    this.api.delete(`/admin/missions/${m.id}`).subscribe({
      next: () => { this.toast.success('Mission supprimée.'); this.load(); },
      error: (e) => this.toast.error(apiError(e).message),
    });
  }
}
