import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../core/seo.service';
import { SettingsService } from '../../core/settings.service';
import { PageHero } from '../../shared/page-hero';

/** Notice de confidentialité — à valider par l'ACJM selon le cadre applicable au Mali (§11). */
@Component({
  selector: 'app-privacy',
  imports: [PageHero, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero title="Notice de confidentialité" [crumbs]="[{ label: 'Confidentialité' }]" />
    <section class="section">
      <div class="container container--narrow prose">
        <p class="lead">L'ACJM attache une grande importance à la protection des données personnelles qui lui sont confiées.</p>
        <h2>Responsable du traitement</h2>
        <p>Association pour le Changement de Comportements de la Jeunesse Malienne (ACJM), {{ settings.get('contact.address', 'Bamako, Mali') }}.</p>
        <h2>Données collectées</h2>
        <ul>
          <li><strong>Formulaire de contact</strong> : nom, e-mail, téléphone (facultatif), sujet et message.</li>
          <li><strong>Demande d'adhésion</strong> : nom complet, e-mail, téléphone, localité, occupation (facultatif) et motivation.</li>
        </ul>
        <p>Nous ne collectons que les données strictement nécessaires au traitement de votre demande.</p>
        <h2>Finalités</h2>
        <p>Vos données servent uniquement à répondre à vos messages et à examiner vos demandes d'adhésion. Elles ne sont ni vendues ni cédées à des tiers.</p>
        <h2>Accès et durée de conservation</h2>
        <p>Seuls les responsables habilités de l'ACJM accèdent à ces données via un espace d'administration sécurisé.
          Elles sont conservées pendant une durée maximale de {{ settings.get('privacy.retentionMonths', '24') }} mois après le dernier échange, puis supprimées.</p>
        <h2>Sécurité</h2>
        <p>Le site utilise une connexion chiffrée (HTTPS). Les accès d'administration sont protégés par mot de passe et des droits restreints.</p>
        <h2>Vos droits</h2>
        <p>Vous pouvez demander l'accès, la rectification ou la suppression de vos données en nous écrivant via la <a routerLink="/contact">page Contact</a>.</p>
        <h2>Cookies</h2>
        <p>Ce site n'utilise pas de cookies publicitaires ni de traceurs tiers. Un stockage technique de session est utilisé uniquement pour l'espace d'administration.</p>
      </div>
    </section>
  `,
})
export class PrivacyPage {
  protected readonly settings = inject(SettingsService);
  constructor() {
    inject(SeoService).set('Notice de confidentialité', "Comment l'ACJM collecte, utilise et protège vos données personnelles.");
  }
}

@Component({
  selector: 'app-legal',
  imports: [PageHero],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero title="Mentions légales" [crumbs]="[{ label: 'Mentions légales' }]" />
    <section class="section">
      <div class="container container--narrow prose">
        <h2>Éditeur du site</h2>
        <p>Association pour le Changement de Comportements de la Jeunesse Malienne (ACJM), association créée le 5 septembre 2011.<br />
          Adresse : {{ settings.get('contact.address', 'Bamako, Mali') }}
          @if (settings.get('contact.email'); as email) { <br />E-mail : {{ email }} }
          @if (settings.get('contact.phone'); as phone) { <br />Téléphone : {{ phone }} }
        </p>
        <h2>Hébergement</h2>
        <p>Le site est hébergé par Render Services, Inc. (render.com).</p>
        <h2>Propriété intellectuelle</h2>
        <p>Le logo, les textes et les visuels de ce site sont la propriété de l'ACJM ou utilisés avec autorisation. Toute reproduction sans accord préalable est interdite.</p>
        <h2>Droit à l'image</h2>
        <p>Les photographies publiées le sont avec l'accord des personnes concernées. Une vigilance particulière est accordée aux images de mineurs.
          Pour toute demande de retrait, contactez-nous.</p>
      </div>
    </section>
  `,
})
export class LegalPage {
  protected readonly settings = inject(SettingsService);
  constructor() {
    inject(SeoService).set('Mentions légales');
  }
}
