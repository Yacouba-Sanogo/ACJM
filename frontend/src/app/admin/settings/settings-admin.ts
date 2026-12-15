import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { apiError } from '../../core/errors';
import { Media } from '../../core/models';
import { SettingsService } from '../../core/settings.service';
import { ToastService } from '../../core/toast.service';
import { Icon } from '../../shared/icon';
import { Loader } from '../../shared/states';
import { AdminHeader } from '../shared/admin-header';
import { MediaField } from '../shared/media-field';

interface FieldDef { key: string; label: string; hint?: string; type?: 'text' | 'textarea' | 'email' | 'url' | 'date' | 'number'; }
interface Group { title: string; icon: string; text?: string; fields: FieldDef[]; }

const GROUPS: Group[] = [
  {
    title: 'Identité', icon: 'flag', fields: [
      { key: 'site.name', label: 'Sigle' },
      { key: 'site.fullName', label: 'Nom complet' },
      { key: 'site.slogan', label: 'Slogan' },
      { key: 'site.tagline', label: "Phrase d'accroche (accueil)", type: 'textarea' },
      { key: 'site.foundedOn', label: 'Date de création', type: 'date' },
    ],
  },
  {
    title: 'Textes institutionnels', icon: 'book', fields: [
      { key: 'site.mission', label: 'Mission', type: 'textarea' },
      { key: 'site.vision', label: 'Vision', type: 'textarea' },
      { key: 'site.values', label: 'Valeurs', hint: 'Séparées par « | » (ex. Engagement|Solidarité)' },
      { key: 'about.history', label: 'Historique (page À propos)', type: 'textarea', hint: 'Laisser vide pour afficher le texte par défaut. Un paragraphe par ligne.' },
    ],
  },
  {
    title: 'Coordonnées', icon: 'phone', text: "N'affichez que des coordonnées officielles validées par l'association.", fields: [
      { key: 'contact.email', label: 'E-mail public', type: 'email' },
      { key: 'contact.phone', label: 'Téléphone' },
      { key: 'contact.address', label: 'Adresse' },
      { key: 'contact.hours', label: "Horaires d'accueil" },
      { key: 'contact.mapUrl', label: 'Lien de carte (Google Maps / OpenStreetMap)', type: 'url' },
    ],
  },
  {
    title: 'Réseaux sociaux', icon: 'globe', text: 'Les réseaux non renseignés ne sont pas affichés.', fields: [
      { key: 'social.facebook', label: 'Facebook', type: 'url' },
      { key: 'social.youtube', label: 'YouTube', type: 'url' },
      { key: 'social.linkedin', label: 'LinkedIn', type: 'url' },
      { key: 'social.whatsapp', label: 'WhatsApp (lien wa.me)', type: 'url' },
    ],
  },
  {
    title: 'Chiffres clés', icon: 'sparkles', text: "N'indiquez que des chiffres vérifiés. Un champ vide masque l'indicateur sur le site.", fields: [
      { key: 'stats.members', label: 'Nombre de membres', type: 'number' },
      { key: 'stats.beneficiaries', label: 'Nombre de bénéficiaires', type: 'number' },
    ],
  },
  {
    title: 'Confidentialité et notifications', icon: 'shield', fields: [
      { key: 'privacy.retentionMonths', label: 'Durée de conservation des demandes (mois)', type: 'number' },
      { key: 'notify.email', label: 'E-mail interne de notification', type: 'email', hint: 'Non affiché sur le site.' },
    ],
  },
];

@Component({
  selector: 'app-settings-admin',
  imports: [FormsModule, AdminHeader, Icon, Loader, MediaField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header title="Paramètres du site" subtitle="Textes, coordonnées et réseaux affichés sur le site public.">
      <button type="button" class="btn btn--primary" [disabled]="saving() || !values()" (click)="save()"><app-icon name="check" [size]="17" /> {{ saving() ? 'Enregistrement…' : 'Enregistrer' }}</button>
    </app-admin-header>
    @if (values(); as v) {
      <div class="settings-grid">
        <section class="panel stack">
          <h2 class="panel__title"><app-icon name="image" [size]="18" /> Image principale de l'accueil</h2>
          <p class="text-muted mt-0">Photo autorisée, de préférence horizontale (min. 1600 px de large).</p>
          <app-media-field [(value)]="hero" placeholder="Choisir l'image d'accueil" />
        </section>
        @for (g of groups; track g.title) {
          <section class="panel stack">
            <h2 class="panel__title"><app-icon [name]="g.icon" [size]="18" /> {{ g.title }}</h2>
            @if (g.text) { <p class="text-muted mt-0">{{ g.text }}</p> }
            @for (f of g.fields; track f.key) {
              @if (f.key in v) {
                <div class="field">
                  <label [for]="'s-' + f.key">{{ f.label }}</label>
                  @if (f.type === 'textarea') {
                    <textarea [id]="'s-' + f.key" class="textarea" rows="4" [(ngModel)]="v[f.key]"></textarea>
                  } @else {
                    <input [id]="'s-' + f.key" class="input" [type]="f.type || 'text'" [(ngModel)]="v[f.key]" />
                  }
                  @if (f.hint) { <span class="field__hint">{{ f.hint }}</span> }
                  @if (errors()[f.key]; as e) { <span class="field__error">{{ e }}</span> }
                </div>
              }
            }
          </section>
        }
      </div>
    } @else { <app-loader /> }
  `,
})
export class SettingsAdminPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly publicSettings = inject(SettingsService);
  protected readonly groups = GROUPS;
  protected readonly values = signal<Record<string, string> | null>(null);
  protected readonly hero = signal<Media | null>(null);
  protected readonly saving = signal(false);
  protected readonly errors = signal<Record<string, string>>({});

  ngOnInit(): void {
    this.api.get<Record<string, string>>('/admin/settings').subscribe({
      next: (s) => {
        this.values.set({ ...s });
        const url = s['home.heroImage'];
        this.hero.set(url ? ({ id: '', url, mediaType: 'IMAGE', inGallery: false, createdAt: '' } as Media) : null);
      },
      error: (e) => this.toast.error(apiError(e).message),
    });
  }

  save(): void {
    const v = this.values();
    if (!v) return;
    this.saving.set(true);
    this.errors.set({});
    const body: Record<string, string> = { ...v };
    if ('home.heroImage' in v) body['home.heroImage'] = this.hero()?.url ?? '';
    this.api.put<Record<string, string>>('/admin/settings', body).subscribe({
      next: (s) => {
        this.saving.set(false);
        this.values.set({ ...s });
        this.publicSettings.load(true);
        this.toast.success('Paramètres enregistrés.');
      },
      error: (e) => {
        this.saving.set(false);
        const err = apiError(e);
        if (err.details) this.errors.set(err.details);
        this.toast.error(err.details ? 'Certains champs sont invalides.' : err.message);
      },
    });
  }
}
