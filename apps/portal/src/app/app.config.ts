import { LocationStrategy, registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  ErrorHandler,
  inject,
  LOCALE_ID,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideRouter, Router, ROUTES } from '@angular/router';
import {
  AUTH_PROVIDER,
  AUTH_STORAGE_MODE,
  authInterceptor,
  AuthService,
  BffAuthProvider,
  HttpAuthProvider,
  httpResilienceInterceptor,
  LocalAuthProvider,
} from '@nxseed2/auth';
import {
  PORTAL_EVENT_BUS,
  PORTAL_NOTIFICATIONS,
  PORTAL_TELEMETRY,
} from '@nxseed2/contracts';
import { firstValueFrom } from 'rxjs';
import { GlobalErrorHandler } from './core/global-error-handler';
import { HiddenPathLocationStrategy } from './core/hidden-path-location-strategy';
import { PortalEventBusService } from './core/portal-event-bus.service';
import {
  DemoPortalCatalogProvider,
  HttpPortalCatalogProvider,
  PORTAL_CATALOG_PROVIDER,
} from './core/portal-catalog.provider';
import { PortalModuleRegistryService } from './core/portal-module-registry.service';
import { PortalNotificationCenter } from './core/portal-notifications.service';
import { buildPortalRoutes } from './core/portal-routes.factory';
import { PortalTelemetryCenter } from './core/portal-telemetry.service';
import { PORTAL_REMOTE_RETRY } from './core/remote-retry.token';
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
    {
      provide: PORTAL_REMOTE_RETRY,
      useFactory: () => {
        const router = inject(Router);
        const config = inject(PORTAL_RUNTIME_CONFIG);
        const moduleRegistry = inject(PortalModuleRegistryService);
        return async (targetUrl: string) => {
          router.resetConfig(
            buildPortalRoutes(config, moduleRegistry.modules()),
          );
          return router.navigateByUrl(targetUrl, { replaceUrl: true });
        };
      },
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
      useFactory: () => {
        const config = inject(PORTAL_RUNTIME_CONFIG);
        return config.environment.production || config.authMode === 'bff'
          ? 'memory'
          : 'session';
      },
    },
    {
      provide: AUTH_PROVIDER,
      useFactory: () => {
        const config = inject(PORTAL_RUNTIME_CONFIG);
        const mode = config.authMode ?? 'local';
        if (mode === 'bff') {
          return inject(BffAuthProvider);
        }
        if (mode === 'http') {
          return inject(HttpAuthProvider);
        }
        if (config.environment.production) {
          throw new Error(
            'authMode "local" não é permitido em produção. Configure "http" ou "bff".',
          );
        }
        return inject(LocalAuthProvider);
      },
    },
    {
      provide: PORTAL_CATALOG_PROVIDER,
      useFactory: () => {
        const config = inject(PORTAL_RUNTIME_CONFIG);
        return (config.dataSourceMode ?? 'demo') === 'http'
          ? inject(HttpPortalCatalogProvider)
          : inject(DemoPortalCatalogProvider);
      },
    },
    provideAppInitializer(async () => {
      const authProvider = inject(AUTH_PROVIDER);
      const authService = inject(AuthService);
      const moduleRegistry = inject(PortalModuleRegistryService);
      if (authProvider.restoreSession && !authService.isAuthenticated()) {
        const user = await firstValueFrom(authProvider.restoreSession());
        if (user) {
          authService.setUser(user);
        }
      }
      if (authService.isAuthenticated()) {
        await moduleRegistry.syncCatalog();
      }
    }),
    {
      provide: PORTAL_NOTIFICATIONS,
      useExisting: PortalNotificationCenter,
    },
    {
      provide: PORTAL_EVENT_BUS,
      useExisting: PortalEventBusService,
    },
    {
      provide: PORTAL_TELEMETRY,
      useExisting: PortalTelemetryCenter,
    },
    {
      provide: ErrorHandler,
      useClass: GlobalErrorHandler,
    },
  ],
};
