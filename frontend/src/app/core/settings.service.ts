import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { SiteSettings } from './models';

/** Paramètres publics (coordonnées, réseaux sociaux, textes institutionnels) chargés une fois. */
@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly api = inject(ApiService);
  private readonly data = signal<SiteSettings>({});
  private loaded = false;

  readonly settings = this.data.asReadonly();
  readonly values = computed(() => (this.data()['site.values'] || '').split('|').map((v) => v.trim()).filter(Boolean));
  readonly foundedYear = computed(() => (this.data()['site.foundedOn'] || '2011-09-05').slice(0, 4));

  get(key: string, fallback = ''): string {
    const v = this.data()[key];
    return v && v.trim() ? v : fallback;
  }

  load(force = false): void {
    if (this.loaded && !force) return;
    this.loaded = true;
    this.api.get<SiteSettings>('/public/settings').subscribe({
      next: (s) => this.data.set(s),
      error: () => (this.loaded = false),
    });
  }
}
