import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { Media } from '../../core/models';

@Injectable({ providedIn: 'root' })
export class UploadService {
  private readonly api = inject(ApiService);

  upload(file: File, altText: string, caption = '', inGallery = false): Observable<Media> {
    const form = new FormData();
    form.append('file', file);
    if (altText) form.append('altText', altText);
    if (caption) form.append('caption', caption);
    form.append('inGallery', String(inGallery));
    return this.api.upload<Media>('/admin/media', form);
  }
}
