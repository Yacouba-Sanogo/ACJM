import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ContactMessage, Dashboard, MembershipRequest, Page } from '../../core/models';
import { Icon } from '../../shared/icon';
import { StatusBadge } from '../../shared/status-badge';
import { Loader } from '../../shared/states';
import { AdminHeader } from '../shared/admin-header';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DatePipe, Icon, StatusBadge, Loader, AdminHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header [title]="'Bonjour ' + firstName() + ' 👋'" subtitle="Voici l'état du site de l'ACJM aujourd'hui.">
      <a routerLink="/admin/articles/nouveau" class="btn btn--primary"><app-icon name="plus" [size]="18" /> Nouvel article</a>
    </app-admin-header>

    @if (data(); as d) {
      <div class="stats">
        <a routerLink="/admin/messages" class="stat stat--blue">
          <span class="stat__icon"><app-icon name="inbox" [size]="22" /></span>
          <span class="stat__value">{{ d.newMessages }}</span>
          <span class="stat__label">Message{{ d.newMessages > 1 ? 's' : '' }} non traité{{ d.newMessages > 1 ? 's' : '' }}</span>
        </a>
        @if (auth.isAdmin()) {
          <a routerLink="/admin/adhesions" class="stat stat--yellow">
            <span class="stat__icon"><app-icon name="user-plus" [size]="22" /></span>
            <span class="stat__value">{{ d.pendingMemberships }}</span>
            <span class="stat__label">Adhésion{{ (d.pendingMemberships ?? 0) > 1 ? 's' : '' }} en attente</span>
          </a>
        }
        <a routerLink="/admin/projets" class="stat stat--green">
          <span class="stat__icon"><app-icon name="folder" [size]="22" /></span>
          <span class="stat__value">{{ d.projects.published }}</span>
          <span class="stat__label">Projets publiés</span>
        </a>
        <a routerLink="/admin/articles" class="stat stat--red">
          <span class="stat__icon"><app-icon name="newspaper" [size]="22" /></span>
          <span class="stat__value">{{ d.articles.published }}</span>
          <span class="stat__label">Articles publiés</span>
        </a>
      </div>

      <div class="dash-grid">
        <section class="panel">
          <div class="panel__head"><h2>Contenus</h2></div>
          <table class="table table--compact">
            <thead><tr><th>Type</th><th>Publiés</th><th>Brouillons</th><th>Archivés</th></tr></thead>
            <tbody>
              <tr><td><a routerLink="/admin/articles">Articles</a></td><td>{{ d.articles.published }}</td><td>{{ d.articles.draft }}</td><td>{{ d.articles.archived }}</td></tr>
              <tr><td><a routerLink="/admin/projets">Projets</a></td><td>{{ d.projects.published }}</td><td>{{ d.projects.draft }}</td><td>{{ d.projects.archived }}</td></tr>
              <tr><td><a routerLink="/admin/activites">Activités</a></td><td>{{ d.activities.published }}</td><td>{{ d.activities.draft }}</td><td>{{ d.activities.archived }}</td></tr>
            </tbody>
          </table>
          <div class="panel__foot">
            <span><app-icon name="handshake" [size]="16" /> {{ d.partners }} partenaire(s) actif(s)</span>
            <span><app-icon name="image" [size]="16" /> {{ d.media }} média(s)</span>
          </div>
        </section>

        <section class="panel">
          <div class="panel__head"><h2>Raccourcis</h2></div>
          <div class="shortcuts">
            <a routerLink="/admin/projets/nouveau"><app-icon name="folder" /> Nouveau projet</a>
            <a routerLink="/admin/activites/nouveau"><app-icon name="calendar" /> Nouvelle activité</a>
            <a routerLink="/admin/medias"><app-icon name="upload" /> Ajouter des photos</a>
            <a routerLink="/admin/partenaires"><app-icon name="handshake" /> Gérer les partenaires</a>
            @if (auth.isAdmin()) {
              <a routerLink="/admin/parametres"><app-icon name="settings" /> Coordonnées du site</a>
              <a routerLink="/admin/utilisateurs"><app-icon name="users" /> Comptes utilisateurs</a>
            }
          </div>
        </section>

        <section class="panel">
          <div class="panel__head"><h2>Derniers messages</h2><a routerLink="/admin/messages" class="link-arrow">Tout voir <app-icon name="arrow-right" [size]="15" /></a></div>
          @if (messages().length) {
            <ul class="feed">
              @for (m of messages(); track m.id) {
                <li>
                  <div><strong>{{ m.subject }}</strong><small>{{ m.name }} · {{ m.createdAt | date: 'd MMM y, HH:mm' }}</small></div>
                  <app-status-badge [status]="m.status" />
                </li>
              }
            </ul>
          } @else {
            <p class="text-muted">Aucun message pour le moment.</p>
          }
        </section>

        @if (auth.isAdmin()) {
          <section class="panel">
            <div class="panel__head"><h2>Dernières demandes d'adhésion</h2><a routerLink="/admin/adhesions" class="link-arrow">Tout voir <app-icon name="arrow-right" [size]="15" /></a></div>
            @if (requests().length) {
              <ul class="feed">
                @for (r of requests(); track r.id) {
                  <li>
                    <div><strong>{{ r.fullName }}</strong><small>{{ r.location }} · {{ r.submittedAt | date: 'd MMM y' }}</small></div>
                    <app-status-badge [status]="r.status" />
                  </li>
                }
              </ul>
            } @else {
              <p class="text-muted">Aucune demande pour le moment.</p>
            }
          </section>
        }
      </div>
    } @else {
      <app-loader />
    }
  `,
})
export class DashboardPage {
  private readonly api = inject(ApiService);
  protected readonly auth = inject(AuthService);
  protected readonly data = signal<Dashboard | null>(null);
  protected readonly messages = signal<ContactMessage[]>([]);
  protected readonly requests = signal<MembershipRequest[]>([]);

  constructor() {
    this.api.get<Dashboard>('/admin/dashboard').subscribe((d) => this.data.set(d));
    this.api.get<Page<ContactMessage>>('/admin/contact-messages', { size: 5 }).subscribe((p) => this.messages.set(p.content));
    if (this.auth.isAdmin()) {
      this.api.get<Page<MembershipRequest>>('/admin/membership-requests', { size: 5 }).subscribe((p) => this.requests.set(p.content));
    }
  }

  protected firstName(): string {
    return (this.auth.user()?.fullName ?? '').split(' ')[0] ?? '';
  }
}
