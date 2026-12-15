import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { PublicMedia } from '../core/models';
import { Icon } from './icon';
import { MediaUrlPipe } from './pipes';

const THEMES = ['green', 'yellow', 'earth', 'deep'] as const;

/** Visuel de carte : image si disponible, sinon composition graphique aux couleurs de l'ACJM. */
@Component({
  selector: 'app-cover',
  imports: [Icon, MediaUrlPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (media()?.url && media()?.mediaType === 'IMAGE') {
      <img [src]="media()!.url | mediaUrl" [alt]="media()!.altText || title()" loading="lazy" decoding="async" />
    } @else {
      <div class="cover-placeholder" [class]="'cover-placeholder cover-placeholder--' + theme()" role="img" [attr.aria-label]="title()">
        <svg class="cover-placeholder__waves" viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 140 C 100 100, 200 180, 400 120 L400 200 L0 200 Z" fill="currentColor" opacity=".18" />
          <path d="M0 165 C 120 135, 260 200, 400 155 L400 200 L0 200 Z" fill="currentColor" opacity=".28" />
        </svg>
        <span class="cover-placeholder__icon"><app-icon [name]="icon()" [size]="38" [stroke]="1.6" /></span>
      </div>
    }
  `,
  styles: [':host{display:block;position:relative;overflow:hidden;aspect-ratio:var(--cover-ratio,16/10);background:#e8efe9} img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .5s ease}'],
})
export class Cover {
  readonly media = input<PublicMedia | null | undefined>(null);
  readonly title = input<string>('');
  readonly icon = input<string>('image');
  protected readonly theme = computed(() => {
    let h = 0;
    for (const c of this.title()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return THEMES[h % THEMES.length];
  });
}
