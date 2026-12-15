import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-admin-header',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="admin-header">
      <div>
        @if (back()) {
          <a [routerLink]="back()" class="admin-header__back"><app-icon name="arrow-left" [size]="16" /> Retour</a>
        }
        <h1>{{ title() }}</h1>
        @if (subtitle()) {
          <p>{{ subtitle() }}</p>
        }
      </div>
      <div class="admin-header__actions"><ng-content /></div>
    </div>
  `,
})
export class AdminHeader {
  readonly title = input.required<string>();
  readonly subtitle = input<string | null>(null);
  readonly back = input<string | null>(null);
}
