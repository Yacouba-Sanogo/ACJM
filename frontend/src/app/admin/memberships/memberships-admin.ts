import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { ConfirmService } from '../../core/confirm.service';
import { apiError } from '../../core/errors';
import { MEMBERSHIP_STATUS } from '../../core/labels';
import { MembershipRequest, MembershipStatus, Page } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { Icon } from '../../shared/icon';
import { Pagination } from '../../shared/pagination';
import { StatusLabelPipe } from '../../shared/pipes';
import { EmptyState, Loader } from '../../shared/states';
import { StatusBadge } from '../../shared/status-badge';
import { AdminHeader } from '../shared/admin-header';

@Component({
  selector: 'app-memberships-admin',
  imports: [FormsModule, DatePipe, AdminHeader, Icon, Pagination, Loader, EmptyState, StatusBadge, StatusLabelPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header title="Demandes d'adhésion" subtitle="Examinez chaque demande et consignez la décision. L'historique est conservé." />
    <div class="split-view" [class.has-detail]="selected()">
      <div class="panel">
        <div class="filters">
          <div class="search">
            <app-icon name="search" [size]="18" />
            <input class="input" type="search" placeholder="Nom, e-mail, localité, référence…" [(ngModel)]="q" (ngModelChange)="load(0)" aria-label="Rechercher" />
          </div>
          <select class="select" [(ngModel)]="status" (ngModelChange)="load(0)" aria-label="Statut">
            <option value="">Tous les statuts</option>
            @for (s of statuses; track s[0]) { <option [value]="s[0]">{{ s[1] }}</option> }
          </select>
        </div>
        @if (page(); as p) {
          @if (p.content.length) {
            <ul class="inbox">
              @for (r of p.content; track r.id) {
                <li>
                  <button type="button" class="inbox__item" [class.is-active]="selected()?.id === r.id" [class.is-new]="r.status === 'PENDING'" (click)="open(r)">
                    <span class="inbox__top"><strong>{{ r.fullName }}</strong><small>{{ r.submittedAt | date: 'd MMM y' }}</small></span>
                    <span class="inbox__subject">{{ r.location }}@if (r.occupation) { · {{ r.occupation }} }</span>
                    <span class="inbox__bottom"><small class="text-muted">{{ r.reference }}</small><app-status-badge [status]="r.status" /></span>
                  </button>
                </li>
              }
            </ul>
            <div class="table-foot">
              <span class="text-muted">{{ p.totalElements }} demande(s)</span>
              <app-pagination [page]="p.page" [totalPages]="p.totalPages" (pageChange)="load($event)" />
            </div>
          } @else {
            <app-empty-state icon="user-plus" title="Aucune demande" text="Les demandes envoyées depuis la page Adhésion apparaîtront ici." />
          }
        } @else { <app-loader /> }
      </div>

      @if (selected(); as r) {
        <div class="panel detail-panel">
          <div class="row row--between">
            <div>
              <span class="text-muted">{{ r.reference }}</span>
              <h2 class="panel__title mb-0">{{ r.fullName }}</h2>
            </div>
            <button type="button" class="icon-btn" aria-label="Fermer" (click)="selected.set(null)"><app-icon name="x" [size]="16" /></button>
          </div>
          <div><app-status-badge [status]="r.status" /></div>
          <dl class="meta-list">
            <div><dt>E-mail</dt><dd><a [href]="'mailto:' + r.email">{{ r.email }}</a></dd></div>
            <div><dt>Téléphone</dt><dd><a [href]="'tel:' + r.phone">{{ r.phone }}</a></dd></div>
            <div><dt>Localité</dt><dd>{{ r.location }}</dd></div>
            @if (r.occupation) { <div><dt>Profession</dt><dd>{{ r.occupation }}</dd></div> }
            <div><dt>Envoyée le</dt><dd>{{ r.submittedAt | date: "d MMMM y 'à' HH:mm" }}</dd></div>
            <div><dt>Consentement</dt><dd>{{ r.consentAt | date: "d MMM y 'à' HH:mm" }}</dd></div>
          </dl>
          <h3 class="h-small">Motivation</h3>
          <div class="message-body">{{ r.motivation }}</div>

          <h3 class="h-small">Décision</h3>
          <div class="decision" role="radiogroup" aria-label="Décision">
            <label class="decision__opt decision__opt--green"><input type="radio" name="decision" value="ACCEPTED" [(ngModel)]="decision" /> <span><app-icon name="check-circle" [size]="17" /> Accepter</span></label>
            <label class="decision__opt decision__opt--yellow"><input type="radio" name="decision" value="COMPLEMENT_REQUIRED" [(ngModel)]="decision" /> <span><app-icon name="info" [size]="17" /> Demander un complément</span></label>
            <label class="decision__opt decision__opt--red"><input type="radio" name="decision" value="REJECTED" [(ngModel)]="decision" /> <span><app-icon name="x" [size]="17" /> Refuser</span></label>
          </div>
          <div class="field">
            <label for="ms-note">Note interne</label>
            <textarea id="ms-note" class="textarea" rows="3" [(ngModel)]="note" placeholder="Motif, éléments demandés, suite donnée…"></textarea>
          </div>
          <div class="row">
            <button type="button" class="btn btn--primary" [disabled]="!decision" (click)="decide(r)"><app-icon name="check" [size]="17" /> Enregistrer la décision</button>
            <button type="button" class="btn btn--ghost" (click)="remove(r)"><app-icon name="trash" [size]="16" /> Supprimer</button>
          </div>

          @if (r.history.length) {
            <h3 class="h-small">Historique</h3>
            <ol class="feed">
              @for (h of r.history; track $index) {
                <li>
                  <span class="feed__dot"></span>
                  <div>
                    <strong>{{ h.toStatus | statusLabel }}</strong>
                    <small class="text-muted"> — {{ h.createdAt | date: "d MMM y, HH:mm" }}@if (h.actorName) { · {{ h.actorName }} }</small>
                    @if (h.note) { <p class="mt-0">{{ h.note }}</p> }
                  </div>
                </li>
              }
            </ol>
          }
        </div>
      }
    </div>
  `,
})
export class MembershipsAdminPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  protected readonly statuses = Object.entries(MEMBERSHIP_STATUS) as [MembershipStatus, string][];
  protected readonly page = signal<Page<MembershipRequest> | null>(null);
  protected readonly selected = signal<MembershipRequest | null>(null);
  protected q = '';
  protected status = '';
  protected decision: MembershipStatus | '' = '';
  protected note = '';

  ngOnInit(): void { this.load(0); }

  load(page: number): void {
    this.api.get<Page<MembershipRequest>>('/admin/membership-requests', { q: this.q, status: this.status, page, size: 20 }).subscribe({
      next: (p) => this.page.set(p),
      error: (e) => this.toast.error(apiError(e).message),
    });
  }

  open(r: MembershipRequest): void {
    this.decision = r.status === 'PENDING' ? '' : r.status;
    this.note = r.internalNote ?? '';
    this.api.get<MembershipRequest>(`/admin/membership-requests/${r.id}`).subscribe({
      next: (full) => this.selected.set(full),
      error: (e) => this.toast.error(apiError(e).message),
    });
  }

  decide(r: MembershipRequest): void {
    if (!this.decision) return;
    this.api.patch<MembershipRequest>(`/admin/membership-requests/${r.id}`, { status: this.decision, internalNote: this.note }).subscribe({
      next: (updated) => {
        this.selected.set(updated);
        this.toast.success('Décision enregistrée.');
        this.load(this.page()?.page ?? 0);
      },
      error: (e) => this.toast.error(apiError(e).message),
    });
  }

  async remove(r: MembershipRequest): Promise<void> {
    if (!(await this.confirm.ask('Supprimer la demande', `La demande ${r.reference} et son historique seront définitivement supprimés.`, 'Supprimer'))) return;
    this.api.delete(`/admin/membership-requests/${r.id}`).subscribe({
      next: () => { this.selected.set(null); this.toast.success('Demande supprimée.'); this.load(this.page()?.page ?? 0); },
      error: (e) => this.toast.error(apiError(e).message),
    });
  }
}
