import { Injectable, signal } from '@angular/core';
import { PortalErrorReport, PortalTelemetryService } from '@nxseed2/contracts';

const MAX_RECENT_ERRORS = 50;

@Injectable({ providedIn: 'root' })
export class PortalTelemetryCenter implements PortalTelemetryService {
  private readonly recentErrorsState = signal<readonly PortalErrorReport[]>([]);
  private lastCorrelationId: string | null = null;

  readonly recentErrors = this.recentErrorsState.asReadonly();

  recordError(report: PortalErrorReport): void {
    this.recentErrorsState.update((list) =>
      [...list, report].slice(-MAX_RECENT_ERRORS),
    );
    console.error('[PortalError]', report);
  }

  getLastCorrelationId(): string | null {
    return this.lastCorrelationId;
  }

  setLastCorrelationId(correlationId: string): void {
    this.lastCorrelationId = correlationId;
  }

  clear(): void {
    this.recentErrorsState.set([]);
    this.lastCorrelationId = null;
  }
}
