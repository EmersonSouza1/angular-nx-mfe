import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  LOCALE_ID,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
  signal,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { authInterceptor, httpResilienceInterceptor } from '@nxseed2/auth';
import {
  PORTAL_EVENT_BUS,
  PORTAL_NOTIFICATIONS,
  PORTAL_RUNTIME_CONFIG,
  PortalEvent,
  PortalNotification,
  PortalRuntimeConfig,
} from '@nxseed2/contracts';
import { Subject } from 'rxjs';
import { appRoutes } from './app.routes';

registerLocaleData(localePt, 'pt-BR');

const STANDALONE_RUNTIME_CONFIG: PortalRuntimeConfig = Object.freeze({
  environment: Object.freeze({
    name: 'standalone',
    label: 'MFE Fiscal (Standalone)',
    production: false,
  }),
  federationManifestUrl: '',
  apiUrl: 'http://localhost:8080/api',
  apiVersion: 'v1',
  rootUrl: 'http://localhost:4201',
  systemId: 'mfe-fiscal-standalone',
  apiCore: 'http://localhost:8080/core',
  apiNotificationUrl: 'http://localhost:8080/notifications',
  systemExternalCode: 'MFE_FISCAL',
  auth: Object.freeze({
    clientId: 'standalone',
    authority: 'http://localhost:4201',
    redirectUri: 'http://localhost:4201',
  }),
  authMode: 'local',
  dataSourceMode: 'demo',
});

function createStandaloneNotifications() {
  const items = signal<readonly PortalNotification[]>([]);
  let seq = 0;
  return {
    notifications: items.asReadonly(),
    notify: (input: Omit<PortalNotification, 'id'>) => {
      const id = `standalone-notif-${++seq}`;
      items.update((list) => [...list, { ...input, id }]);
      return id;
    },
    dismiss: (id: string) => {
      items.update((list) => list.filter((item) => item.id !== id));
    },
    clear: () => items.set([]),
  };
}

function createStandaloneEventBus() {
  const subject = new Subject<PortalEvent>();
  return {
    events$: subject.asObservable(),
    emit: (event: PortalEvent) => subject.next(event),
  };
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideBrowserGlobalErrorListeners(),
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    provideRouter(appRoutes),
    provideHttpClient(
      withInterceptors([authInterceptor, httpResilienceInterceptor]),
    ),
    { provide: PORTAL_RUNTIME_CONFIG, useValue: STANDALONE_RUNTIME_CONFIG },
    {
      provide: PORTAL_NOTIFICATIONS,
      useFactory: createStandaloneNotifications,
    },
    {
      provide: PORTAL_EVENT_BUS,
      useFactory: createStandaloneEventBus,
    },
  ],
};
