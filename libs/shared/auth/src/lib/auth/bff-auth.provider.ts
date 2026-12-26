import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { PORTAL_RUNTIME_CONFIG } from '@nxseed2/contracts';
import { catchError, map, Observable, of } from 'rxjs';
import { AuthProvider, LoginCredentials } from './auth.provider';
import { PortalUser } from './auth.service';

function stripAccessToken(user: PortalUser): PortalUser {
  const { accessToken: _discarded, ...safeUser } = user;
  return safeUser;
}

/**
 * Provedor de autenticação orientado a BFF (Backend for Frontend) com cookies HttpOnly.
 * Mantém a sessão no servidor via `withCredentials: true`, sem armazenar `accessToken` em JS.
 */
@Injectable({ providedIn: 'root' })
export class BffAuthProvider implements AuthProvider {
  private readonly http = inject(HttpClient);
  private readonly runtimeConfig = inject(PORTAL_RUNTIME_CONFIG);

  login(credentials: LoginCredentials): Observable<PortalUser> {
    return this.http
      .post<PortalUser>(`${this.baseUrl()}/auth/login`, credentials, {
        withCredentials: true,
      })
      .pipe(map(stripAccessToken));
  }

  restoreSession(): Observable<PortalUser | null> {
    return this.http
      .get<PortalUser>(`${this.baseUrl()}/auth/me`, {
        withCredentials: true,
      })
      .pipe(
        map(stripAccessToken),
        catchError(() => of(null)),
      );
  }

  refresh(): Observable<PortalUser> {
    return this.http
      .post<PortalUser>(
        `${this.baseUrl()}/auth/refresh`,
        {},
        { withCredentials: true },
      )
      .pipe(map(stripAccessToken));
  }

  logout(): Observable<void> {
    return this.http.post<void>(
      `${this.baseUrl()}/auth/logout`,
      {},
      { withCredentials: true },
    );
  }

  private baseUrl(): string {
    return this.runtimeConfig.apiUrl.replace(/\/+$/, '');
  }
}
