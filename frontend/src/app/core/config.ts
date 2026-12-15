declare global {
  interface Window {
    ACJM_CONFIG?: { apiUrl?: string };
  }
}

/** URL de l'API : injectée à l'exécution par public/config.js (voir README, déploiement Render). */
export const API_URL = (typeof window !== 'undefined' && window.ACJM_CONFIG?.apiUrl
  ? window.ACJM_CONFIG.apiUrl
  : ''
).replace(/\/+$/, '');

export function absoluteUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  return url.startsWith('/') ? API_URL + url : url;
}
