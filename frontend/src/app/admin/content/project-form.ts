import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ContentStatus, ProjectAdmin } from '../../core/models';
import { Icon } from '../../shared/icon';
import { RichTextEditor } from '../../shared/rich-text-editor';
import { Loader } from '../../shared/states';
import { AdminHeader } from '../shared/admin-header';
import { MediaField, MediaListField } from '../shared/media-field';
import { ContentFormBase } from './form-base';
import { PublishPanel } from './form-sidebar';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

@Component({
  selector: 'app-project-form',
  imports: [ReactiveFormsModule, AdminHeader, RichTextEditor, MediaField, MediaListField, PublishPanel, Loader, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header [title]="item() ? 'Modifier le projet' : 'Nouveau projet'" back="/admin/projets" />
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
              <label for="p-title">Titre du projet<span class="req">*</span></label>
              <input id="p-title" class="input input--title" formControlName="title" />
              @if (err('title'); as e) { <span class="field__error">{{ e }}</span> }
            </div>
            <div class="field">
              <label for="p-summary">Résumé</label>
              <textarea id="p-summary" class="textarea" rows="3" formControlName="summary"></textarea>
              <span class="field__hint">{{ form.controls.summary.value.length }}/500</span>
            </div>
            <div class="field">
              <span class="label">Description</span>
              <app-rich-text-editor formControlName="description" label="Description du projet" />
            </div>
            <div class="field">
              <span class="label">Objectifs</span>
              <app-rich-text-editor formControlName="objectives" label="Objectifs" placeholder="Listez les objectifs du projet…" />
            </div>
            <div class="field">
              <span class="label">Résultats documentés</span>
              <app-rich-text-editor formControlName="results" label="Résultats" placeholder="Résultats obtenus, chiffres validés…" />
            </div>
          </div>
          <div class="panel stack">
            <h2 class="panel__title">Photos du projet</h2>
            <app-media-list-field [(value)]="gallery" />
          </div>
          <div class="panel stack">
            <h2 class="panel__title">Référencement (SEO)</h2>
            <div class="form-grid">
              <div class="field">
                <label for="p-slug">Adresse (slug)</label>
                <input id="p-slug" class="input" formControlName="slug" placeholder="généré automatiquement" />
                <span class="field__hint">/projets/{{ form.controls.slug.value || '…' }}</span>
                @if (err('slug'); as e) { <span class="field__error">{{ e }}</span> }
              </div>
              <div class="field">
                <label for="p-seo-title">Titre SEO</label>
                <input id="p-seo-title" class="input" formControlName="seoTitle" />
              </div>
              <div class="field field--full">
                <label for="p-seo-desc">Description SEO</label>
                <textarea id="p-seo-desc" class="textarea" rows="2" formControlName="seoDescription"></textarea>
              </div>
            </div>
          </div>
        </div>
        <aside class="editor__side">
          <app-publish-panel [status]="item()?.status ?? null" [publishedAt]="item()?.publishedAt" [updatedAt]="item()?.updatedAt"
            [author]="item()?.authorName" [saving]="saving()" [publicLink]="item() ? '/projets/' + item()!.slug : null" (save)="submit($event)" />
          <div class="panel stack">
            <h2 class="panel__title">Détails</h2>
            <div class="field">
              <label for="p-phase">État</label>
              <select id="p-phase" class="select" formControlName="phase">
                <option value="PLANNED">À venir</option>
                <option value="ONGOING">En cours</option>
                <option value="COMPLETED">Terminé</option>
              </select>
            </div>
            <div class="field">
              <label for="p-location">Lieu</label>
              <input id="p-location" class="input" formControlName="location" />
            </div>
            <div class="field">
              <label for="p-start">Date de début</label>
              <input id="p-start" class="input" type="date" formControlName="startDate" />
            </div>
            <div class="field">
              <label for="p-end">Date de fin</label>
              <input id="p-end" class="input" type="date" formControlName="endDate" />
              @if (err('endDate'); as e) { <span class="field__error">{{ e }}</span> }
            </div>
            <label class="checkbox"><input type="checkbox" formControlName="featured" /> <span>Mettre en avant sur l'accueil</span></label>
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
export class ProjectFormPage extends ContentFormBase<ProjectAdmin> implements OnInit {
  readonly id = input.required<string>();
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly endpoint = '/admin/projects';
  protected readonly listRoute = '/admin/projets';

  protected readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    slug: ['', [Validators.pattern(SLUG), Validators.maxLength(220)]],
    summary: ['', [Validators.maxLength(500)]],
    description: [''],
    objectives: [''],
    results: [''],
    location: ['', [Validators.maxLength(200)]],
    startDate: [''],
    endDate: [''],
    phase: ['ONGOING'],
    featured: [false],
    seoTitle: ['', [Validators.maxLength(200)]],
    seoDescription: ['', [Validators.maxLength(300)]],
  });

  ngOnInit(): void {
    this.loadItem(this.id(), (p) => {
      this.form.patchValue({
        title: p.title, slug: p.slug, summary: p.summary ?? '', description: p.description ?? '', objectives: p.objectives ?? '',
        results: p.results ?? '', location: p.location ?? '', startDate: p.startDate ?? '', endDate: p.endDate ?? '',
        phase: p.phase, featured: p.featured, seoTitle: p.seoTitle ?? '', seoDescription: p.seoDescription ?? '',
      });
      this.cover.set(p.coverMedia ?? null);
      this.gallery.set(p.media ?? []);
    });
  }

  submit(status: ContentStatus): void {
    const v = this.form.getRawValue();
    this.save(status, { ...v, startDate: v.startDate || null, endDate: v.endDate || null });
  }
}
