import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from './icon';

@Component({
  selector: 'app-empty-state',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="empty-state">
      <span class="empty-state__icon"><app-icon [name]="icon()" [size]="28" /></span>
      <p class="empty-state__title">{{ title() }}</p>
      @if (text()) {
        <p class="empty-state__text">{{ text() }}</p>
      }
      <ng-content />
    </div>
  `,
})
export class EmptyState {
  readonly title = input.required<string>();
  readonly text = input<string | null>(null);
  readonly icon = input<string>('info');
}

@Component({
  selector: 'app-loader',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="loader" role="status"><span class="loader__spinner"></span><span class="sr-only">Chargement…</span></div>`,
})
export class Loader {}

@Component({
  selector: 'app-skeleton-cards',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid grid--3" aria-hidden="true">
      @for (i of items; track i) {
        <div class="card skeleton-card"><div class="skeleton skeleton--cover"></div><div class="card__body">
          <div class="skeleton skeleton--line w-40"></div><div class="skeleton skeleton--line w-90"></div><div class="skeleton skeleton--line w-70"></div>
        </div></div>
      }
    </div>
  `,
})
export class SkeletonCards {
  readonly count = input(3);
  protected get items(): number[] { return Array.from({ length: this.count() }, (_, i) => i); }
}
