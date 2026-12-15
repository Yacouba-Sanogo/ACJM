import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ConfirmService } from '../../core/confirm.service';
import { apiError } from '../../core/errors';
import { Category } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { applyServerErrors, fieldError } from '../../shared/form-utils';
import { Icon } from '../../shared/icon';
import { EmptyState, Loader } from '../../shared/states';
import { AdminHeader } from '../shared/admin-header';

@Component({
  selector: 'app-categories-admin',
  imports: [ReactiveFormsModule, AdminHeader, Icon, Loader, EmptyState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header title="Catégories" subtitle="Classement des actualités.">
      <button type="button" class="btn btn--primary" (click)="edit(null)"><app-icon name="plus" [size]="18" /> Nouvelle catégorie</button>
    </app-admin-header>
    @if (items(); as list) {
      @if (list.length) {
        <div class="panel">
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Nom</th><th class="hide-sm">Slug</th><th class="hide-sm">Description</th><th class="table__actions">Actions</th></tr></thead>
              <tbody>
                @for (c of list; track c.id) {
                  <tr>
                    <td><span class="table__title">{{ c.name }}</span></td>
                    <td class="hide-sm"><code>{{ c.slug }}</code></td>
                    <td class="hide-sm text-muted">{{ c.description || '—' }}</td>
                    <td class="table__actions">
                      <button type="button" class="icon-btn" title="Modifier" aria-label="Modifier" (click)="edit(c)"><app-icon name="edit" [size]="16" /></button>
                      @if (auth.isAdmin()) {
                        <button type="button" class="icon-btn icon-btn--danger" title="Supprimer" aria-label="Supprimer" (click)="remove(c)"><app-icon name="trash" [size]="16" /></button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      } @else {
        <app-empty-state icon="tag" title="Aucune catégorie" />
      }
    } @else { <app-loader /> }

    @if (open()) {
      <div class="modal-backdrop" (click)="open.set(false)"></div>
      <form class="modal" role="dialog" aria-modal="true" aria-labelledby="cat-title" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <h2 id="cat-title" class="modal__title">{{ editing() ? 'Modifier la catégorie' : 'Nouvelle catégorie' }}</h2>
        <div class="stack">
          <div class="field">
            <label for="c-name">Nom<span class="req">*</span></label>
            <input id="c-name" class="input" formControlName="name" />
            @if (err('name'); as e) { <span class="field__error">{{ e }}</span> }
          </div>
          <div class="field">
            <label for="c-slug">Slug</label>
            <input id="c-slug" class="input" formControlName="slug" placeholder="généré automatiquement" />
            @if (err('slug'); as e) { <span class="field__error">{{ e }}</span> }
          </div>
          <div class="field">
            <label for="c-desc">Description</label>
            <textarea id="c-desc" class="textarea" rows="3" formControlName="description"></textarea>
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
export class CategoriesAdminPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly auth = inject(AuthService);
  protected readonly items = signal<Category[] | null>(null);
  protected readonly open = signal(false);
  protected readonly editing = signal<Category | null>(null);
  protected readonly saving = signal(false);

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    slug: ['', [Validators.pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), Validators.maxLength(120)]],
    description: ['', [Validators.maxLength(500)]],
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.api.get<Category[]>('/admin/categories').subscribe({ next: (c) => this.items.set(c), error: (e) => this.toast.error(apiError(e).message) });
  }

  protected err(name: string): string | null { return fieldError(this.form.get(name)); }

  edit(c: Category | null): void {
    this.editing.set(c);
    this.form.reset({ name: c?.name ?? '', slug: c?.slug ?? '', description: c?.description ?? '' });
    this.open.set(true);
  }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const c = this.editing();
    const req = c ? this.api.put(`/admin/categories/${c.id}`, this.form.getRawValue()) : this.api.post('/admin/categories', this.form.getRawValue());
    req.subscribe({
      next: () => { this.saving.set(false); this.open.set(false); this.toast.success('Catégorie enregistrée.'); this.load(); },
      error: (e) => { this.saving.set(false); const err = apiError(e); applyServerErrors(this.form, err.details); if (!err.details) this.toast.error(err.message); },
    });
  }

  async remove(c: Category): Promise<void> {
    if (!(await this.confirm.ask('Supprimer la catégorie', `La catégorie « ${c.name} » sera supprimée. Les articles concernés n'auront plus de catégorie.`, 'Supprimer'))) return;
    this.api.delete(`/admin/categories/${c.id}`).subscribe({
      next: () => { this.toast.success('Catégorie supprimée.'); this.load(); },
      error: (e) => this.toast.error(apiError(e).message),
    });
  }
}
