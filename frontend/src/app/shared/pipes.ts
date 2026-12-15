import { Pipe, PipeTransform } from '@angular/core';
import { absoluteUrl } from '../core/config';
import { CONTENT_STATUS, MEMBERSHIP_STATUS, MESSAGE_STATUS, PROJECT_PHASE } from '../core/labels';

@Pipe({ name: 'mediaUrl' })
export class MediaUrlPipe implements PipeTransform {
  transform(url: string | null | undefined): string | null {
    return absoluteUrl(url);
  }
}

@Pipe({ name: 'statusLabel' })
export class StatusLabelPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) return '';
    const all: Record<string, string> = { ...CONTENT_STATUS, ...MESSAGE_STATUS, ...MEMBERSHIP_STATUS, ...PROJECT_PHASE };
    return all[value] ?? value;
  }
}

@Pipe({ name: 'fileSize' })
export class FileSizePipe implements PipeTransform {
  transform(bytes: number | null | undefined): string {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} o`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
    return `${(bytes / 1024 / 1024).toFixed(1)} Mo`;
  }
}

/** Convertit un lien YouTube / Vimeo en URL d'intégration (iframe). */
export function embedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, '');
    if (host === 'youtu.be') return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}`;
    if (host === 'youtube.com') {
      const id = u.searchParams.get('v') ?? u.pathname.split('/').filter(Boolean).pop();
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (host === 'vimeo.com') return `https://player.vimeo.com/video/${u.pathname.split('/').filter(Boolean).pop()}`;
    if (host === 'player.vimeo.com') return url;
    return null;
  } catch {
    return null;
  }
}
