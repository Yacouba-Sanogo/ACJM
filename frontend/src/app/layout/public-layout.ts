import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, HostListener, afterNextRender, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { ScrollReveal } from '../core/scroll-reveal';
import { SettingsService } from '../core/settings.service';
import { Icon } from '../shared/icon';

interface NavItem {
  label: string;
  link: string;
  exact?: boolean;
}

@Component({
  selector: 'app-public-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './public-layout.html',
})
export class PublicLayout {
  protected readonly settings = inject(SettingsService);
  private readonly router = inject(Router);
  protected readonly menuOpen = signal(false);
  protected readonly scrolled = signal(false);
  protected readonly year = new Date().getFullYear();

  protected readonly nav: NavItem[] = [
    { label: 'Accueil', link: '/', exact: true },
    { label: 'À propos', link: '/a-propos' },
    { label: 'Missions', link: '/missions' },
    { label: 'Projets', link: '/projets' },
    { label: 'Activités', link: '/activites' },
    { label: 'Actualités', link: '/actualites' },
    { label: 'Galerie', link: '/galerie' },
    { label: 'Partenaires', link: '/partenaires' },
    { label: 'Contact', link: '/contact' },
  ];

  protected readonly socials = computed(() => {
    const s = this.settings.settings();
    return [
      { key: 'facebook', url: s['social.facebook'], label: 'Facebook' },
      { key: 'youtube', url: s['social.youtube'], label: 'YouTube' },
      { key: 'linkedin', url: s['social.linkedin'], label: 'LinkedIn' },
      { key: 'whatsapp', url: s['social.whatsapp'], label: 'WhatsApp' },
    ].filter((x) => !!x.url);
  });

  constructor() {
    this.settings.load();
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => this.menuOpen.set(false));
    const host = inject(ElementRef<HTMLElement>).nativeElement;
    const reveal = inject(ScrollReveal);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => reveal.start(host, destroyRef));
  }

  @HostListener('window:scroll')
  onScroll(): void {
    this.scrolled.set(window.scrollY > 24);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.menuOpen.set(false);
  }

  toggleMenu(): void {
    this.menuOpen.update((v) => !v);
  }
}
