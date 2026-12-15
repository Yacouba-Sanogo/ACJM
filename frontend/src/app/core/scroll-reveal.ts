import { DestroyRef, Injectable, NgZone, inject } from '@angular/core';

/**
 * Apparition progressive des blocs au défilement (cartes, titres de section, événements…).
 * Aucun gabarit à modifier : les éléments sont repérés par leurs classes. Les animations sont
 * désactivées si le visiteur a demandé moins d'animations dans son système (accessibilité),
 * et le contenu reste visible si JavaScript ou IntersectionObserver ne sont pas disponibles.
 */
const SELECTOR = [
  '.section__head', '.card', '.mission-card', '.keyfact', '.event', '.about-visual__card',
  '.mission-row', '.info-card', '.value-card', '.timeline__item', '.gallery-item',
  '.partners-strip__item', '.partner-card', '.cta-band__inner', '.split > *', '.prose',
].join(',');

@Injectable({ providedIn: 'root' })
export class ScrollReveal {
  private readonly zone = inject(NgZone);
  private io?: IntersectionObserver;
  private mo?: MutationObserver;

  start(root: HTMLElement, destroyRef: DestroyRef): void {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.zone.runOutsideAngular(() => {
      this.io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            e.target.classList.add('rv-in');
            this.io!.unobserve(e.target);
          }
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
      );
      const scan = () => {
        root.querySelectorAll<HTMLElement>(SELECTOR).forEach((el) => {
          if (el.classList.contains('rv')) return;
          // les éléments déjà visibles au chargement n'attendent pas
          const r = el.getBoundingClientRect();
          if (r.top < window.innerHeight * 0.92 && r.bottom > 0) return;
          const siblings = el.parentElement ? Array.from(el.parentElement.children).filter((c) => c.matches(SELECTOR)) : [];
          const i = Math.max(0, siblings.indexOf(el));
          el.style.setProperty('--rv-delay', `${Math.min(i % 4, 3) * 70}ms`);
          el.classList.add('rv');
          this.io!.observe(el);
        });
      };
      let pending = false;
      this.mo = new MutationObserver(() => {
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => { pending = false; scan(); });
      });
      this.mo.observe(root, { childList: true, subtree: true });
      scan();
    });
    destroyRef.onDestroy(() => { this.io?.disconnect(); this.mo?.disconnect(); });
  }
}
