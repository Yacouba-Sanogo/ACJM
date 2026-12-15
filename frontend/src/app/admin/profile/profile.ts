import { DatePipe } from '@angular/common';
import { toDataURL } from 'qrcode';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { LoginResponse, TwoFactorSetup } from '../../core/models';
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
          <span class="field__hint">12 caractères minimum, avec au moins 3 types de caractères (minuscules, majuscules, chiffres, symboles). Une phrase de passe est idéale. Vos autres sessions seront fermées.</span>
          @if (err('newPassword'); as e) { <span class="field__error">{{ e }}</span> }
        </div>
        <div class="field">
          <label for="pf-confirm">Confirmer le nouveau mot de passe</label>
          <input id="pf-confirm" class="input" type="password" formControlName="confirm" autocomplete="new-password" />
          @if (form.errors?.['mismatch'] && form.controls.confirm.touched) { <span class="field__error">Les mots de passe ne correspondent pas.</span> }
        </div>
        <div><button type="submit" class="btn btn--primary" [disabled]="saving()"><app-icon name="key" [size]="17" /> Mettre à jour</button></div>
      </form>

      <section class="panel stack twofa" aria-labelledby="twofa-title">
        <h2 class="panel__title" id="twofa-title">Double authentification</h2>
        @if (auth.user()?.twoFactorEnabled) {
          <div class="alert alert--success" role="status"><app-icon name="shield" /><p>Activée : un code de votre application vous est demandé à chaque connexion.</p></div>
          <form class="stack" [formGroup]="disableForm" (ngSubmit)="disable2fa()" novalidate>
            <p class="text-muted">Pour la désactiver, confirmez avec votre mot de passe et un code actuel.</p>
            <div class="field">
              <label for="tf-dpass">Mot de passe</label>
              <input id="tf-dpass" class="input" type="password" formControlName="password" autocomplete="current-password" />
              @if (fieldErr(disableForm, 'password'); as e) { <span class="field__error">{{ e }}</span> }
            </div>
            <div class="field">
              <label for="tf-dcode">Code à 6 chiffres</label>
              <input id="tf-dcode" class="input input--code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" formControlName="code" />
              @if (fieldErr(disableForm, 'code'); as e) { <span class="field__error">{{ e }}</span> }
            </div>
            <div><button type="submit" class="btn btn--ghost" [disabled]="busy()">Désactiver la double authentification</button></div>
          </form>
        } @else if (setup(); as st) {
          <ol>
            <li>Installez une application d'authentification (Google Authenticator, Microsoft Authenticator, FreeOTP, Aegis…).</li>
            <li>Scannez ce QR code, ou saisissez la clé manuellement.</li>
            <li>Entrez le code à 6 chiffres affiché pour confirmer.</li>
          </ol>
          <div class="twofa__qr">
            @if (qr()) { <img [src]="qr()" alt="QR code de configuration de la double authentification" /> }
            <div class="stack">
              <span class="text-muted">Clé de configuration :</span>
              <code class="twofa__secret">{{ st.secret }}</code>
            </div>
          </div>
          <form class="stack" [formGroup]="enableForm" (ngSubmit)="enable2fa()" novalidate>
            <div class="field">
              <label for="tf-code">Code de vérification</label>
              <input id="tf-code" class="input input--code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" formControlName="code" />
              @if (fieldErr(enableForm, 'code'); as e) { <span class="field__error">{{ e }}</span> }
            </div>
            <div class="cluster">
              <button type="submit" class="btn btn--primary" [disabled]="busy()"><app-icon name="shield" [size]="17" /> Activer</button>
              <button type="button" class="btn btn--ghost" (click)="cancelSetup()">Annuler</button>
            </div>
          </form>
        } @else {
          <p class="text-muted">Protégez votre compte même si votre mot de passe est dérobé : un code temporaire, généré par une application sur votre téléphone, sera demandé à chaque connexion. Fortement recommandé pour les administrateurs.</p>
          <form class="stack" [formGroup]="setupForm" (ngSubmit)="start2fa()" novalidate>
            <div class="field">
              <label for="tf-pass">Confirmez votre mot de passe</label>
              <input id="tf-pass" class="input" type="password" formControlName="password" autocomplete="current-password" />
              @if (fieldErr(setupForm, 'password'); as e) { <span class="field__error">{{ e }}</span> }
            </div>
            <div><button type="submit" class="btn btn--primary" [disabled]="busy()"><app-icon name="shield" [size]="17" /> Configurer</button></div>
          </form>
        }
      </section>
    </div>
  `,
})
export class ProfilePage {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly auth = inject(AuthService);
  protected readonly saving = signal(false);
  protected readonly busy = signal(false);
  protected readonly setup = signal<TwoFactorSetup | null>(null);
  protected readonly qr = signal<string | null>(null);
  private readonly codeRules = [Validators.required, Validators.pattern(/^\s*\d{6}\s*$/)];
  protected readonly setupForm = this.fb.group({ password: ['', Validators.required] });
  protected readonly enableForm = this.fb.group({ code: ['', this.codeRules] });
  protected readonly disableForm = this.fb.group({ password: ['', Validators.required], code: ['', this.codeRules] });

  protected readonly form = this.fb.group(
    {
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(12), Validators.maxLength(72)]],
      confirm: ['', Validators.required],
    },
    { validators: sameAs },
  );

  protected err(name: string): string | null { return fieldError(this.form.get(name)); }
  protected fieldErr(form: { get(n: string): AbstractControl | null }, name: string): string | null { return fieldError(form.get(name)); }

  start2fa(): void {
    if (this.setupForm.invalid) { this.setupForm.markAllAsTouched(); return; }
    this.busy.set(true);
    this.api.post<TwoFactorSetup>('/auth/2fa/setup', this.setupForm.getRawValue()).subscribe({
      next: (st) => {
        this.busy.set(false);
        this.setupForm.reset();
        this.setup.set(st);
        // QR code généré localement : la clé ne transite par aucun service tiers
        toDataURL(st.otpauthUri, { margin: 1, width: 352, errorCorrectionLevel: 'M' }).then((url) => this.qr.set(url)).catch(() => this.qr.set(null));
      },
      error: (e) => this.fail(this.setupForm, e),
    });
  }

  enable2fa(): void {
    if (this.enableForm.invalid) { this.enableForm.markAllAsTouched(); return; }
    this.busy.set(true);
    this.api.post<LoginResponse>('/auth/2fa/enable', { code: this.enableForm.getRawValue().code.trim() }).subscribe({
      next: (res) => {
        this.auth.applySession(res);
        this.busy.set(false);
        this.cancelSetup();
        this.toast.success('Double authentification activée.');
      },
      error: (e) => this.fail(this.enableForm, e),
    });
  }

  disable2fa(): void {
    if (this.disableForm.invalid) { this.disableForm.markAllAsTouched(); return; }
    this.busy.set(true);
    const v = this.disableForm.getRawValue();
    this.api.post<LoginResponse>('/auth/2fa/disable', { password: v.password, code: v.code.trim() }).subscribe({
      next: (res) => {
        this.auth.applySession(res);
        this.busy.set(false);
        this.disableForm.reset();
        this.toast.success('Double authentification désactivée.');
      },
      error: (e) => this.fail(this.disableForm, e),
    });
  }

  cancelSetup(): void {
    this.setup.set(null);
    this.qr.set(null);
    this.enableForm.reset();
  }

  private fail(form: Parameters<typeof applyServerErrors>[0], e: unknown): void {
    this.busy.set(false);
    const err = apiError(e);
    applyServerErrors(form, err.details);
    if (!err.details) this.toast.error(err.message);
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const { currentPassword, newPassword } = this.form.getRawValue();
    this.api.post<LoginResponse>('/auth/change-password', { currentPassword, newPassword }).subscribe({
      next: (res) => { this.auth.applySession(res); this.saving.set(false); this.form.reset(); this.toast.success('Mot de passe mis à jour.'); },
      error: (e) => {
        this.saving.set(false);
        const err = apiError(e);
        applyServerErrors(this.form, err.details);
        if (!err.details) this.toast.error(err.message);
      },
    });
  }
}
