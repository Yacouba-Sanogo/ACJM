import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import { LoginResponse, RoleName, User } from './models';

const STORAGE_KEY = 'acjm.session';

interface Session {
  token: string;
  expiresAt: string;
  user: User;
}

/**
 * Session du back-office. Le jeton est conservé en sessionStorage (effacé à la fermeture de l'onglet)
 * et toutes les permissions sont de toute façon revérifiées côté serveur.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly session = signal<Session | null>(this.restore());

  readonly user = computed(() => this.session()?.user ?? null);
  readonly isAuthenticated = computed(() => this.session() !== null);
  readonly isAdmin = computed(() => this.hasRole('ADMIN'));

  token(): string | null {
    const s = this.session();
    if (!s) return null;
    if (new Date(s.expiresAt).getTime() <= Date.now()) {
      this.clear();
      return null;
    }
    return s.token;
  }

  hasRole(role: RoleName): boolean {
    return this.session()?.user.roles.includes(role) ?? false;
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.api.post<LoginResponse>('/auth/login', { email, password }).pipe(
      tap((res) => {
        const s: Session = { token: res.token, expiresAt: res.expiresAt, user: res.user };
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(s));
        this.session.set(s);
      }),
    );
  }

  refreshUser(): void {
    this.api.get<User>('/auth/me').subscribe({
      next: (user) => {
        const s = this.session();
        if (!s) return;
        const updated = { ...s, user };
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        this.session.set(updated);
      },
    });
  }

  logout(redirect = true): void {
    this.clear();
    if (redirect) this.router.navigate(['/admin/connexion']);
  }

  private clear(): void {
    sessionStorage.removeItem(STORAGE_KEY);
    this.session.set(null);
  }

  private restore(): Session | null {
    try {
      const raw = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(STORAGE_KEY) : null;
      if (!raw) return null;
      const s = JSON.parse(raw) as Session;
      return new Date(s.expiresAt).getTime() > Date.now() ? s : null;
    } catch {
      return null;
    }
  }
}
