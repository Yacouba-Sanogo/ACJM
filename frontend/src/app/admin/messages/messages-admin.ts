import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ConfirmService } from '../../core/confirm.service';
import { apiError } from '../../core/errors';
import { MESSAGE_STATUS } from '../../core/labels';
import { ContactMessage, MessageStatus, Page } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { Icon } from '../../shared/icon';
import { Pagination } from '../../shared/pagination';
import { EmptyState, Loader } from '../../shared/states';
import { StatusBadge } from '../../shared/status-badge';
import { AdminHeader } from '../shared/admin-header';

@Component({
  selector: 'app-messages-admin',
  imports: [FormsModule, DatePipe, AdminHeader, Icon, Pagination, Loader, EmptyState, StatusBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header title="Messages" subtitle="Messages reçus via le formulaire de contact." />
    <div class="split-view" [class.has-detail]="selected()">
      <div class="panel">
        <div class="filters">
          <div class="search">
            <app-icon name="search" [size]="18" />
            <input class="input" type="search" placeholder="Nom, e-mail, objet, référence…" [(ngModel)]="q" (ngModelChange)="load(0)" aria-label="Rechercher" />
          </div>
          <select class="select" [(ngModel)]="status" (ngModelChange)="load(0)" aria-label="Statut">
            <option value="">Tous les statuts</option>
            @for (s of statuses; track s[0]) { <option [value]="s[0]">{{ s[1] }}</option> }
          </select>
        </div>
        @if (page(); as p) {
          @if (p.content.length) {
            <ul class="inbox">
              @for (m of p.content; track m.id) {
                <li>
                  <button type="button" class="inbox__item" [class.is-active]="selected()?.id === m.id" [class.is-new]="m.status === 'NEW'" (click)="open(m)">
                    <span class="inbox__top"><strong>{{ m.name }}</strong><small>{{ m.createdAt | date: 'd MMM, HH:mm' }}</small></span>
                    <span class="inbox__subject">{{ m.subject }}</span>
                    <span class="inbox__bottom"><small class="text-muted">{{ m.reference }}</small><app-status-badge [status]="m.status" /></span>
                  </button>
                </li>
              }
            </ul>
            <div class="table-foot">
              <span class="text-muted">{{ p.totalElements }} message(s)</span>
              <app-pagination [page]="p.page" [totalPages]="p.totalPages" (pageChange)="load($event)" />
            </div>
          } @else {
            <app-empty-state icon="inbox" title="Aucun message" text="Les messages du formulaire de contact apparaîtront ici." />
          }
        } @else { <app-loader /> }
      </div>

      @if (selected(); as m) {
        <div class="panel detail-panel">
          <div class="row row--between">
            <div>
              <span class="text-muted">{{ m.reference }}</span>
              <h2 class="panel__title mb-0">{{ m.subject }}</h2>
            </div>
            <button type="button" class="icon-btn" aria-label="Fermer" (click)="selected.set(null)"><app-icon name="x" [size]="16" /></button>
          </div>
          <dl class="meta-list">
            <div><dt>De</dt><dd>{{ m.name }}</dd></div>
            <div><dt>E-mail</dt><dd><a [href]="'mailto:' + m.email + '?subject=' + encode('Re: ' + m.subject + ' [' + m.reference + ']')">{{ m.email }}</a></dd></div>
            @if (m.phone) { <div><dt>Téléphone</dt><dd><a [href]="'tel:' + m.phone">{{ m.phone }}</a></dd></div> }
            <div><dt>Reçu le</dt><dd>{{ m.createdAt | date: "d MMMM y 'à' HH:mm" }}</dd></div>
            @if (m.processedBy) { <div><dt>Traité par</dt><dd>{{ m.processedBy }} — {{ m.processedAt | date: 'd MMM y' }}</dd></div> }
          </dl>
          <div class="message-body">{{ m.message }}</div>
          <div class="field">
            <label for="msg-status">Statut</label>
            <select id="msg-status" class="select" [(ngModel)]="editStatus">
              @for (s of statuses; track s[0]) { <option [value]="s[0]">{{ s[1] }}</option> }
            </select>
          </div>
          <div class="field">
            <label for="msg-note">Note interne <span class="text-muted">(non visible par l'expéditeur)</span></label>
            <textarea id="msg-note" class="textarea" rows="3" [(ngModel)]="editNote"></textarea>
          </div>
          <div class="row">
            <button type="button" class="btn btn--primary" (click)="save(m)"><app-icon name="check" [size]="17" /> Enregistrer</button>
            <a class="btn btn--outline" [href]="'mailto:' + m.email + '?subject=' + encode('Re: ' + m.subject + ' [' + m.reference + ']')"><app-icon name="mail" [size]="17" /> Répondre</a>
            @if (auth.isAdmin()) {
              <button type="button" class="btn btn--ghost" (click)="remove(m)"><app-icon name="trash" [size]="16" /> Supprimer</button>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class MessagesAdminPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  protected readonly auth = inject(AuthService);
  protected readonly statuses = Object.entries(MESSAGE_STATUS) as [MessageStatus, string][];
  protected readonly page = signal<Page<ContactMessage> | null>(null);
  protected readonly selected = signal<ContactMessage | null>(null);
  protected q = '';
  protected status = '';
  protected editStatus: MessageStatus = 'NEW';
  protected editNote = '';

  ngOnInit(): void { this.load(0); }

  protected encode(v: string): string { return encodeURIComponent(v); }

  load(page: number): void {
    this.api.get<Page<ContactMessage>>('/admin/contact-messages', { q: this.q, status: this.status, page, size: 20 }).subscribe({
      next: (p) => this.page.set(p),
      error: (e) => this.toast.error(apiError(e).message),
    });
  }

  open(m: ContactMessage): void {
    this.selected.set(m);
    this.editStatus = m.status;
    this.editNote = m.internalNote ?? '';
    if (m.status === 'NEW') {
      this.editStatus = 'IN_PROGRESS';
    }
  }

  save(m: ContactMessage): void {
    this.api.patch<ContactMessage>(`/admin/contact-messages/${m.id}`, { status: this.editStatus, internalNote: this.editNote }).subscribe({
      next: (updated) => {
        this.selected.set(updated);
        this.toast.success('Message mis à jour.');
        this.load(this.page()?.page ?? 0);
      },
      error: (e) => this.toast.error(apiError(e).message),
    });
  }

  async remove(m: ContactMessage): Promise<void> {
    if (!(await this.confirm.ask('Supprimer le message', `Le message ${m.reference} sera définitivement supprimé.`, 'Supprimer'))) return;
    this.api.delete(`/admin/contact-messages/${m.id}`).subscribe({
      next: () => { this.selected.set(null); this.toast.success('Message supprimé.'); this.load(this.page()?.page ?? 0); },
      error: (e) => this.toast.error(apiError(e).message),
    });
  }
}
