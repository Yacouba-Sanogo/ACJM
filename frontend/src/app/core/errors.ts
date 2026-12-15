import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from './models';

export function apiError(err: unknown): ApiError {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return { status: 0, code: 'NETWORK', message: 'Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.' };
    }
    const body = err.error as Partial<ApiError> | null;
    if (body && typeof body === 'object' && body.message) {
      return { status: err.status, code: body.code ?? 'ERROR', message: body.message, details: body.details };
    }
    return { status: err.status, code: 'ERROR', message: 'Une erreur est survenue. Veuillez réessayer.' };
  }
  return { status: 0, code: 'ERROR', message: 'Une erreur inattendue est survenue.' };
}
