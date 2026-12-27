import { InjectionToken } from '@angular/core';
import { PortalModule } from './module-contracts';

export interface RuntimeEnvironmentInfo {
  name: string;
  label: string;
  production: boolean;
}

export interface RuntimeAuthConfig {
  clientId: string;
  authority: string;
  redirectUri: string;
}

export type PortalAuthMode = 'local' | 'http' | 'bff';
export type PortalDataSourceMode = 'demo' | 'http';

export interface PortalRuntimeConfig {
  environment: RuntimeEnvironmentInfo;
  federationManifestUrl: string;
  apiUrl: string;
  apiVersion: string;
  rootUrl: string;
  systemId: string;
  apiCore: string;
  apiNotificationUrl: string;
  systemExternalCode: string;
  auth: RuntimeAuthConfig;
  authMode?: PortalAuthMode;
  dataSourceMode?: PortalDataSourceMode;
  catalogUrl?: string;
  modules?: readonly PortalModule[];
}

export const PORTAL_RUNTIME_CONFIG = new InjectionToken<PortalRuntimeConfig>(
  'PORTAL_RUNTIME_CONFIG',
);
