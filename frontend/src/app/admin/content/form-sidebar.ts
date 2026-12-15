import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ContentStatus } from '../../core/models';
import { Icon } from '../../shared/icon';
import { StatusBadge } from '../../shared/status-badge';

/** Panneau de publication commun aux formulaires de contenu. */
@Component({
  selector: 'app-publish-panel',
  imports: [Icon, StatusBadge, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="panel publish-panel">
      <h2 class="panel__title">Publication</h2>
      <dl class="meta-list">
        <div><dt>Statut</dt><dd>@if (status()) { <app-status-badge [status]="status()!" /> } @else { <span class="text-muted">Nouveau</span> }</dd></div>
        @if (publishedAt()) {
          <div><dt>Publié le</dt><dd>{{ publishedAt() | date: 'd MMM y, HH:mm' }}</dd></div>
        }
        @if (updatedAt()) {
          <div><dt>Modifié le</dt><dd>{{ updatedAt() | date: 'd MMM y, HH:mm' }}</dd></div>
        }
        @if (author()) {
          <div><dt>Auteur</dt><dd>{{ author() }}</dd></div>
        }
      </dl>
      <div class="stack">
        <button type="button" class="btn btn--primary btn--block" [disabled]="saving()" (click)="save.emit('PUBLISHED')">
          <app-icon name="send" [size]="17" /> {{ status() === 'PUBLISHED' ? 'Mettre à jour' : 'Publier' }}
        </button>
        <button type="button" class="btn btn--ghost btn--block" [disabled]="saving()" (click)="save.emit('DRAFT')">
          <app-icon name="file" [size]="17" /> {{ status() === 'PUBLISHED' ? 'Repasser en brouillon' : 'Enregistrer le brouillon' }}
        </button>
        @if (status() && status() !== 'ARCHIVED') {
          <button type="button" class="btn btn--ghost btn--block btn--sm" [disabled]="saving()" (click)="save.emit('ARCHIVED')">
            <app-icon name="archive" [size]="16" /> Archiver
          </button>
        }
        @if (status() === 'PUBLISHED' && publicLink()) {
          <a [href]="publicLink()" target="_blank" class="link-arrow">Voir sur le site <app-icon name="external" [size]="15" /></a>
        }
      </div>
    </div>
  `,
})
export class PublishPanel {
  readonly status = input<ContentStatus | null>(null);
  readonly publishedAt = input<string | null | undefined>(null);
  readonly updatedAt = input<string | null | undefined>(null);
  readonly author = input<string | null | undefined>(null);
  readonly saving = input(false);
  readonly publicLink = input<string | null>(null);
  readonly save = output<ContentStatus>();
}
