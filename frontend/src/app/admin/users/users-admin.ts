import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ConfirmService } from '../../core/confirm.service';
import { apiError } from '../../core/errors';
import { Page, RoleName, User } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { applyServerErrors, fieldError } from '../../shared/form-utils';
import { Icon } from '../../shared/icon';
import { Pagination } from '../../shared/pagination';
import { EmptyState, Loader } from '../../shared/states';
import { AdminHeader } from '../shared/admin-header';

@Component({
  selector: 'app-users-admin',
  imports: [ReactiveFormsModule, FormsModule, DatePipe, AdminHeader, Icon, Pagination, Loader, EmptyState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header title="Utilisateurs" subtitle="Comptes ayant accès au back-office.">
      <button type="button" class="btn btn--primary" (click)="edit(null)"><app-icon name="user-plus" [size]="18" /> Nouvel utilisateur</button>
    </app-admin-header>
    <div class="alert alert--info mb-2"><app-icon name="shield" />
      <p><strong>Administrateur</strong> : accès complet (utilisateurs, adhésions, paramètres, suppression).
        <strong>Éditeur</strong> : gestion des contenus, médias et messages.</p>
    </div>
    <div class="panel">
      <div class="filters">
        <div class="search">
          <app-icon name="search" [size]="18" />
          <input class="input" type="search" placeholder="Nom ou e-mail…" [(ngModel)]="q" (ngModelChange)="load(0)" aria-label="Rechercher" />
        </div>
      </div>
      @if (page(); as p) {
        @if (p.content.length) {
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Utilisateur</th><th>Rôle</th><th>État</th><th class="hide-sm">Dernière connexion</th><th class="table__actions">Actions</th></tr></thead>
              <tbody>
                @for (u of p.content; track u.id) {
                  <tr>
                    <td>
                      <div class="row">
                        <span class="admin__avatar admin__avatar--sm">{{ initials(u.fullName) }}</span>
                        <div><span class="table__title">{{ u.fullName }}@if (u.id === auth.user()?.id) { <small class="text-muted">(vous)</small> }</span><small class="table__sub">{{ u.email }}</small></div>
                      </div>
                    </td>
                    <td>
                      @for (r of u.roles; track r) {
                        <span class="badge" [class.badge--green]="r === 'ADMIN'" [class.badge--blue]="r === 'EDITOR'">{{ r === 'ADMIN' ? 'Administrateur' : 'Éditeur' }}</span>
                      }
                    </td>
                    <td>@if (u.active) { <span class="badge badge--green">Actif</span> } @else { <span class="badge badge--gray">Désactivé</span> } @if (u.twoFactorEnabled) { <span class="badge badge--blue" title="Double authentification activée">2FA</span> }</td>
                    <td class="hide-sm">{{ u.lastLoginAt ? (u.lastLoginAt | date: 'd MMM y, HH:mm') : 'Jamais' }}</td>
                    <td class="table__actions">
                      <button type="button" class="icon-btn" title="Modifier" aria-label="Modifier" (click)="edit(u)"><app-icon name="edit" [size]="16" /></button>
                      @if (u.id !== auth.user()?.id) {
                        <button type="button" class="icon-btn icon-btn--danger" title="Supprimer" aria-label="Supprimer" (click)="remove(u)"><app-icon name="trash" [size]="16" /></button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <div class="table-foot">
            <span class="text-muted">{{ p.totalElements }} utilisateur(s)</span>
            <app-pagination [page]="p.page" [totalPages]="p.totalPages" (pageChange)="load($event)" />
          </div>
        } @else {
          <app-empty-state icon="users" title="Aucun utilisateur" />
        }
      } @else { <app-loader /> }
    </div>

    @if (open()) {
      <div class="modal-backdrop" (click)="open.set(false)"></div>
      <form class="modal" role="dialog" aria-modal="true" aria-labelledby="user-title" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <h2 id="user-title" class="modal__title">{{ editing() ? "Modifier l'utilisateur" : 'Nouvel utilisateur' }}</h2>
        <div class="stack">
          <div class="field">
            <label for="u-name">Nom complet<span class="req">*</span></label>
            <input id="u-name" class="input" formControlName="fullName" autocomplete="off" />
            @if (err('fullName'); as e) { <span class="field__error">{{ e }}</span> }
          </div>
          <div class="field">
            <label for="u-email">E-mail<span class="req">*</span></label>
            <input id="u-email" class="input" type="email" formControlName="email" autocomplete="off" [readonly]="!!editing()" />
            @if (err('email'); as e) { <span class="field__error">{{ e }}</span> }
          </div>
          <div class="field">
            <label for="u-role">Rôle<span class="req">*</span></label>
            <select id="u-role" class="select" formControlName="role">
              <option value="EDITOR">Éditeur</option>
              <option value="ADMIN">Administrateur</option>
            </select>
          </div>
          <div class="field">
            <label for="u-pass">{{ editing() ? 'Nouveau mot de passe (laisser vide pour conserver)' : 'Mot de passe initial' }}@if (!editing()) {<span class="req">*</span>}</label>
            <input id="u-pass" class="input" type="password" formControlName="password" autocomplete="new-password" />
            <span class="field__hint">12 caractères minimum, au moins 3 types de caractères (minuscules, majuscules, chiffres, symboles). Communiquez-le de façon sécurisée et demandez sa modification à la première connexion.</span>
            @if (err('password'); as e) { <span class="field__error">{{ e }}</span> }
          </div>
          @if (editing(); as ed) {
            <label class="checkbox"><input type="checkbox" formControlName="active" /> <span>Compte actif</span></label>
            @if (ed.twoFactorEnabled) {
              <label class="checkbox"><input type="checkbox" formControlName="resetTwoFactor" /> <span>Réinitialiser la double authentification (téléphone perdu)</span></label>
            }
          }
        </div>
        <div class="modal__actions">
          <button type="button" class="btn btn--ghost" (click)="open.set(false)">Annuler</button>
          <button type="submit" class="btn btn--primary" [disabled]="saving()">Enregistrer</button>
        </div>
      </form>
    }
  `,
})
export class UsersAdminPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly auth = inject(AuthService);
  protected readonly page = signal<Page<User> | null>(null);
  protected readonly open = signal(false);
  protected readonly editing = signal<User | null>(null);
  protected readonly saving = signal(false);
  protected q = '';

  protected readonly form = this.fb.group({
    fullName: ['', [Validators.required, Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(190)]],
    role: ['EDITOR' as RoleName],
    password: ['', [Validators.minLength(12), Validators.maxLength(72)]],
    active: [true],
    resetTwoFactor: [false],
  });

  ngOnInit(): void { this.load(0); }

  load(page: number): void {
    this.api.get<Page<User>>('/admin/users', { q: this.q, page, size: 20 }).subscribe({
      next: (p) => this.page.set(p),
      error: (e) => this.toast.error(apiError(e).message),
    });
  }

  protected initials(name: string): string {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('');
  }

  protected err(name: string): string | null { return fieldError(this.form.get(name)); }

  edit(u: User | null): void {
    this.editing.set(u);
    this.form.reset({ fullName: u?.fullName ?? '', email: u?.email ?? '', role: u?.roles.includes('ADMIN') ? 'ADMIN' : 'EDITOR', password: '', active: u?.active ?? true, resetTwoFactor: false });
    const pass = this.form.controls.password;
    pass.setValidators(u ? [Validators.minLength(12), Validators.maxLength(72)] : [Validators.required, Validators.minLength(12), Validators.maxLength(72)]);
    pass.updateValueAndValidity();
    this.open.set(true);
  }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const v = this.form.getRawValue();
    const u = this.editing();
    const req = u
      ? this.api.put<User>(`/admin/users/${u.id}`, { fullName: v.fullName, roles: [v.role], active: v.active, password: v.password || null, resetTwoFactor: v.resetTwoFactor })
      : this.api.post<User>('/admin/users', { fullName: v.fullName, email: v.email, roles: [v.role], password: v.password });
    req.subscribe({
      next: () => { this.saving.set(false); this.open.set(false); this.toast.success('Utilisateur enregistré.'); this.load(this.page()?.page ?? 0); },
      error: (e) => {
        this.saving.set(false);
        const err = apiError(e);
        if (err.details?.['roles']) err.details['role'] = err.details['roles'];
        applyServerErrors(this.form, err.details);
        if (!err.details) this.toast.error(err.message);
      },
    });
  }

  async remove(u: User): Promise<void> {
    if (!(await this.confirm.ask("Supprimer l'utilisateur", `Le compte de ${u.fullName} sera définitivement supprimé. Vous pouvez aussi simplement le désactiver.`, 'Supprimer'))) return;
    this.api.delete(`/admin/users/${u.id}`).subscribe({
      next: () => { this.toast.success('Utilisateur supprimé.'); this.load(this.page()?.page ?? 0); },
      error: (e) => this.toast.error(apiError(e).message),
    });
  }
}
