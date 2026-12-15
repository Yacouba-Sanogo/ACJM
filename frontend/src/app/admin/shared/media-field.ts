import { ChangeDetectionStrategy, Component, input, model, signal } from '@angular/core';
import { Media } from '../../core/models';
import { Icon } from '../../shared/icon';
import { MediaUrlPipe } from '../../shared/pipes';
import { MediaPicker } from './media-picker';

/** Champ « image de couverture » (un média). */
@Component({
  selector: 'app-media-field',
  imports: [Icon, MediaUrlPipe, MediaPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="media-field">
      @if (value(); as m) {
        <div class="media-field__preview">
          @if (m.mediaType === 'IMAGE') {
            <img [src]="m.url | mediaUrl" [alt]="m.altText || ''" />
          } @else {
            <span class="picker-item__file"><app-icon name="file" [size]="28" /></span>
          }
        </div>
        <div class="row">
          <button type="button" class="btn btn--ghost btn--sm" (click)="open.set(true)"><app-icon name="refresh" [size]="15" /> Remplacer</button>
          <button type="button" class="btn btn--ghost btn--sm" (click)="value.set(null)"><app-icon name="trash" [size]="15" /> Retirer</button>
        </div>
      } @else {
        <button type="button" class="media-field__empty" (click)="open.set(true)">
          <app-icon name="image" [size]="28" />
          <span>{{ placeholder() }}</span>
        </button>
      }
    </div>
    @if (open()) {
      <app-media-picker (picked)="value.set($event[0] ?? null); open.set(false)" (closed)="open.set(false)" />
    }
  `,
})
export class MediaField {
  readonly value = model<Media | null>(null);
  readonly placeholder = input('Choisir une image');
  protected readonly open = signal(false);
}

/** Liste ordonnée de médias associés à un contenu. */
@Component({
  selector: 'app-media-list-field',
  imports: [Icon, MediaUrlPipe, MediaPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="media-list">
      @for (m of value(); track m.id; let i = $index; let first = $first; let last = $last) {
        <div class="media-list__item">
          @if (m.mediaType === 'IMAGE') {
            <img [src]="m.url | mediaUrl" [alt]="m.altText || ''" />
          } @else {
            <span class="picker-item__file"><app-icon [name]="m.mediaType === 'VIDEO' ? 'video' : 'file'" [size]="24" /></span>
          }
          <div class="media-list__actions">
            <button type="button" [disabled]="first" (click)="move(i, -1)" aria-label="Déplacer avant"><app-icon name="chevron-left" [size]="14" /></button>
            <button type="button" (click)="remove(i)" aria-label="Retirer"><app-icon name="x" [size]="14" /></button>
            <button type="button" [disabled]="last" (click)="move(i, 1)" aria-label="Déplacer après"><app-icon name="chevron-right" [size]="14" /></button>
          </div>
        </div>
      }
      <button type="button" class="media-list__add" (click)="open.set(true)"><app-icon name="plus" [size]="22" /><span>Ajouter</span></button>
    </div>
    @if (open()) {
      <app-media-picker [multiple]="true" [type]="null" (picked)="add($event)" (closed)="open.set(false)" />
    }
  `,
})
export class MediaListField {
  readonly value = model<Media[]>([]);
  protected readonly open = signal(false);

  add(list: Media[]): void {
    const existing = new Set(this.value().map((m) => m.id));
    this.value.set([...this.value(), ...list.filter((m) => !existing.has(m.id))]);
    this.open.set(false);
  }

  remove(i: number): void {
    this.value.set(this.value().filter((_, idx) => idx !== i));
  }

  move(i: number, delta: number): void {
    const list = [...this.value()];
    const [m] = list.splice(i, 1);
    list.splice(i + delta, 0, m!);
    this.value.set(list);
  }
}
