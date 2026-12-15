import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { Mission } from '../../core/models';
import { SeoService } from '../../core/seo.service';
import { SettingsService } from '../../core/settings.service';
import { Icon } from '../../shared/icon';
import { PageHero } from '../../shared/page-hero';

const VALUE_ICONS = ['heart', 'handshake', 'shield', 'users', 'star', 'leaf'];

@Component({
  selector: 'app-about',
  imports: [RouterLink, Icon, PageHero],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero title="À propos de l'ACJM" eyebrow="Notre association" [crumbs]="[{ label: 'À propos' }]"
      subtitle="Une association engagée depuis 2011 pour la prise de conscience et l'épanouissement de la jeunesse malienne." />

    <section class="section">
      <div class="container split">
        <div class="reveal">
          <p class="eyebrow">Notre histoire</p>
          <h2>Née de la volonté d'agir avec et pour les jeunes</h2>
          @for (p of history(); track $index) {
            <p [class.lead]="$first">{{ p }}</p>
          }
        </div>
        <div class="timeline reveal reveal-2">
          <div class="timeline__item">
            <span class="timeline__dot"></span>
            <p class="timeline__date">5 septembre 2011</p>
            <p class="timeline__text">Création officielle de l'Association pour le Changement de Comportements de la Jeunesse Malienne.</p>
          </div>
          <div class="timeline__item">
            <span class="timeline__dot"></span>
            <p class="timeline__date">Depuis</p>
            <p class="timeline__text">Actions de sensibilisation, de formation et d'accompagnement des jeunes, des jeunes femmes et des enfants.</p>
          </div>
          <div class="timeline__item timeline__item--now">
            <span class="timeline__dot"></span>
            <p class="timeline__date">Aujourd'hui</p>
            <p class="timeline__text">Une présence en ligne pour informer, mobiliser et faciliter les adhésions.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--white">
      <div class="container">
        <div class="grid grid--2">
          <article class="statement">
            <span class="statement__icon"><app-icon name="target" [size]="28" /></span>
            <h2>Notre mission</h2>
            <p>{{ settings.get('site.mission') }}</p>
          </article>
          <article class="statement statement--accent">
            <span class="statement__icon"><app-icon name="sun" [size]="28" /></span>
            <h2>Notre vision</h2>
            <p>{{ settings.get('site.vision', 'Une jeunesse malienne consciente, responsable et actrice du développement de son pays.') }}</p>
          </article>
        </div>
      </div>
    </section>

    @if (settings.values().length) {
      <section class="section">
        <div class="container">
          <div class="section__head section__head--center">
            <p class="eyebrow">Ce qui nous guide</p>
            <h2>Nos valeurs</h2>
          </div>
          <div class="values-grid">
            @for (v of settings.values(); track v; let i = $index) {
              <div class="value-card">
                <span class="value-card__icon"><app-icon [name]="valueIcon(i)" [size]="24" /></span>
                <h3>{{ v }}</h3>
              </div>
            }
          </div>
        </div>
      </section>
    }

    <section class="section section--white">
      <div class="container">
        <div class="section__head">
          <div>
            <p class="eyebrow">Nos objectifs</p>
            <h2>Ce que nous voulons accomplir</h2>
          </div>
          <a routerLink="/missions" class="link-arrow">Voir nos missions <app-icon name="arrow-right" [size]="16" /></a>
        </div>
        <div class="grid grid--3">
          @for (m of missions(); track m.id) {
            <div class="objective">
              <app-icon name="check-circle" [size]="22" />
              <div><h3>{{ m.title }}</h3><p>{{ m.summary }}</p></div>
            </div>
          }
        </div>
      </div>
    </section>

    <section class="cta-band">
      <div class="container cta-band__inner">
        <div>
          <h2>Envie de contribuer à nos actions ?</h2>
          <p>Rejoignez l'ACJM comme membre ou contactez-nous pour un partenariat.</p>
        </div>
        <div class="cta-band__actions">
          <a routerLink="/adhesion" class="btn btn--accent btn--lg">Devenir membre</a>
          <a routerLink="/contact" class="btn btn--outline-light btn--lg">Nous écrire</a>
        </div>
      </div>
    </section>
  `,
})
export class AboutPage {
  protected readonly settings = inject(SettingsService);
  protected readonly missions = signal<Mission[]>([]);

  protected readonly history = computed(() => {
    const custom = this.settings.get('about.history');
    if (custom) return custom.split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean);
    return [
      "L'Association pour le Changement de Comportements de la Jeunesse Malienne (ACJM) a été créée le 5 septembre 2011.",
      "Elle œuvre pour la prise de conscience et l'amélioration des conditions socio-économiques des jeunes en général, et des jeunes femmes et des enfants en particulier, afin de favoriser un meilleur changement de comportements.",
      "Par la sensibilisation, la formation et l'accompagnement, l'ACJM contribue à faire émerger une jeunesse responsable, engagée et actrice du développement du Mali.",
    ];
  });

  constructor() {
    inject(SeoService).set('À propos', "Histoire, mission, vision et valeurs de l'ACJM, association créée le 5 septembre 2011 au Mali.");
    inject(ApiService).get<Mission[]>('/public/missions').subscribe((m) => this.missions.set(m));
  }

  protected valueIcon(i: number): string {
    return VALUE_ICONS[i % VALUE_ICONS.length];
  }
}
