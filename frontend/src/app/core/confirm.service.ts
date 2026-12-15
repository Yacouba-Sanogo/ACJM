import { Injectable, signal } from '@angular/core';

export interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string;
  danger: boolean;
  resolve: (ok: boolean) => void;
}

/** Confirmation explicite avant toute action destructive (§10.2). */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly current = signal<ConfirmRequest | null>(null);

  ask(title: string, message: string, confirmLabel = 'Confirmer', danger = true): Promise<boolean> {
    return new Promise((resolve) => {
      this.current.set({ title, message, confirmLabel, danger, resolve });
    });
  }

  answer(ok: boolean): void {
    const c = this.current();
    this.current.set(null);
    c?.resolve(ok);
  }
}
