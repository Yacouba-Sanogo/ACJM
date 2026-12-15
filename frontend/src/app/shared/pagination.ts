import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { Icon } from './icon';

@Component({
  selector: 'app-pagination',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (totalPages() > 1) {
      <nav class="pagination" aria-label="Pagination">
        <button type="button" class="pagination__btn" [disabled]="page() === 0" (click)="go(page() - 1)" aria-label="Page précédente">
          <app-icon name="chevron-left" [size]="18" />
        </button>
        @for (p of pages(); track $index) {
          @if (p === -1) {
            <span class="pagination__dots">…</span>
          } @else {
            <button type="button" class="pagination__btn" [class.is-active]="p === page()" (click)="go(p)"
                    [attr.aria-current]="p === page() ? 'page' : null">{{ p + 1 }}</button>
          }
        }
        <button type="button" class="pagination__btn" [disabled]="page() >= totalPages() - 1" (click)="go(page() + 1)" aria-label="Page suivante">
          <app-icon name="chevron-right" [size]="18" />
        </button>
      </nav>
    }
  `,
})
export class Pagination {
  readonly page = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly pageChange = output<number>();

  protected readonly pages = computed(() => {
    const total = this.totalPages();
    const current = this.page();
    const result: number[] = [];
    for (let i = 0; i < total; i++) {
      if (i === 0 || i === total - 1 || Math.abs(i - current) <= 1) result.push(i);
      else if (result[result.length - 1] !== -1) result.push(-1);
    }
    return result;
  });

  go(p: number): void {
    if (p >= 0 && p < this.totalPages() && p !== this.page()) this.pageChange.emit(p);
  }
}
