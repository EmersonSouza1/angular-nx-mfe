import { HttpClient } from '@angular/common/http';
import { inject, Injectable, InjectionToken } from '@angular/core';
import { PortalCatalogResponse } from '@nxseed2/contracts';
import { catchError, Observable, of } from 'rxjs';
import { PORTAL_RUNTIME_CONFIG } from './runtime-config';

export interface PortalCatalogProvider {
  loadCatalog(): Observable<PortalCatalogResponse>;
}

export const PORTAL_CATALOG_PROVIDER =
  new InjectionToken<PortalCatalogProvider>('PORTAL_CATALOG_PROVIDER');

const EMPTY_CATALOG: PortalCatalogResponse = Object.freeze({ modules: [] });

@Injectable({ providedIn: 'root' })
export class DemoPortalCatalogProvider implements PortalCatalogProvider {
  private readonly http = inject(HttpClient);
  private readonly config = inject(PORTAL_RUNTIME_CONFIG, { optional: true });

  loadCatalog(): Observable<PortalCatalogResponse> {
    const url = this.config?.catalogUrl ?? '/portal-catalog.json';
    return this.http
      .get<PortalCatalogResponse>(url)
      .pipe(catchError(() => of(EMPTY_CATALOG)));
  }
}

@Injectable({ providedIn: 'root' })
export class HttpPortalCatalogProvider implements PortalCatalogProvider {
  private readonly http = inject(HttpClient);
  private readonly config = inject(PORTAL_RUNTIME_CONFIG);

  loadCatalog(): Observable<PortalCatalogResponse> {
    const baseUrl = this.config.apiUrl.replace(/\/+$/, '');
    const url = this.config.catalogUrl ?? `${baseUrl}/portal/catalog`;
    return this.http.get<PortalCatalogResponse>(url);
  }
}
