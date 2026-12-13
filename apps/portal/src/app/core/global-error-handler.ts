import { ErrorHandler, inject, Injectable } from '@angular/core';
import { PORTAL_EVENT_BUS, PORTAL_NOTIFICATIONS } from '@nxseed2/contracts';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly notifications = inject(PORTAL_NOTIFICATIONS, {
    optional: true,
  });
  private readonly eventBus = inject(PORTAL_EVENT_BUS, { optional: true });

  handleError(error: unknown): void {
    const normalized =
      error instanceof Error ? error : new Error(String(error));
    const source = this.detectSource(normalized);

    console.error('[PortalError]', {
      source,
      message: normalized.message,
      stack: normalized.stack,
    });

    this.eventBus?.emit({
      type: 'mfe:error',
      remoteName: source,
      message: normalized.message,
    });

    this.notifications?.notify({
      type: 'error',
      title:
        source === 'portal' ? 'Erro inesperado' : `Erro no módulo ${source}`,
      message: 'Ocorreu uma falha inesperada. Tente novamente.',
    });
  }

  private detectSource(error: Error): string {
    const stack = error.stack ?? '';
    if (stack.includes('mfe-fiscal') || stack.includes(':4201')) {
      return 'mfe-fiscal';
    }
    return 'portal';
  }
}
