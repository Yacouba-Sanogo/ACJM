import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { apiError } from '../../core/errors';
import { SeoService } from '../../core/seo.service';
import { fieldError } from '../../shared/form-utils';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="login">
      <div class="login__panel">
        <a routerLink="/" class="login__back"><app-icon name="arrow-left" [size]="16" /> Retour au site</a>
        <div class="login__card">
          <img src="assets/img/logo-acjm.png" alt="Logo ACJM" width="88" height="88" class="login__logo" />
          <h1>Espace d'administration</h1>
          <p class="text-muted">Connectez-vous pour gérer les contenus du site de l'ACJM.</p>
          @if (expired()) {
            <div class="alert alert--info" role="status"><app-icon name="info" /><p>Votre session a expiré. Veuillez vous reconnecter.</p></div>
          }
          @if (error()) {
            <div class="alert alert--error" role="alert"><app-icon name="alert" /><p>{{ error() }}</p></div>
          }
          <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="stack mt-1">
            <div class="field">
              <label for="l-email">Adresse e-mail</label>
              <input id="l-email" class="input" type="email" formControlName="email" autocomplete="username" />
              @if (err('email'); as e) { <span class="field__error">{{ e }}</span> }
            </div>
            <div class="field">
              <label for="l-pass">Mot de passe</label>
              <div class="password">
                <input id="l-pass" class="input" [type]="showPassword() ? 'text' : 'password'" formControlName="password" autocomplete="current-password" />
                <button type="button" (click)="showPassword.set(!showPassword())" [attr.aria-label]="showPassword() ? 'Masquer le mot de passe' : 'Afficher le mot de passe'">
                  <app-icon [name]="showPassword() ? 'eye-off' : 'eye'" [size]="18" />
                </button>
              </div>
              @if (err('password'); as e) { <span class="field__error">{{ e }}</span> }
            </div>
            @if (needsCode()) {
              <div class="field">
                <label for="l-code">Code de vérification</label>
                <input id="l-code" class="input input--code" type="text" formControlName="totpCode" inputmode="numeric"
                       autocomplete="one-time-code" maxlength="6" placeholder="123456" />
                <span class="field__hint">Code à 6 chiffres affiché par votre application d'authentification.</span>
              </div>
            }
            <button type="submit" class="btn btn--primary btn--lg btn--block" [disabled]="loading()">
              @if (loading()) { Connexion… } @else { <app-icon name="lock" [size]="18" /> Se connecter }
            </button>
          </form>
          <p class="login__note"><app-icon name="shield" [size]="14" /> Accès réservé aux comptes autorisés de l'ACJM.</p>
        </div>
      </div>
      <div class="login__aside" aria-hidden="true">
        <div>
          <p class="eyebrow eyebrow--light">ACJM</p>
          <h2>Ensemble pour un changement positif des comportements</h2>
          <p>Publiez les actualités, projets et activités, et traitez les messages et demandes d'adhésion en toute simplicité.</p>
        </div>
        <div class="flag-stripe"><span></span><span></span><span></span></div>
      </div>
    </div>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly redirect = input<string>();
  readonly expired = input<string>();
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly showPassword = signal(false);
  protected readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
    totpCode: ['', [Validators.pattern(/^\s*\d{6}\s*$/)]],
  });
  protected readonly needsCode = signal(false);

  constructor() {
    inject(SeoService).set('Connexion');
  }

  protected err(name: 'email' | 'password'): string | null {
    return fieldError(this.form.controls[name]);
  }

  submit(): void {
    this.error.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    const { email, password, totpCode } = this.form.getRawValue();
    this.auth.login(email, password, this.needsCode() ? totpCode.trim() : undefined).subscribe({
      next: () => {
        const target = this.redirect();
        this.router.navigateByUrl(target && target.startsWith('/admin') ? target : '/admin');
      },
      error: (e) => {
        this.loading.set(false);
        const err = apiError(e);
        if (err.code === 'TOTP_REQUIRED') {
          // mot de passe correct : on demande le second facteur
          this.needsCode.set(true);
          this.error.set(null);
          setTimeout(() => document.getElementById('l-code')?.focus());
          return;
        }
        if (err.code === 'INVALID_TOTP') this.form.controls.totpCode.setValue('');
        this.error.set(err.message);
      },
    });
  }
}
