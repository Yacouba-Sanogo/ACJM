import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivityAdmin, ContentStatus, ProjectRef } from '../../core/models';
import { Icon } from '../../shared/icon';
import { RichTextEditor } from '../../shared/rich-text-editor';
import { Loader } from '../../shared/states';
import { AdminHeader } from '../shared/admin-header';
import { MediaField, MediaListField } from '../shared/media-field';
import { ContentFormBase } from './form-base';
import { PublishPanel } from './form-sidebar';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

@Component({
  selector: 'app-activity-form',
  imports: [ReactiveFormsModule, AdminHeader, RichTextEditor, MediaField, MediaListField, PublishPanel, Loader, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header [title]="item() ? 'Modifier l\\'activité' : 'Nouvelle activité'" back="/admin/activites" />
    @if (loading()) {
      <app-loader />
    } @else {
      <form [formGroup]="form" class="editor" (ngSubmit)="submit('DRAFT')" novalidate>
        <div class="editor__main">
          @if (error()) {
            <div class="alert alert--error" role="alert"><app-icon name="alert" /><p>{{ error() }}</p></div>
          }
          <div class="panel stack">
            <div class="field">
              <label for="ac-title">Titre de l'activité<span class="req">*</span></label>
              <input id="ac-title" class="input input--title" formControlName="title" />
              @if (err('title'); as e) { <span class="field__error">{{ e }}</span> }
            </div>
            <div class="field">
              <label for="ac-summary">Résumé</label>
              <textarea id="ac-summary" class="textarea" rows="3" formControlName="summary"></textarea>
            </div>
            <div class="field">
              <span class="label">Description</span>
              <app-rich-text-editor formControlName="description" label="Description de l'activité" />
            </div>
          </div>
          <div class="panel stack">
            <h2 class="panel__title">Photos et vidéos</h2>
            <app-media-list-field [(value)]="gallery" />
          </div>
        </div>
        <aside class="editor__side">
          <app-publish-panel [status]="item()?.status ?? null" [publishedAt]="item()?.publishedAt" [updatedAt]="item()?.updatedAt"
            [author]="item()?.authorName" [saving]="saving()" [publicLink]="item() ? '/activites/' + item()!.slug : null" (save)="submit($event)" />
          <div class="panel stack">
            <h2 class="panel__title">Date et lieu</h2>
            <div class="field">
              <label for="ac-date">Date<span class="req">*</span></label>
              <input id="ac-date" class="input" type="date" formControlName="eventDate" />
              @if (err('eventDate'); as e) { <span class="field__error">{{ e }}</span> }
            </div>
            <div class="field">
              <label for="ac-time">Heure</label>
              <input id="ac-time" class="input" formControlName="eventTime" placeholder="ex. 10h00" />
            </div>
            <div class="field">
              <label for="ac-location">Lieu</label>
              <input id="ac-location" class="input" formControlName="location" />
            </div>
            <div class="field">
              <label for="ac-project">Projet lié</label>
              <select id="ac-project" class="select" formControlName="projectId">
                <option value="">Aucun</option>
                @for (p of projects(); track p.id) {
                  <option [value]="p.id">{{ p.title }}</option>
                }
              </select>
            </div>
            <div class="field">
              <label for="ac-slug">Adresse (slug)</label>
              <input id="ac-slug" class="input" formControlName="slug" placeholder="généré automatiquement" />
              @if (err('slug'); as e) { <span class="field__error">{{ e }}</span> }
            </div>
          </div>
          <div class="panel stack">
            <h2 class="panel__title">Image de couverture</h2>
            <app-media-field [(value)]="cover" />
          </div>
        </aside>
      </form>
    }
  `,
})
export class ActivityFormPage extends ContentFormBase<ActivityAdmin> implements OnInit {
  readonly id = input.required<string>();
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly endpoint = '/admin/activities';
  protected readonly listRoute = '/admin/activites';
  protected readonly projects = signal<ProjectRef[]>([]);

  protected readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    slug: ['', [Validators.pattern(SLUG), Validators.maxLength(220)]],
    summary: ['', [Validators.maxLength(500)]],
    description: [''],
    eventDate: ['', [Validators.required]],
    eventTime: ['', [Validators.maxLength(20)]],
    location: ['', [Validators.maxLength(200)]],
    projectId: [''],
  });

  ngOnInit(): void {
    this.api.get<ProjectRef[]>('/admin/projects/options').subscribe((p) => this.projects.set(p));
    this.loadItem(this.id(), (a) => {
      this.form.patchValue({
        title: a.title, slug: a.slug, summary: a.summary ?? '', description: a.description ?? '', eventDate: a.eventDate ?? '',
        eventTime: a.eventTime ?? '', location: a.location ?? '', projectId: a.project?.id ?? '',
      });
      this.cover.set(a.coverMedia ?? null);
      this.gallery.set(a.media ?? []);
    });
  }

  submit(status: ContentStatus): void {
    const v = this.form.getRawValue();
    this.save(status, { ...v, projectId: v.projectId || null });
  }
}
