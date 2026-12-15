import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { HomeData } from '../../core/models';
import { SeoService } from '../../core/seo.service';
import { SettingsService } from '../../core/settings.service';
import { ActivityItemComponent, ArticleCardComponent, ProjectCardComponent } from '../../shared/cards';
import { Icon } from '../../shared/icon';
import { MediaUrlPipe } from '../../shared/pipes';
import { EmptyState, SkeletonCards } from '../../shared/states';

@Component({
  selector: 'app-home',
  imports: [RouterLink, Icon, ProjectCardComponent, ArticleCardComponent, ActivityItemComponent, EmptyState, SkeletonCards, MediaUrlPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.html',
})
export class HomePage {
  private readonly api = inject(ApiService);
  protected readonly settings = inject(SettingsService);
  protected readonly data = signal<HomeData | null>(null);
  protected readonly error = signal(false);

  protected readonly years = computed(() => new Date().getFullYear() - Number(this.settings.foundedYear()));
  protected readonly heroImage = computed(() => this.settings.get('home.heroImage'));

  constructor() {
    inject(SeoService).set(null);
    this.load();
  }

  load(): void {
    this.error.set(false);
    this.api.get<HomeData>('/public/home').subscribe({
      next: (d) => this.data.set(d),
      error: () => this.error.set(true),
    });
  }
}
