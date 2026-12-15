import { AbstractControl, FormGroup } from '@angular/forms';

const MESSAGES: Record<string, (e: any) => string> = {
  required: () => 'Ce champ est obligatoire.',
  requiredTrue: () => 'Ce consentement est obligatoire.',
  email: () => "Format d'e-mail incorrect.",
  minlength: (e) => `Au moins ${e.requiredLength} caractères.`,
  maxlength: (e) => `Au maximum ${e.requiredLength} caractères.`,
  pattern: () => 'Format invalide.',
  server: (e) => String(e),
};

/** Message d'erreur lisible pour un contrôle touché et invalide. */
export function fieldError(control: AbstractControl | null): string | null {
  if (!control || !control.errors || !(control.touched || control.dirty)) return null;
  const [key, value] = Object.entries(control.errors)[0]!;
  return (MESSAGES[key] ?? (() => 'Valeur invalide.'))(value);
}

/** Reporte les erreurs de validation renvoyées par l'API sur les champs du formulaire. */
export function applyServerErrors(form: FormGroup, details?: Record<string, string>): void {
  if (!details) return;
  for (const [field, message] of Object.entries(details)) {
    const c = form.get(field);
    if (c) {
      c.setErrors({ server: message });
      c.markAsTouched();
    }
  }
}
