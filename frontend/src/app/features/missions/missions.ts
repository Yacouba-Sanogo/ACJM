import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { Mission } from '../../core/models';
import { SeoService } from '../../core/seo.service';
import { Icon } from '../../shared/icon';
import { PageHero } from '../../shared/page-hero';
import { EmptyState, Loader } from '../../shared/states';

@Component({
  selector: 'app-missions',
  imports: [RouterLink, Icon, PageHero, Loader, EmptyState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero title="Nos missions" eyebrow="Axes d'intervention" [crumbs]="[{ label: 'Missions' }]"
      subtitle="Contribuer à la prise de conscience et à l'amélioration des conditions socio-économiques des jeunes, des jeunes femmes et des enfants." />

    <section class="section">
      <div class="container">
        @if (missions(); as list) {
          @if (list.length) {
            <div class="mission-rows">
              @for (m of list; track m.id; let i = $index) {
                <article class="mission-row reveal" [class.mission-row--reverse]="i % 2 === 1">
                  <div class="mission-row__visual" [class]="'mission-row__visual mission-row__visual--' + (i % 4)">
                    <span class="mission-row__num">0{{ i + 1 }}</span>
                    <app-icon [name]="m.icon || 'heart'" [size]="64" [stroke]="1.5" />
                  </div>
                  <div class="mission-row__body">
                    <p class="eyebrow">Mission {{ i + 1 }}</p>
                    <h2>{{ m.title }}</h2>
                    @if (m.summary) {
                      <p class="lead">{{ m.summary }}</p>
                    }
                    @if (m.description) {
                      <div class="prose" [innerHTML]="m.description"></div>
                    }
                  </div>
                </article>
              }
            </div>
          } @else {
            <app-empty-state title="Les missions seront bientôt présentées" icon="target" />
          }
        } @else {
          <app-loader />
        }
      </div>
    </section>

    <section class="cta-band">
      <div class="container cta-band__inner">
        <div>
          <h2>Découvrez nos actions concrètes</h2>
          <p>Nos missions prennent vie à travers des projets et des activités sur le terrain.</p>
        </div>
        <div class="cta-band__actions">
          <a routerLink="/projets" class="btn btn--accent btn--lg">Voir nos projets</a>
          <a routerLink="/activites" class="btn btn--outline-light btn--lg">Agenda des activités</a>
        </div>
      </div>
    </section>
  `,
})
export class MissionsPage {
  protected readonly missions = signal<Mission[] | null>(null);

  constructor() {
    inject(SeoService).set('Nos missions', "Les axes d'intervention de l'ACJM : changement de comportements, autonomisation, jeunes femmes et enfants, environnement.");
    inject(ApiService).get<Mission[]>('/public/missions').subscribe({
      next: (m) => this.missions.set(m),
      error: () => this.missions.set([]),
    });
  }
}
