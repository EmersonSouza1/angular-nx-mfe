import { InjectionToken, Signal } from '@angular/core';

export type NotificationType = 'info' | 'success' | 'warning' | 'error';

export interface PortalNotification {
  id: string;
  type: NotificationType;
  message: string;
  title?: string;
  durationMs?: number;
}

export interface PortalNotificationService {
  readonly notifications: Signal<readonly PortalNotification[]>;
  notify(input: Omit<PortalNotification, 'id'>): string;
  dismiss(id: string): void;
  clear(): void;
}

export const PORTAL_NOTIFICATIONS =
  new InjectionToken<PortalNotificationService>('PORTAL_NOTIFICATIONS');
