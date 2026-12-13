import { LocationStrategy, registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  ErrorHandler,
  inject,
  LOCALE_ID,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideRouter, ROUTES } from '@angular/router';
import {
  AUTH_PROVIDER,
  AUTH_STORAGE_MODE,
  authInterceptor,
  HttpAuthProvider,
  httpResilienceInterceptor,
  LocalAuthProvider,
} from '@nxseed2/auth';
import { PORTAL_EVENT_BUS, PORTAL_NOTIFICATIONS } from '@nxseed2/contracts';
import { GlobalErrorHandler } from './core/global-error-handler';
import { HiddenPathLocationStrategy } from './core/hidden-path-location-strategy';
import { PortalEventBusService } from './core/portal-event-bus.service';
import { PortalNotificationCenter } from './core/portal-notifications.service';
import { buildPortalRoutes } from './core/portal-routes.factory';
import {
  getPortalRuntimeConfig,
  PORTAL_RUNTIME_CONFIG,
} from './core/runtime-config';

registerLocaleData(localePt, 'pt-BR');

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideBrowserGlobalErrorListeners(),
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    provideRouter([]),
    {
      provide: ROUTES,
      multi: true,
      useFactory: () => buildPortalRoutes(inject(PORTAL_RUNTIME_CONFIG)),
    },
    { provide: LocationStrategy, useClass: HiddenPathLocationStrategy },
    provideHttpClient(
      withInterceptors([authInterceptor, httpResilienceInterceptor]),
    ),
    {
      provide: PORTAL_RUNTIME_CONFIG,
      useFactory: getPortalRuntimeConfig,
    },
    {
      provide: AUTH_STORAGE_MODE,
      useFactory: () =>
        inject(PORTAL_RUNTIME_CONFIG).environment.production
          ? 'memory'
          : 'session',
    },
    {
      provide: AUTH_PROVIDER,
      useFactory: () =>
        inject(PORTAL_RUNTIME_CONFIG).authMode === 'http'
          ? inject(HttpAuthProvider)
          : inject(LocalAuthProvider),
    },
    {
      provide: PORTAL_NOTIFICATIONS,
      useExisting: PortalNotificationCenter,
    },
    {
      provide: PORTAL_EVENT_BUS,
      useExisting: PortalEventBusService,
    },
    {
      provide: ErrorHandler,
      useClass: GlobalErrorHandler,
    },
  ],
};
