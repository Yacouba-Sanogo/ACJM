import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { apiError } from '../../core/errors';
import { Receipt } from '../../core/models';
import { SeoService } from '../../core/seo.service';
import { SettingsService } from '../../core/settings.service';
import { applyServerErrors, fieldError } from '../../shared/form-utils';
import { Icon } from '../../shared/icon';
import { PageHero } from '../../shared/page-hero';

@Component({
  selector: 'app-contact',
  imports: [ReactiveFormsModule, RouterLink, PageHero, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero title="Contactez-nous" eyebrow="Échangeons" [crumbs]="[{ label: 'Contact' }]"
      subtitle="Une question, une proposition de partenariat ou envie de nous rejoindre ? Écrivez-nous." />

    <section class="section">
      <div class="container contact-layout">
        <aside class="contact-info">
          <h2>Nos coordonnées</h2>
          <ul class="contact-list">
            <li>
              <span class="contact-list__icon"><app-icon name="map-pin" /></span>
              <div><strong>Adresse</strong><p>{{ settings.get('contact.address', 'Bamako, Mali') }}</p></div>
            </li>
            @if (settings.get('contact.phone'); as phone) {
              <li>
                <span class="contact-list__icon"><app-icon name="phone" /></span>
                <div><strong>Téléphone</strong><p><a [href]="'tel:' + phone.replaceAll(' ', '')">{{ phone }}</a></p></div>
              </li>
            }
            @if (settings.get('contact.email'); as email) {
              <li>
                <span class="contact-list__icon"><app-icon name="mail" /></span>
                <div><strong>E-mail</strong><p><a [href]="'mailto:' + email">{{ email }}</a></p></div>
              </li>
            }
            @if (settings.get('contact.hours'); as hours) {
              <li>
                <span class="contact-list__icon"><app-icon name="clock" /></span>
                <div><strong>Horaires</strong><p>{{ hours }}</p></div>
              </li>
            }
          </ul>
          <div class="contact-join">
            <app-icon name="user-plus" [size]="26" />
            <div>
              <strong>Vous souhaitez devenir membre ?</strong>
              <p>Utilisez notre formulaire dédié.</p>
              <a routerLink="/adhesion" class="link-arrow">Demande d'adhésion <app-icon name="arrow-right" [size]="15" /></a>
            </div>
          </div>
        </aside>

        <div class="form-card">
          @if (receipt(); as r) {
            <div class="success-panel" role="status">
              <span class="success-panel__icon"><app-icon name="check-circle" [size]="38" /></span>
              <h2>Message envoyé !</h2>
              <p>{{ r.message }}</p>
              <p class="text-muted mb-0">Votre référence :</p>
              <span class="reference">{{ r.reference }}</span>
              <div><button type="button" class="btn btn--outline" (click)="reset()">Envoyer un autre message</button></div>
            </div>
          } @else {
            <h2>Envoyer un message</h2>
            <p class="text-muted">Les champs marqués d'un <span class="req" style="color:var(--red)">*</span> sont obligatoires.</p>
            @if (error()) {
              <div class="alert alert--error" role="alert"><app-icon name="alert" /><p>{{ error() }}</p></div>
            }
            <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="mt-1">
              <div class="form-grid">
                <div class="field">
                  <label for="c-name">Nom complet<span class="req">*</span></label>
                  <input id="c-name" class="input" formControlName="name" autocomplete="name" [attr.aria-invalid]="!!err('name')" aria-describedby="c-name-err" />
                  @if (err('name'); as e) { <span class="field__error" id="c-name-err">{{ e }}</span> }
                </div>
                <div class="field">
                  <label for="c-email">E-mail<span class="req">*</span></label>
                  <input id="c-email" class="input" type="email" formControlName="email" autocomplete="email" [attr.aria-invalid]="!!err('email')" aria-describedby="c-email-err" />
                  @if (err('email'); as e) { <span class="field__error" id="c-email-err">{{ e }}</span> }
                </div>
                <div class="field">
                  <label for="c-phone">Téléphone</label>
                  <input id="c-phone" class="input" type="tel" formControlName="phone" autocomplete="tel" placeholder="+223 …" />
                  @if (err('phone'); as e) { <span class="field__error">{{ e }}</span> }
                </div>
                <div class="field">
                  <label for="c-subject">Sujet<span class="req">*</span></label>
                  <input id="c-subject" class="input" formControlName="subject" [attr.aria-invalid]="!!err('subject')" />
                  @if (err('subject'); as e) { <span class="field__error">{{ e }}</span> }
                </div>
                <div class="field field--full">
                  <label for="c-message">Message<span class="req">*</span></label>
                  <textarea id="c-message" class="textarea" rows="6" formControlName="message" [attr.aria-invalid]="!!err('message')"></textarea>
                  <span class="field__hint">{{ form.controls.message.value.length }}/5000</span>
                  @if (err('message'); as e) { <span class="field__error">{{ e }}</span> }
                </div>
                <div class="honeypot" aria-hidden="true">
                  <label for="c-website">Ne pas remplir</label>
                  <input id="c-website" tabindex="-1" autocomplete="off" formControlName="website" />
                </div>
              </div>
              <p class="field__hint mt-1">
                Vos données sont utilisées uniquement pour répondre à votre demande. <a routerLink="/confidentialite">En savoir plus</a>.
              </p>
              <button type="submit" class="btn btn--primary btn--lg" [disabled]="sending()">
                @if (sending()) { Envoi en cours… } @else { Envoyer le message <app-icon name="send" [size]="18" /> }
              </button>
            </form>
          }
        </div>
      </div>
    </section>
  `,
})
export class ContactPage {
  private readonly api = inject(ApiService);
  protected readonly settings = inject(SettingsService);
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly sending = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly receipt = signal<Receipt | null>(null);

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(190)]],
    phone: ['', [Validators.pattern(/^[0-9+()\s.-]{6,40}$/)]],
    subject: ['', [Validators.required, Validators.maxLength(200)]],
    message: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(5000)]],
    website: [''],
  });

  constructor() {
    inject(SeoService).set('Contact', "Contactez l'ACJM : coordonnées et formulaire de contact.");
    this.settings.load();
  }

  protected err(name: keyof typeof this.form.controls): string | null {
    return fieldError(this.form.controls[name]);
  }

  submit(): void {
    this.error.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      document.querySelector<HTMLElement>('.ng-invalid:not(form)')?.focus();
      return;
    }
    this.sending.set(true);
    this.api.post<Receipt>('/contact-messages', this.form.getRawValue()).subscribe({
      next: (r) => {
        this.sending.set(false);
        this.receipt.set(r);
      },
      error: (e) => {
        this.sending.set(false);
        const err = apiError(e);
        applyServerErrors(this.form, err.details);
        this.error.set(err.details ? 'Veuillez corriger les champs signalés.' : err.message);
      },
    });
  }

  reset(): void {
    this.form.reset();
    this.receipt.set(null);
  }
}
