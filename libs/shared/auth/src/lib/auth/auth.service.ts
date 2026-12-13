import { computed, Injectable, signal } from '@angular/core';

export interface PortalUser {
  id: string;
  name: string;
  permissions: readonly string[];
  accessToken?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly currentUserState = signal<PortalUser | null>(null);
  readonly currentUser = this.currentUserState.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUser() !== null);

  setUser(user: PortalUser): void {
    this.currentUserState.set(user);
  }

  clear(): void {
    this.currentUserState.set(null);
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
