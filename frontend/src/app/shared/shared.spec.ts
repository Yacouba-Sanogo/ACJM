import { FormControl, FormGroup, Validators } from '@angular/forms';
import { applyServerErrors, fieldError } from './form-utils';
import { FileSizePipe, StatusLabelPipe, embedUrl } from './pipes';

describe('embedUrl', () => {
  it('convertit les liens YouTube en version sans cookies', () => {
    expect(embedUrl('https://www.youtube.com/watch?v=abc123')).toBe('https://www.youtube-nocookie.com/embed/abc123');
    expect(embedUrl('https://youtu.be/xyz')).toBe('https://www.youtube-nocookie.com/embed/xyz');
  });

  it('convertit les liens Vimeo', () => {
    expect(embedUrl('https://vimeo.com/12345')).toBe('https://player.vimeo.com/video/12345');
  });

  it('refuse les sources inconnues ou invalides', () => {
    expect(embedUrl('https://exemple.com/video.mp4')).toBeNull();
    expect(embedUrl('pas une url')).toBeNull();
  });
});

describe('pipes', () => {
  it('traduit les statuts en français', () => {
    const pipe = new StatusLabelPipe();
    expect(pipe.transform('PUBLISHED')).toBe('Publié');
    expect(pipe.transform('INCONNU')).toBe('INCONNU');
    expect(pipe.transform(null)).toBe('');
  });

  it('formate les tailles de fichier', () => {
    const pipe = new FileSizePipe();
    expect(pipe.transform(500)).toBe('500 o');
    expect(pipe.transform(2048)).toBe('2 Ko');
    expect(pipe.transform(3 * 1024 * 1024)).toBe('3.0 Mo');
  });
});

describe('form-utils', () => {
  it("n'affiche une erreur qu'une fois le champ touché", () => {
    const c = new FormControl('', Validators.required);
    expect(fieldError(c)).toBeNull();
    c.markAsTouched();
    expect(fieldError(c)).toBe('Ce champ est obligatoire.');
  });

  it("reporte les erreurs de validation de l'API sur les champs", () => {
    const form = new FormGroup({ email: new FormControl('x') });
    applyServerErrors(form, { email: "Format d'e-mail incorrect", inconnu: 'ignoré' });
    expect(fieldError(form.controls.email)).toBe("Format d'e-mail incorrect");
  });
});
