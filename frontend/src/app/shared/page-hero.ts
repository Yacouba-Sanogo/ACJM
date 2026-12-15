import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface Crumb {
  label: string;
  link?: string;
}

@Component({
  selector: 'app-page-hero',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page-hero">
      <div class="page-hero__pattern" aria-hidden="true"></div>
      <div class="container page-hero__inner">
        <nav class="breadcrumb" aria-label="Fil d'Ariane">
          <a routerLink="/">Accueil</a>
          @for (c of crumbs(); track c.label) {
            <span aria-hidden="true">/</span>
            @if (c.link) {
              <a [routerLink]="c.link">{{ c.label }}</a>
            } @else {
              <span aria-current="page">{{ c.label }}</span>
            }
          }
        </nav>
        @if (eyebrow()) {
          <p class="eyebrow eyebrow--light">{{ eyebrow() }}</p>
        }
        <h1>{{ title() }}</h1>
        @if (subtitle()) {
          <p class="page-hero__subtitle">{{ subtitle() }}</p>
        }
        <ng-content />
      </div>
      <div class="flag-stripe" aria-hidden="true"><span></span><span></span><span></span></div>
    </section>
  `,
})
export class PageHero {
  readonly title = input.required<string>();
  readonly subtitle = input<string | null | undefined>(null);
  readonly eyebrow = input<string | null>(null);
  readonly crumbs = input<Crumb[]>([]);
}
