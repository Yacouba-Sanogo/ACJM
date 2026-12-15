import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ConfirmService } from '../../core/confirm.service';
import { apiError } from '../../core/errors';
import { AdminBase, Category, ContentStatus, Page } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { Icon } from '../../shared/icon';
import { Pagination } from '../../shared/pagination';
import { StatusBadge } from '../../shared/status-badge';
import { EmptyState, Loader } from '../../shared/states';
import { AdminHeader } from '../shared/admin-header';

type Kind = 'articles' | 'projects' | 'activities';

const META: Record<Kind, { title: string; singular: string; route: string; icon: string; publicRoute: string }> = {
  articles: { title: 'Articles', singular: 'un article', route: '/admin/articles', icon: 'newspaper', publicRoute: '/actualites' },
  projects: { title: 'Projets', singular: 'un projet', route: '/admin/projets', icon: 'folder', publicRoute: '/projets' },
  activities: { title: 'Activités', singular: 'une activité', route: '/admin/activites', icon: 'calendar', publicRoute: '/activites' },
};

@Component({
  selector: 'app-content-list',
  imports: [RouterLink, FormsModule, DatePipe, Icon, StatusBadge, Pagination, Loader, EmptyState, AdminHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header [title]="meta().title" [subtitle]="'Créez, publiez et archivez ' + meta().title.toLowerCase() + '.'">
      <a [routerLink]="[meta().route, 'nouveau']" class="btn btn--primary"><app-icon name="plus" [size]="18" /> Ajouter {{ meta().singular }}</a>
    </app-admin-header>

    <div class="panel">
      <div class="filters">
        <div class="search">
          <app-icon name="search" [size]="18" />
          <input class="input" type="search" placeholder="Rechercher par titre…" [(ngModel)]="q" (ngModelChange)="debounce()" aria-label="Rechercher" />
        </div>
        <select class="select" [(ngModel)]="status" (ngModelChange)="load(0)" aria-label="Statut">
          <option [ngValue]="null">Tous les statuts</option>
          <option value="DRAFT">Brouillons</option>
          <option value="PUBLISHED">Publiés</option>
          <option value="ARCHIVED">Archivés</option>
        </select>
        @if (kind() === 'articles') {
          <select class="select" [(ngModel)]="categoryId" (ngModelChange)="load(0)" aria-label="Catégorie">
            <option [ngValue]="null">Toutes les catégories</option>
            @for (c of categories(); track c.id) {
              <option [value]="c.id">{{ c.name }}</option>
            }
          </select>
        }
        @if (kind() === 'projects') {
          <select class="select" [(ngModel)]="phase" (ngModelChange)="load(0)" aria-label="État du projet">
            <option [ngValue]="null">Tous les états</option>
            <option value="PLANNED">À venir</option>
            <option value="ONGOING">En cours</option>
            <option value="COMPLETED">Terminés</option>
          </select>
        }
        <input class="input" type="date" [(ngModel)]="from" (ngModelChange)="load(0)" aria-label="Depuis le" title="Depuis le" />
        <input class="input" type="date" [(ngModel)]="to" (ngModelChange)="load(0)" aria-label="Jusqu'au" title="Jusqu'au" />
      </div>

      @if (page(); as p) {
        @if (p.content.length) {
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>Titre</th>
                  <th>Statut</th>
                  <th>{{ kind() === 'activities' ? 'Date' : 'Mis à jour' }}</th>
                  <th class="hide-sm">Auteur</th>
                  <th class="table__actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (item of p.content; track item.id) {
                  <tr>
                    <td>
                      <a [routerLink]="[meta().route, item.id]" class="table__title">{{ item.title }}</a>
                      <small class="table__sub">/{{ item.slug }}</small>
                    </td>
                    <td><app-status-badge [status]="item.status" /></td>
                    <td>{{ ($any(item).eventDate || item.updatedAt) | date: 'd MMM y' }}</td>
                    <td class="hide-sm">{{ item.authorName || '—' }}</td>
                    <td class="table__actions">
                      <a [routerLink]="[meta().route, item.id]" class="icon-btn" title="Modifier" aria-label="Modifier"><app-icon name="edit" [size]="16" /></a>
                      @if (item.status === 'PUBLISHED') {
                        <a [routerLink]="[meta().publicRoute, item.slug]" target="_blank" class="icon-btn" title="Voir sur le site" aria-label="Voir sur le site"><app-icon name="eye" [size]="16" /></a>
                        <button type="button" class="icon-btn" title="Dépublier" aria-label="Dépublier" (click)="setStatus(item, 'unpublish')"><app-icon name="eye-off" [size]="16" /></button>
                      } @else {
                        <button type="button" class="icon-btn icon-btn--green" title="Publier" aria-label="Publier" (click)="setStatus(item, 'publish')"><app-icon name="send" [size]="16" /></button>
                      }
                      @if (item.status !== 'ARCHIVED') {
                        <button type="button" class="icon-btn" title="Archiver" aria-label="Archiver" (click)="setStatus(item, 'archive')"><app-icon name="archive" [size]="16" /></button>
                      }
                      @if (auth.isAdmin()) {
                        <button type="button" class="icon-btn icon-btn--danger" title="Supprimer" aria-label="Supprimer" (click)="remove(item)"><app-icon name="trash" [size]="16" /></button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <div class="table-foot">
            <span class="text-muted">{{ p.totalElements }} élément(s)</span>
            <app-pagination [page]="p.page" [totalPages]="p.totalPages" (pageChange)="load($event)" />
          </div>
        } @else {
          <app-empty-state [icon]="meta().icon" title="Aucun élément" text="Aucun contenu ne correspond à vos critères.">
            <a [routerLink]="[meta().route, 'nouveau']" class="btn btn--primary btn--sm mt-1">Créer {{ meta().singular }}</a>
          </app-empty-state>
        }
      } @else {
        <app-loader />
      }
    </div>
  `,
})
export class ContentListPage {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  protected readonly auth = inject(AuthService);

  readonly kind = input.required<Kind>();
  protected readonly meta = computed(() => META[this.kind()]);
  protected readonly page = signal<Page<AdminBase> | null>(null);
  protected readonly categories = signal<Category[]>([]);

  protected q = '';
  protected status: ContentStatus | null = null;
  protected categoryId: string | null = null;
  protected phase: string | null = null;
  protected from = '';
  protected to = '';
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    effect(() => {
      const k = this.kind();
      this.page.set(null);
      if (k === 'articles') this.api.get<Category[]>('/admin/categories').subscribe((c) => this.categories.set(c));
      this.load(0);
    });
  }

  load(page: number): void {
    this.api
      .get<Page<AdminBase>>(`/admin/${this.kind()}`, {
        q: this.q, status: this.status, categoryId: this.categoryId, phase: this.phase, from: this.from, to: this.to, page, size: 15,
      })
      .subscribe({ next: (p) => this.page.set(p), error: (e) => this.toast.error(apiError(e).message) });
  }

  debounce(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.load(0), 300);
  }

  async setStatus(item: AdminBase, action: 'publish' | 'unpublish' | 'archive'): Promise<void> {
    if (action === 'archive' && !(await this.confirm.ask('Archiver ce contenu ?', `« ${item.title} » ne sera plus visible sur le site public.`, 'Archiver', false))) return;
    this.api.patch(`/admin/${this.kind()}/${item.id}/${action}`).subscribe({
      next: () => {
        this.toast.success(action === 'publish' ? 'Contenu publié.' : action === 'archive' ? 'Contenu archivé.' : 'Contenu repassé en brouillon.');
        this.load(this.page()?.page ?? 0);
      },
      error: (e) => this.toast.error(apiError(e).message),
    });
  }

  async remove(item: AdminBase): Promise<void> {
    const ok = await this.confirm.ask('Supprimer définitivement ?', `« ${item.title} » sera supprimé. Cette action est irréversible. Préférez l'archivage pour conserver l'historique.`, 'Supprimer');
    if (!ok) return;
    this.api.delete(`/admin/${this.kind()}/${item.id}`).subscribe({
      next: () => {
        this.toast.success('Contenu supprimé.');
        this.load(0);
      },
      error: (e) => this.toast.error(apiError(e).message),
    });
  }
}
