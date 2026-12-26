import { InjectionToken } from '@angular/core';

export type PortalRemoteRetryFn = (targetUrl: string) => Promise<boolean>;

export const PORTAL_REMOTE_RETRY = new InjectionToken<PortalRemoteRetryFn>(
  'PORTAL_REMOTE_RETRY',
);
