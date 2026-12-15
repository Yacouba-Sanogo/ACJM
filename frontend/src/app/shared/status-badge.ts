import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { STATUS_TONE } from '../core/labels';
import { StatusLabelPipe } from './pipes';

@Component({
  selector: 'app-status-badge',
  imports: [StatusLabelPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [class]="'badge badge--' + tone()">{{ status() | statusLabel }}</span>`,
})
export class StatusBadge {
  readonly status = input.required<string>();
  protected readonly tone = computed(() => STATUS_TONE[this.status()] ?? 'gray');
}
