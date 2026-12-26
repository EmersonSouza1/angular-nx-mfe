import { InjectionToken } from '@angular/core';

export interface PortalErrorReport {
  source: string;
  message: string;
  stack?: string;
  route?: string;
  correlationId?: string;
  timestamp: string;
}

export interface PortalTelemetryService {
  recordError(report: PortalErrorReport): void;
  getLastCorrelationId(): string | null;
  setLastCorrelationId(correlationId: string): void;
}

export const PORTAL_TELEMETRY = new InjectionToken<PortalTelemetryService>(
  'PORTAL_TELEMETRY',
);
