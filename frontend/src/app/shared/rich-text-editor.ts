import { ChangeDetectionStrategy, Component, ElementRef, forwardRef, input, signal, viewChild } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

interface Tool {
  cmd: string;
  arg?: string;
  label: string;
  title: string;
}

/**
 * Éditeur de texte riche léger pour le back-office (titres, gras, listes, liens, citations).
 * Le HTML produit est de toute façon assaini côté serveur (OWASP HTML Sanitizer).
 */
@Component({
  selector: 'app-rich-text-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => RichTextEditor), multi: true }],
  template: `
    <div class="rte" [class.rte--focus]="focused()" [class.rte--disabled]="disabled()">
      <div class="rte__toolbar" role="toolbar" [attr.aria-label]="'Mise en forme : ' + label()">
        @for (t of tools; track t.title) {
          <button type="button" class="rte__btn" [title]="t.title" [attr.aria-label]="t.title" (mousedown)="$event.preventDefault()" (click)="exec(t)" [innerHTML]="t.label"></button>
        }
        <button type="button" class="rte__btn" title="Insérer un lien" aria-label="Insérer un lien" (mousedown)="$event.preventDefault()" (click)="link()">🔗</button>
        <button type="button" class="rte__btn" title="Supprimer la mise en forme" aria-label="Supprimer la mise en forme" (mousedown)="$event.preventDefault()" (click)="clear()">⌫</button>
      </div>
      <div #area class="rte__area prose" contenteditable="true" role="textbox" aria-multiline="true" [attr.aria-label]="label()"
           [attr.data-placeholder]="placeholder()" (input)="onInput()" (blur)="onBlur()" (focus)="focused.set(true)" (paste)="onPaste($event)"></div>
    </div>
  `,
})
export class RichTextEditor implements ControlValueAccessor {
  readonly label = input('Contenu');
  readonly placeholder = input('Saisissez le texte…');
  protected readonly area = viewChild.required<ElementRef<HTMLDivElement>>('area');
  protected readonly focused = signal(false);
  protected readonly disabled = signal(false);

  protected readonly tools: Tool[] = [
    { cmd: 'formatBlock', arg: 'H2', label: 'H2', title: 'Titre de section' },
    { cmd: 'formatBlock', arg: 'H3', label: 'H3', title: 'Sous-titre' },
    { cmd: 'formatBlock', arg: 'P', label: '¶', title: 'Paragraphe' },
    { cmd: 'bold', label: '<b>G</b>', title: 'Gras' },
    { cmd: 'italic', label: '<i>I</i>', title: 'Italique' },
    { cmd: 'insertUnorderedList', label: '•≡', title: 'Liste à puces' },
    { cmd: 'insertOrderedList', label: '1≡', title: 'Liste numérotée' },
    { cmd: 'formatBlock', arg: 'BLOCKQUOTE', label: '❝', title: 'Citation' },
  ];

  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | null): void {
    this.area().nativeElement.innerHTML = value ?? '';
  }

  registerOnChange(fn: (v: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
    this.area().nativeElement.contentEditable = String(!isDisabled);
  }

  protected exec(t: Tool): void {
    this.area().nativeElement.focus();
    document.execCommand(t.cmd, false, t.arg);
    this.onInput();
  }

  protected link(): void {
    const url = prompt('Adresse du lien (https://…)');
    if (!url) return;
    if (!/^https?:\/\//i.test(url) && !url.startsWith('/') && !url.startsWith('mailto:')) {
      alert('Le lien doit commencer par https://, http://, / ou mailto:');
      return;
    }
    this.area().nativeElement.focus();
    document.execCommand('createLink', false, url);
    this.onInput();
  }

  protected clear(): void {
    this.area().nativeElement.focus();
    document.execCommand('removeFormat');
    document.execCommand('formatBlock', false, 'P');
    this.onInput();
  }

  /** Colle en texte brut pour éviter d'importer des styles Word / web. */
  protected onPaste(e: ClipboardEvent): void {
    e.preventDefault();
    const text = e.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, text);
  }

  protected onInput(): void {
    const html = this.area().nativeElement.innerHTML;
    this.onChange(html === '<br>' ? '' : html);
  }

  protected onBlur(): void {
    this.focused.set(false);
    this.onTouched();
  }
}
