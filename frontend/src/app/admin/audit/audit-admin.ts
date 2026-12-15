import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { apiError } from '../../core/errors';
import { AuditLog, Page } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { Icon } from '../../shared/icon';
import { Pagination } from '../../shared/pagination';
import { EmptyState, Loader } from '../../shared/states';
import { AdminHeader } from '../shared/admin-header';

const SPECIAL: Record<string, string> = {
  LOGIN_SUCCESS: 'Connexion', LOGIN_FAILED: 'Échec de connexion', PASSWORD_CHANGED: 'Mot de passe modifié',
  SETTINGS_UPDATED: 'Paramètres modifiés', MEMBERSHIP_DECISION: "Décision d'adhésion", CONTACT_STATUS: 'Message traité',
  MEDIA_UPLOADED: 'Média téléversé', MEDIA_LINKED: 'Vidéo en ligne ajoutée',
};
const ENTITIES: Record<string, string> = {
  ARTICLE: 'Article', PROJECT: 'Projet', ACTIVITY: 'Activité', CATEGORY: 'Catégorie', MISSION: 'Mission', PARTNER: 'Partenaire',
  MEDIA: 'Média', USER: 'Utilisateur', CONTACT: 'Message', MEMBERSHIP: 'Adhésion',
};
const VERBS: Record<string, string> = {
  CREATED: 'créé(e)', UPDATED: 'modifié(e)', DELETED: 'supprimé(e)', PUBLISHED: 'publié(e)', DRAFT: 'dépublié(e)', ARCHIVED: 'archivé(e)',
};

@Component({
  selector: 'app-audit-admin',
  imports: [FormsModule, DatePipe, AdminHeader, Icon, Pagination, Loader, EmptyState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header title="Journal d'activité" subtitle="Traçabilité des actions sensibles effectuées dans le back-office." />
    <div class="panel">
      <div class="filters">
        <div class="search">
          <app-icon name="search" [size]="18" />
          <input class="input" type="search" placeholder="Utilisateur, action, type…" [(ngModel)]="q" (ngModelChange)="load(0)" aria-label="Rechercher" />
        </div>
      </div>
      @if (page(); as p) {
        @if (p.content.length) {
          <div class="table-wrap">
            <table class="table table--compact">
              <thead><tr><th>Date</th><th>Utilisateur</th><th>Action</th><th class="hide-sm">Élément</th><th class="hide-sm">Détails</th></tr></thead>
              <tbody>
                @for (l of p.content; track l.id) {
                  <tr>
                    <td class="nowrap">{{ l.createdAt | date: 'dd/MM/y HH:mm' }}</td>
                    <td>{{ l.userEmail || 'Système' }}</td>
                    <td><span class="badge" [class.badge--red]="l.action.includes('FAILED') || l.action.includes('DELETE')" [class.badge--gray]="!l.action.includes('FAILED') && !l.action.includes('DELETE')">{{ label(l.action) }}</span></td>
                    <td class="hide-sm">{{ l.entityType || '—' }}</td>
                    <td class="hide-sm text-muted small">{{ l.metadata || '' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <div class="table-foot">
            <span class="text-muted">{{ p.totalElements }} entrée(s)</span>
            <app-pagination [page]="p.page" [totalPages]="p.totalPages" (pageChange)="load($event)" />
          </div>
        } @else {
          <app-empty-state icon="history" title="Journal vide" />
        }
      } @else { <app-loader /> }
    </div>
  `,
})
export class AuditAdminPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  protected readonly page = signal<Page<AuditLog> | null>(null);
  protected q = '';

  ngOnInit(): void { this.load(0); }

  protected label(action: string): string {
    if (SPECIAL[action]) return SPECIAL[action];
    const i = action.indexOf('_');
    const entity = ENTITIES[action.slice(0, i)];
    const verb = VERBS[action.slice(i + 1)];
    return entity && verb ? `${entity} ${verb}` : action;
  }

  load(page: number): void {
    this.api.get<Page<AuditLog>>('/admin/audit-logs', { q: this.q, page, size: 30 }).subscribe({
      next: (p) => this.page.set(p),
      error: (e) => this.toast.error(apiError(e).message),
    });
  }
}
