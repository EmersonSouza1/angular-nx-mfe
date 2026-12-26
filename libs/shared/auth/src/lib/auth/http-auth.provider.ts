import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { PORTAL_RUNTIME_CONFIG } from '@nxseed2/contracts';
import { Observable } from 'rxjs';
import { AuthProvider, LoginCredentials } from './auth.provider';
import { PortalUser } from './auth.service';

@Injectable({ providedIn: 'root' })
export class HttpAuthProvider implements AuthProvider {
  private readonly http = inject(HttpClient);
  private readonly runtimeConfig = inject(PORTAL_RUNTIME_CONFIG);

  login(credentials: LoginCredentials): Observable<PortalUser> {
    return this.http.post<PortalUser>(
      `${this.baseUrl()}/auth/login`,
      credentials,
    );
  }

  refresh(): Observable<PortalUser> {
    return this.http.post<PortalUser>(`${this.baseUrl()}/auth/refresh`, {});
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.baseUrl()}/auth/logout`, {});
  }

  private baseUrl(): string {
    return this.runtimeConfig.apiUrl.replace(/\/+$/, '');
  }
}
