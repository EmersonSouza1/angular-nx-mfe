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
    const baseUrl = this.runtimeConfig.apiUrl.replace(/\/+$/, '');
    return this.http.post<PortalUser>(`${baseUrl}/auth/login`, credentials);
  }
}
