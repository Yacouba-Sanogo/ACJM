import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ArticleAdmin, Category, ContentStatus } from '../../core/models';
import { Icon } from '../../shared/icon';
import { RichTextEditor } from '../../shared/rich-text-editor';
import { Loader } from '../../shared/states';
import { AdminHeader } from '../shared/admin-header';
import { MediaField, MediaListField } from '../shared/media-field';
import { ContentFormBase } from './form-base';
import { PublishPanel } from './form-sidebar';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

@Component({
  selector: 'app-article-form',
  imports: [ReactiveFormsModule, AdminHeader, RichTextEditor, MediaField, MediaListField, PublishPanel, Loader, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-header [title]="item() ? 'Modifier l\\'article' : 'Nouvel article'" back="/admin/articles" />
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
              <label for="a-title">Titre<span class="req">*</span></label>
              <input id="a-title" class="input input--title" formControlName="title" placeholder="Titre de l'article" />
              @if (err('title'); as e) { <span class="field__error">{{ e }}</span> }
            </div>
            <div class="field">
              <label for="a-summary">Résumé</label>
              <textarea id="a-summary" class="textarea" rows="3" formControlName="summary" placeholder="Quelques lignes affichées dans les listes et les partages"></textarea>
              <span class="field__hint">{{ form.controls.summary.value.length }}/500</span>
              @if (err('summary'); as e) { <span class="field__error">{{ e }}</span> }
            </div>
            <div class="field">
              <span class="label">Contenu</span>
              <app-rich-text-editor formControlName="body" label="Contenu de l'article" />
            </div>
          </div>
          <div class="panel stack">
            <h2 class="panel__title">Photos associées</h2>
            <app-media-list-field [(value)]="gallery" />
          </div>
          <div class="panel stack">
            <h2 class="panel__title">Référencement (SEO)</h2>
            <div class="form-grid">
              <div class="field">
                <label for="a-slug">Adresse (slug)</label>
                <input id="a-slug" class="input" formControlName="slug" placeholder="généré automatiquement" />
                <span class="field__hint">/actualites/{{ form.controls.slug.value || '…' }}</span>
                @if (err('slug'); as e) { <span class="field__error">{{ e }}</span> }
              </div>
              <div class="field">
                <label for="a-seo-title">Titre SEO</label>
                <input id="a-seo-title" class="input" formControlName="seoTitle" />
              </div>
              <div class="field field--full">
                <label for="a-seo-desc">Description SEO</label>
                <textarea id="a-seo-desc" class="textarea" rows="2" formControlName="seoDescription"></textarea>
              </div>
            </div>
          </div>
        </div>
        <aside class="editor__side">
          <app-publish-panel [status]="item()?.status ?? null" [publishedAt]="item()?.publishedAt" [updatedAt]="item()?.updatedAt"
            [author]="item()?.authorName" [saving]="saving()" [publicLink]="item() ? '/actualites/' + item()!.slug : null" (save)="submit($event)" />
          <div class="panel stack">
            <h2 class="panel__title">Catégorie</h2>
            <select class="select" formControlName="categoryId" aria-label="Catégorie">
              <option value="">Aucune</option>
              @for (c of categories(); track c.id) {
                <option [value]="c.id">{{ c.name }}</option>
              }
            </select>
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
export class ArticleFormPage extends ContentFormBase<ArticleAdmin> implements OnInit {
  readonly id = input.required<string>();
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly endpoint = '/admin/articles';
  protected readonly listRoute = '/admin/articles';
  protected readonly categories = signal<Category[]>([]);

  protected readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    slug: ['', [Validators.pattern(SLUG), Validators.maxLength(220)]],
    summary: ['', [Validators.maxLength(500)]],
    body: [''],
    categoryId: [''],
    seoTitle: ['', [Validators.maxLength(200)]],
    seoDescription: ['', [Validators.maxLength(300)]],
  });

  ngOnInit(): void {
    this.api.get<Category[]>('/admin/categories').subscribe((c) => this.categories.set(c));
    this.loadItem(this.id(), (a) => {
      this.form.patchValue({
        title: a.title, slug: a.slug, summary: a.summary ?? '', body: a.body ?? '', categoryId: a.category?.id ?? '',
        seoTitle: a.seoTitle ?? '', seoDescription: a.seoDescription ?? '',
      });
      this.cover.set(a.coverMedia ?? null);
      this.gallery.set(a.media ?? []);
    });
  }

  submit(status: ContentStatus): void {
    const v = this.form.getRawValue();
    this.save(status, { ...v, categoryId: v.categoryId || null });
  }
}
