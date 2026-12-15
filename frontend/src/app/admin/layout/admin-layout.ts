import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { Icon } from '../../shared/icon';

interface Item {
  label: string;
  link: string;
  icon: string;
  admin?: boolean;
  exact?: boolean;
}

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="admin" [class.admin--menu]="menuOpen()">
      <aside class="admin__sidebar" aria-label="Menu d'administration">
        <a routerLink="/admin" class="admin__brand">
          <img src="assets/img/logo-acjm.png" alt="" width="40" height="40" />
          <span><strong>ACJM</strong><small>Administration</small></span>
        </a>
        <nav class="admin__nav">
          @for (group of groups(); track group.title) {
            <p class="admin__group">{{ group.title }}</p>
            @for (i of group.items; track i.link) {
              <a [routerLink]="i.link" routerLinkActive="is-active" [routerLinkActiveOptions]="{ exact: !!i.exact }" class="admin__link">
                <app-icon [name]="i.icon" [size]="18" /> {{ i.label }}
              </a>
            }
          }
        </nav>
        <a routerLink="/" target="_blank" class="admin__link admin__link--site"><app-icon name="external" [size]="18" /> Voir le site public</a>
      </aside>
      @if (menuOpen()) {
        <div class="admin__backdrop" (click)="menuOpen.set(false)"></div>
      }
      <div class="admin__main">
        <header class="admin__topbar">
          <button type="button" class="admin__burger" (click)="menuOpen.set(!menuOpen())" aria-label="Menu"><app-icon name="menu" [size]="22" /></button>
          <div class="admin__user">
            <a routerLink="/admin/profil" class="admin__avatar" [title]="auth.user()?.fullName">{{ initials() }}</a>
            <div class="admin__user-info">
              <strong>{{ auth.user()?.fullName }}</strong>
              <small>{{ auth.isAdmin() ? 'Administrateur' : 'Éditeur' }}</small>
            </div>
            <button type="button" class="btn btn--ghost btn--sm" (click)="auth.logout(true, true)"><app-icon name="logout" [size]="16" /> Déconnexion</button>
          </div>
        </header>
        <main class="admin__content" id="contenu">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class AdminLayout {
  protected readonly auth = inject(AuthService);
  protected readonly menuOpen = signal(false);

  private readonly all: { title: string; items: Item[] }[] = [
    { title: 'Pilotage', items: [{ label: 'Tableau de bord', link: '/admin', icon: 'dashboard', exact: true }] },
    {
      title: 'Contenus',
      items: [
        { label: 'Articles', link: '/admin/articles', icon: 'newspaper' },
        { label: 'Projets', link: '/admin/projets', icon: 'folder' },
        { label: 'Activités', link: '/admin/activites', icon: 'calendar' },
        { label: 'Missions', link: '/admin/missions', icon: 'target' },
        { label: 'Partenaires', link: '/admin/partenaires', icon: 'handshake' },
        { label: 'Catégories', link: '/admin/categories', icon: 'tag' },
        { label: 'Médiathèque', link: '/admin/medias', icon: 'image' },
      ],
    },
    {
      title: 'Demandes',
      items: [
        { label: 'Messages', link: '/admin/messages', icon: 'inbox' },
        { label: 'Adhésions', link: '/admin/adhesions', icon: 'user-plus', admin: true },
      ],
    },
    {
      title: 'Administration',
      items: [
        { label: 'Utilisateurs', link: '/admin/utilisateurs', icon: 'users', admin: true },
        { label: 'Paramètres du site', link: '/admin/parametres', icon: 'settings', admin: true },
        { label: 'Journal d’activité', link: '/admin/journal', icon: 'history', admin: true },
      ],
    },
  ];

  protected readonly groups = computed(() => {
    const admin = this.auth.isAdmin();
    return this.all.map((g) => ({ ...g, items: g.items.filter((i) => !i.admin || admin) })).filter((g) => g.items.length);
  });

  protected readonly initials = computed(() =>
    (this.auth.user()?.fullName ?? '?').split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join(''),
  );

  constructor() {
    this.auth.refreshUser();
    inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => this.menuOpen.set(false));
  }
}
