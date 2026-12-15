import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { apiError } from '../../core/errors';
import { ToastService } from '../../core/toast.service';
import { applyServerErrors, fieldError } from '../../shared/form-utils';
import { Icon } from '../../shared/icon';
import { AdminHeader } from '../shared/admin-header';

function sameAs(group: AbstractControl): ValidationErrors | null {
  const a = group.get('newPassword')?.value;
  const b = group.get('confirm')?.value;
  return a && b && a !== b ? { mismatch: true } : null;
}

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, DatePipe, AdminHeader, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header title="Mon profil" />
    <div class="dash-grid dash-grid--even">
      @if (auth.user(); as u) {
        <div class="panel stack">
          <h2 class="panel__title">Informations du compte</h2>
          <dl class="meta-list">
            <div><dt>Nom</dt><dd>{{ u.fullName }}</dd></div>
            <div><dt>E-mail</dt><dd>{{ u.email }}</dd></div>
            <div><dt>Rôle</dt><dd>{{ u.roles.includes('ADMIN') ? 'Administrateur' : 'Éditeur' }}</dd></div>
            @if (u.lastLoginAt) { <div><dt>Dernière connexion</dt><dd>{{ u.lastLoginAt | date: "d MMMM y 'à' HH:mm" }}</dd></div> }
          </dl>
        </div>
      }
      <form class="panel stack" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <h2 class="panel__title">Changer mon mot de passe</h2>
        <div class="field">
          <label for="pf-current">Mot de passe actuel</label>
          <input id="pf-current" class="input" type="password" formControlName="currentPassword" autocomplete="current-password" />
          @if (err('currentPassword'); as e) { <span class="field__error">{{ e }}</span> }
        </div>
        <div class="field">
          <label for="pf-new">Nouveau mot de passe</label>
          <input id="pf-new" class="input" type="password" formControlName="newPassword" autocomplete="new-password" />
          <span class="field__hint">10 caractères minimum. Mélangez lettres, chiffres et symboles.</span>
          @if (err('newPassword'); as e) { <span class="field__error">{{ e }}</span> }
        </div>
        <div class="field">
          <label for="pf-confirm">Confirmer le nouveau mot de passe</label>
          <input id="pf-confirm" class="input" type="password" formControlName="confirm" autocomplete="new-password" />
          @if (form.errors?.['mismatch'] && form.controls.confirm.touched) { <span class="field__error">Les mots de passe ne correspondent pas.</span> }
        </div>
        <div><button type="submit" class="btn btn--primary" [disabled]="saving()"><app-icon name="key" [size]="17" /> Mettre à jour</button></div>
      </form>
    </div>
  `,
})
export class ProfilePage {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly auth = inject(AuthService);
  protected readonly saving = signal(false);

  protected readonly form = this.fb.group(
    {
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(100)]],
      confirm: ['', Validators.required],
    },
    { validators: sameAs },
  );

  protected err(name: string): string | null { return fieldError(this.form.get(name)); }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const { currentPassword, newPassword } = this.form.getRawValue();
    this.api.post<void>('/auth/change-password', { currentPassword, newPassword }).subscribe({
      next: () => { this.saving.set(false); this.form.reset(); this.toast.success('Mot de passe mis à jour.'); },
      error: (e) => {
        this.saving.set(false);
        const err = apiError(e);
        applyServerErrors(this.form, err.details);
        if (!err.details) this.toast.error(err.message);
      },
    });
  }
}
