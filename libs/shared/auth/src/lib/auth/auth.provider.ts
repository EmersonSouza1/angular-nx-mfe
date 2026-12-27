import { inject, Injectable, InjectionToken } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { PortalUser } from './auth.service';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface DemoAuthAccount {
  label: string;
  description: string;
  email: string;
  password: string;
}

export interface AuthProvider {
  login(credentials: LoginCredentials): Observable<PortalUser>;
  refresh?(): Observable<PortalUser>;
  restoreSession?(): Observable<PortalUser | null>;
  logout?(): Observable<void>;
}

interface LocalAccountEntry extends DemoAuthAccount {
  user: PortalUser;
}

const LOCAL_ACCOUNTS: readonly LocalAccountEntry[] = [
  {
    label: 'Ana Silva (Acesso Fiscal)',
    description: 'Acesso completo ao Portal e ao Módulo Fiscal',
    email: 'admin@portal.local',
    password: '123456',
    user: {
      id: 'user-admin',
      name: 'Ana Silva',
      email: 'admin@portal.local',
      permissions: ['fiscal:read', 'cadastros:read'],
      accessToken: 'local-demo-token-admin',
    },
  },
  {
    label: 'Carlos Lima (Sem permissão Fiscal)',
    description: 'Acesso apenas ao Portal, sem permissão no Módulo Fiscal',
    email: 'viewer@portal.local',
    password: '123456',
    user: {
      id: 'user-viewer',
      name: 'Carlos Lima',
      email: 'viewer@portal.local',
      permissions: [],
      accessToken: 'local-demo-token-viewer',
    },
  },
];

export const DEMO_AUTH_ACCOUNTS: readonly DemoAuthAccount[] =
  LOCAL_ACCOUNTS.map(({ label, description, email, password }) => ({
    label,
    description,
    email,
    password,
  }));

@Injectable({ providedIn: 'root' })
export class LocalAuthProvider implements AuthProvider {
  login(credentials: LoginCredentials): Observable<PortalUser> {
    const normalizedEmail = credentials.email.trim().toLowerCase();
    const match = LOCAL_ACCOUNTS.find(
      (account) =>
        account.email === normalizedEmail &&
        account.password === credentials.password,
    );

    if (!match) {
      return throwError(() => new Error('E-mail ou senha inválidos.'));
    }

    return of(match.user);
  }
}

export const AUTH_PROVIDER = new InjectionToken<AuthProvider>('AUTH_PROVIDER', {
  providedIn: 'root',
  factory: () => inject(LocalAuthProvider),
});
