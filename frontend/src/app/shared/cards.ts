import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ActivityCard as Activity, ArticleCard as Article, ProjectCard as Project } from '../core/models';
import { Cover } from './cover';
import { Icon } from './icon';
import { StatusLabelPipe } from './pipes';

@Component({
  selector: 'app-project-card',
  imports: [RouterLink, Cover, Icon, StatusLabelPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card card--hover">
      <a class="card__media" [routerLink]="['/projets', project().slug]" tabindex="-1" aria-hidden="true">
        <app-cover [media]="project().coverMedia" [title]="project().title" icon="target" />
        <span class="chip chip--floating" [class]="'chip chip--floating chip--' + project().phase.toLowerCase()">{{ project().phase | statusLabel }}</span>
      </a>
      <div class="card__body">
        <h3 class="card__title"><a [routerLink]="['/projets', project().slug]">{{ project().title }}</a></h3>
        @if (project().summary) {
          <p class="card__text">{{ project().summary }}</p>
        }
        <div class="card__meta">
          @if (project().location) {
            <span><app-icon name="map-pin" [size]="15" /> {{ project().location }}</span>
          }
        </div>
        <a class="link-arrow" [routerLink]="['/projets', project().slug]">Découvrir le projet <app-icon name="arrow-right" [size]="16" /></a>
      </div>
    </article>
  `,
})
export class ProjectCardComponent {
  readonly project = input.required<Project>();
}

@Component({
  selector: 'app-article-card',
  imports: [RouterLink, Cover, Icon, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card card--hover">
      <a class="card__media" [routerLink]="['/actualites', article().slug]" tabindex="-1" aria-hidden="true">
        <app-cover [media]="article().coverMedia" [title]="article().title" icon="newspaper" />
      </a>
      <div class="card__body">
        <div class="card__kicker">
          @if (article().category) {
            <span class="chip chip--soft">{{ article().category!.name }}</span>
          }
          @if (article().publishedAt) {
            <time [attr.datetime]="article().publishedAt">{{ article().publishedAt | date: 'd MMMM y' }}</time>
          }
        </div>
        <h3 class="card__title"><a [routerLink]="['/actualites', article().slug]">{{ article().title }}</a></h3>
        @if (article().summary) {
          <p class="card__text">{{ article().summary }}</p>
        }
        <a class="link-arrow" [routerLink]="['/actualites', article().slug]">Lire l'article <app-icon name="arrow-right" [size]="16" /></a>
      </div>
    </article>
  `,
})
export class ArticleCardComponent {
  readonly article = input.required<Article>();
}

@Component({
  selector: 'app-activity-item',
  imports: [RouterLink, Icon, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="event">
      <div class="event__date" [attr.aria-label]="activity().eventDate | date: 'fullDate'">
        <span class="event__day">{{ activity().eventDate | date: 'dd' }}</span>
        <span class="event__month">{{ activity().eventDate | date: 'MMM' }}</span>
        <span class="event__year">{{ activity().eventDate | date: 'y' }}</span>
      </div>
      <div class="event__body">
        <h3 class="event__title"><a [routerLink]="['/activites', activity().slug]">{{ activity().title }}</a></h3>
        @if (activity().summary) {
          <p class="event__text">{{ activity().summary }}</p>
        }
        <div class="card__meta">
          @if (activity().eventTime) {
            <span><app-icon name="clock" [size]="15" /> {{ activity().eventTime }}</span>
          }
          @if (activity().location) {
            <span><app-icon name="map-pin" [size]="15" /> {{ activity().location }}</span>
          }
          @if (activity().project) {
            <span><app-icon name="folder" [size]="15" /> {{ activity().project!.title }}</span>
          }
        </div>
      </div>
      <a class="event__go" [routerLink]="['/activites', activity().slug]" [attr.aria-label]="'Voir ' + activity().title">
        <app-icon name="chevron-right" />
      </a>
    </article>
  `,
})
export class ActivityItemComponent {
  readonly activity = input.required<Activity>();
}
