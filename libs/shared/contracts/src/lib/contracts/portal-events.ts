import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';

export type PortalEvent =
  | { type: 'auth:login'; userId: string }
  | { type: 'auth:logout'; reason: 'manual' | 'unauthorized' | 'expired' }
  | { type: 'auth:unauthorized'; source?: string }
  | {
      type: 'mfe:error';
      remoteName: string;
      message: string;
      correlationId?: string;
    }
  | { type: 'navigation:title'; title: string }
  | { type: 'portal:catalog-updated'; moduleCount: number };

export interface PortalEventBus {
  readonly events$: Observable<PortalEvent>;
  emit(event: PortalEvent): void;
}

export const PORTAL_EVENT_BUS = new InjectionToken<PortalEventBus>(
  'PORTAL_EVENT_BUS',
);
