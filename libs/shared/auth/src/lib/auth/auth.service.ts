import {
  computed,
  inject,
  Injectable,
  InjectionToken,
  signal,
} from '@angular/core';
import { PORTAL_EVENT_BUS } from '@nxseed2/contracts';

export type AuthStorageMode = 'session' | 'memory';
export type AuthLogoutReason = 'manual' | 'unauthorized' | 'expired';

export const AUTH_STORAGE_MODE = new InjectionToken<AuthStorageMode>(
  'AUTH_STORAGE_MODE',
  {
    providedIn: 'root',
    factory: () => 'session',
  },
);

export interface PortalUser {
  id: string;
  name: string;
  email?: string;
  permissions: readonly string[];
  accessToken?: string;
  expiresAt?: number;
}

const AUTH_STORAGE_KEY = 'portal.auth.user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly storageMode = inject(AUTH_STORAGE_MODE);
  private readonly eventBus = inject(PORTAL_EVENT_BUS, { optional: true });
  private readonly currentUserState = signal<PortalUser | null>(
    this.readStoredUser(),
  );
  readonly currentUser = this.currentUserState.asReadonly();
  readonly isAuthenticated = computed(() => {
    const user = this.currentUser();
    return user !== null && !this.isUserExpired(user);
  });

  setUser(user: PortalUser): void {
    this.currentUserState.set(user);
    this.writeStoredUser(user);
    this.eventBus?.emit({ type: 'auth:login', userId: user.id });
  }

  clear(reason: AuthLogoutReason = 'manual'): void {
    this.currentUserState.set(null);
    this.removeStoredUser();
    this.eventBus?.emit({ type: 'auth:logout', reason });
  }

  isTokenExpired(now = Date.now()): boolean {
    const user = this.currentUser();
    return user ? this.isUserExpired(user, now) : true;
  }

  private isUserExpired(user: PortalUser, now = Date.now()): boolean {
    return typeof user.expiresAt === 'number' && user.expiresAt <= now;
  }

  private readStoredUser(): PortalUser | null {
    if (
      this.storageMode !== 'session' ||
      typeof sessionStorage === 'undefined'
    ) {
      return null;
    }

    try {
      const raw = sessionStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) {
        return null;
      }

      const parsed = JSON.parse(raw) as Partial<PortalUser>;
      if (
        typeof parsed.id === 'string' &&
        typeof parsed.name === 'string' &&
        Array.isArray(parsed.permissions)
      ) {
        const user = parsed as PortalUser;
        if (this.isUserExpired(user)) {
          this.removeStoredUser();
          return null;
        }
        return user;
      }

      return null;
    } catch {
      return null;
    }
  }

  private writeStoredUser(user: PortalUser): void {
    if (
      this.storageMode !== 'session' ||
      typeof sessionStorage === 'undefined'
    ) {
      return;
    }

    try {
      sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    } catch {
      // Ignora falhas de armazenamento (ex.: modo privado restrito).
    }
  }

  private removeStoredUser(): void {
    if (typeof sessionStorage === 'undefined') {
      return;
    }

    try {
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignora falhas de armazenamento.
    }
  }

  hasPermission(permission: string): boolean {
    return this.currentUser()?.permissions.includes(permission) ?? false;
  }

  hasAnyPermission(permissions: readonly string[]): boolean {
    const user = this.currentUser();
    if (!user) {
      return false;
    }

    return permissions.some((permission) =>
      user.permissions.includes(permission),
    );
  }

  getAccessToken(): string | null {
    return this.currentUser()?.accessToken ?? null;
  }
}
