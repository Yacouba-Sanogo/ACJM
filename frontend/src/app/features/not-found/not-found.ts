import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../core/seo.service';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="section not-found">
      <div class="container text-center">
        <p class="not-found__code">404</p>
        <h1>Page introuvable</h1>
        <p class="lead">La page que vous recherchez n'existe pas ou a été déplacée.</p>
        <div class="row" style="justify-content:center">
          <a routerLink="/" class="btn btn--primary"><app-icon name="home" [size]="18" /> Retour à l'accueil</a>
          <a routerLink="/contact" class="btn btn--ghost">Nous contacter</a>
        </div>
      </div>
    </section>
  `,
})
export class NotFoundPage {
  constructor() {
    inject(SeoService).set('Page introuvable');
  }
}
