import { LocationStrategy, registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  LOCALE_ID,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { authInterceptor, AuthService } from '@nxseed2/auth';
import { appRoutes } from './app.routes';
import { HiddenPathLocationStrategy } from './core/hidden-path-location-strategy';
import {
  getPortalRuntimeConfig,
  PORTAL_RUNTIME_CONFIG,
} from './core/runtime-config';

registerLocaleData(localePt, 'pt-BR');

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    provideRouter(appRoutes),
    { provide: LocationStrategy, useClass: HiddenPathLocationStrategy },
    provideHttpClient(withInterceptors([authInterceptor])),
    {
      provide: PORTAL_RUNTIME_CONFIG,
      useFactory: getPortalRuntimeConfig,
    },
    provideAppInitializer(() => {
      const runtimeConfig = inject(PORTAL_RUNTIME_CONFIG);
      const authService = inject(AuthService);

      if (
        !runtimeConfig.environment.production &&
        !authService.isAuthenticated()
      ) {
        authService.setUser({
          id: 'local-dev',
          name: 'Usuário Local',
          permissions: ['fiscal:read'],
        });
      }
    }),
  ],
};
