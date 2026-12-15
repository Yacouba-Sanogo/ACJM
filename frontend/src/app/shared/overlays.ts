import { ChangeDetectionStrategy, Component, HostListener, inject } from '@angular/core';
import { ConfirmService } from '../core/confirm.service';
import { ToastService } from '../core/toast.service';
import { Icon } from './icon';

@Component({
  selector: 'app-toasts',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toasts" aria-live="polite" aria-atomic="false">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class]="'toast toast--' + t.type" role="status">
          <app-icon [name]="t.type === 'success' ? 'check-circle' : t.type === 'error' ? 'alert' : 'info'" />
          <span>{{ t.message }}</span>
          <button type="button" (click)="toast.dismiss(t.id)" aria-label="Fermer"><app-icon name="x" [size]="16" /></button>
        </div>
      }
    </div>
  `,
})
export class Toasts {
  protected readonly toast = inject(ToastService);
}

@Component({
  selector: 'app-confirm-dialog',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (confirm.current(); as c) {
      <div class="modal-backdrop" (click)="confirm.answer(false)"></div>
      <div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-msg">
        <div class="modal__icon" [class.modal__icon--danger]="c.danger"><app-icon [name]="c.danger ? 'alert' : 'info'" [size]="24" /></div>
        <h2 id="confirm-title" class="modal__title">{{ c.title }}</h2>
        <p id="confirm-msg" class="modal__text">{{ c.message }}</p>
        <div class="modal__actions">
          <button type="button" class="btn btn--ghost" (click)="confirm.answer(false)">Annuler</button>
          <button type="button" class="btn" [class.btn--danger]="c.danger" [class.btn--primary]="!c.danger" (click)="confirm.answer(true)" autofocus>{{ c.confirmLabel }}</button>
        </div>
      </div>
    }
  `,
})
export class ConfirmDialog {
  protected readonly confirm = inject(ConfirmService);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.confirm.current()) this.confirm.answer(false);
  }
}
