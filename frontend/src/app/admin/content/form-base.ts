import { Directive, inject, signal } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { apiError } from '../../core/errors';
import { ContentStatus, Media } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { applyServerErrors, fieldError } from '../../shared/form-utils';

/** Logique commune aux formulaires d'édition des contenus (articles, projets, activités). */
@Directive()
export abstract class ContentFormBase<T extends { id: string; status: ContentStatus; slug: string }> {
  protected readonly api = inject(ApiService);
  protected readonly toast = inject(ToastService);
  protected readonly router = inject(Router);

  protected abstract readonly form: FormGroup;
  protected abstract readonly endpoint: string;
  protected abstract readonly listRoute: string;

  protected readonly item = signal<T | null>(null);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly cover = signal<Media | null>(null);
  protected readonly gallery = signal<Media[]>([]);

  protected isNew(id: string): boolean {
    return id === 'nouveau';
  }

  protected loadItem(id: string, patch: (item: T) => void): void {
    if (this.isNew(id)) return;
    this.loading.set(true);
    this.api.get<T>(`${this.endpoint}/${id}`).subscribe({
      next: (item) => {
        this.item.set(item);
        patch(item);
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.toast.error(apiError(e).message);
        this.router.navigateByUrl(this.listRoute);
      },
    });
  }

  protected err(name: string): string | null {
    return fieldError(this.form.get(name));
  }

  protected save(status: ContentStatus, body: object): void {
    this.error.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Veuillez compléter les champs obligatoires.');
      return;
    }
    this.saving.set(true);
    const current = this.item();
    const payload = { ...body, status, coverMediaId: this.cover()?.id ?? null, mediaIds: this.gallery().map((m) => m.id) };
    const req: Observable<T> = current ? this.api.put<T>(`${this.endpoint}/${current.id}`, payload) : this.api.post<T>(this.endpoint, payload);
    req.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.item.set(saved);
        this.form.patchValue({ slug: saved.slug });
        this.form.markAsPristine();
        this.toast.success(status === 'PUBLISHED' ? 'Enregistré et publié.' : status === 'ARCHIVED' ? 'Enregistré (archivé).' : 'Brouillon enregistré.');
        if (!current) this.router.navigate([this.listRoute, saved.id], { replaceUrl: true });
      },
      error: (e) => {
        this.saving.set(false);
        const err = apiError(e);
        applyServerErrors(this.form, err.details);
        this.error.set(err.details ? 'Veuillez corriger les champs signalés.' : err.message);
      },
    });
  }
}
