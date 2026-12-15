import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { apiError } from '../../core/errors';
import { Receipt } from '../../core/models';
import { SeoService } from '../../core/seo.service';
import { applyServerErrors, fieldError } from '../../shared/form-utils';
import { Icon } from '../../shared/icon';
import { PageHero } from '../../shared/page-hero';

@Component({
  selector: 'app-membership',
  imports: [ReactiveFormsModule, RouterLink, PageHero, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero title="Devenir membre" eyebrow="Adhésion" [crumbs]="[{ label: 'Adhésion' }]"
      subtitle="Rejoignez l'ACJM et participez activement au changement positif des comportements de la jeunesse malienne." />

    <section class="section">
      <div class="container membership-layout">
        <aside>
          <h2>Pourquoi nous rejoindre ?</h2>
          <ul class="benefits">
            <li><span><app-icon name="heart" /></span><div><strong>S'engager utilement</strong><p>Contribuer à des actions concrètes auprès des jeunes, des femmes et des enfants.</p></div></li>
            <li><span><app-icon name="graduation" /></span><div><strong>Se former</strong><p>Participer aux formations et renforcer vos compétences.</p></div></li>
            <li><span><app-icon name="users" /></span><div><strong>Rejoindre un réseau</strong><p>Rencontrer des jeunes engagés partageant les mêmes valeurs.</p></div></li>
          </ul>
          <div class="steps">
            <h3>Comment ça marche ?</h3>
            <ol>
              <li>Vous remplissez le formulaire ci-contre.</li>
              <li>Le bureau de l'ACJM examine votre demande.</li>
              <li>Nous vous recontactons pour finaliser votre adhésion.</li>
            </ol>
          </div>
        </aside>

        <div class="form-card">
          @if (receipt(); as r) {
            <div class="success-panel" role="status">
              <span class="success-panel__icon"><app-icon name="check-circle" [size]="38" /></span>
              <h2>Demande enregistrée !</h2>
              <p>{{ r.message }}</p>
              <p class="text-muted mb-0">Conservez votre référence :</p>
              <span class="reference">{{ r.reference }}</span>
              <div><a routerLink="/" class="btn btn--outline">Retour à l'accueil</a></div>
            </div>
          } @else {
            <h2>Formulaire d'adhésion</h2>
            <p class="text-muted">Les champs marqués d'un <span style="color:var(--red)">*</span> sont obligatoires.</p>
            @if (error()) {
              <div class="alert" [class.alert--warning]="duplicate()" [class.alert--error]="!duplicate()" role="alert">
                <app-icon name="alert" />
                <p>{{ error() }} @if (duplicate()) { <a routerLink="/contact">Contacter l'association</a> }</p>
              </div>
            }
            <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="mt-1">
              <div class="form-grid">
                <div class="field field--full">
                  <label for="m-name">Nom complet<span class="req">*</span></label>
                  <input id="m-name" class="input" formControlName="fullName" autocomplete="name" />
                  @if (err('fullName'); as e) { <span class="field__error">{{ e }}</span> }
                </div>
                <div class="field">
                  <label for="m-email">E-mail<span class="req">*</span></label>
                  <input id="m-email" class="input" type="email" formControlName="email" autocomplete="email" />
                  @if (err('email'); as e) { <span class="field__error">{{ e }}</span> }
                </div>
                <div class="field">
                  <label for="m-phone">Téléphone<span class="req">*</span></label>
                  <input id="m-phone" class="input" type="tel" formControlName="phone" autocomplete="tel" placeholder="+223 …" />
                  @if (err('phone'); as e) { <span class="field__error">{{ e }}</span> }
                </div>
                <div class="field">
                  <label for="m-location">Ville / localité<span class="req">*</span></label>
                  <input id="m-location" class="input" formControlName="location" autocomplete="address-level2" />
                  @if (err('location'); as e) { <span class="field__error">{{ e }}</span> }
                </div>
                <div class="field">
                  <label for="m-occupation">Occupation</label>
                  <input id="m-occupation" class="input" formControlName="occupation" placeholder="Étudiant(e), entrepreneur(e)…" />
                </div>
                <div class="field field--full">
                  <label for="m-motivation">Motivation<span class="req">*</span></label>
                  <textarea id="m-motivation" class="textarea" rows="5" formControlName="motivation"
                            placeholder="Pourquoi souhaitez-vous rejoindre l'ACJM ? Comment souhaitez-vous contribuer ?"></textarea>
                  <span class="field__hint">{{ form.controls.motivation.value.length }}/3000 — minimum 20 caractères</span>
                  @if (err('motivation'); as e) { <span class="field__error">{{ e }}</span> }
                </div>
                <div class="field field--full">
                  <label class="checkbox">
                    <input type="checkbox" formControlName="consent" />
                    <span>J'accepte que mes données soient utilisées par l'ACJM pour le traitement de ma demande d'adhésion, conformément à la
                      <a routerLink="/confidentialite" target="_blank">notice de confidentialité</a>.<span class="req">*</span></span>
                  </label>
                  @if (err('consent'); as e) { <span class="field__error">{{ e }}</span> }
                </div>
                <div class="honeypot" aria-hidden="true">
                  <label for="m-website">Ne pas remplir</label>
                  <input id="m-website" tabindex="-1" autocomplete="off" formControlName="website" />
                </div>
              </div>
              <button type="submit" class="btn btn--primary btn--lg mt-1" [disabled]="sending()">
                @if (sending()) { Envoi en cours… } @else { Envoyer ma demande <app-icon name="send" [size]="18" /> }
              </button>
            </form>
          }
        </div>
      </div>
    </section>
  `,
})
export class MembershipPage {
  private readonly api = inject(ApiService);
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly sending = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly duplicate = signal(false);
  protected readonly receipt = signal<Receipt | null>(null);

  protected readonly form = this.fb.group({
    fullName: ['', [Validators.required, Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(190)]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9+()\s.-]{6,40}$/)]],
    location: ['', [Validators.required, Validators.maxLength(150)]],
    occupation: ['', [Validators.maxLength(150)]],
    motivation: ['', [Validators.required, Validators.minLength(20), Validators.maxLength(3000)]],
    consent: [false, [Validators.requiredTrue]],
    website: [''],
  });

  constructor() {
    inject(SeoService).set('Devenir membre', "Rejoignez l'ACJM : formulaire de demande d'adhésion en ligne.");
  }

  protected err(name: keyof typeof this.form.controls): string | null {
    return fieldError(this.form.controls[name]);
  }

  submit(): void {
    this.error.set(null);
    this.duplicate.set(false);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.sending.set(true);
    this.api.post<Receipt>('/membership-requests', this.form.getRawValue()).subscribe({
      next: (r) => {
        this.sending.set(false);
        this.receipt.set(r);
        window.scrollTo({ top: 200, behavior: 'smooth' });
      },
      error: (e) => {
        this.sending.set(false);
        const err = apiError(e);
        this.duplicate.set(err.code === 'DUPLICATE_REQUEST');
        applyServerErrors(this.form, err.details);
        this.error.set(err.details ? 'Veuillez corriger les champs signalés.' : err.message);
      },
    });
  }
}
