import { ErrorHandler, inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import {
  PORTAL_EVENT_BUS,
  PORTAL_NOTIFICATIONS,
  PORTAL_TELEMETRY,
} from '@nxseed2/contracts';
import { getFederationManifest, PORTAL_RUNTIME_CONFIG } from './runtime-config';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly notifications = inject(PORTAL_NOTIFICATIONS, {
    optional: true,
  });
  private readonly eventBus = inject(PORTAL_EVENT_BUS, { optional: true });
  private readonly telemetry = inject(PORTAL_TELEMETRY, { optional: true });
  private readonly runtimeConfig = inject(PORTAL_RUNTIME_CONFIG, {
    optional: true,
  });
  private readonly router = inject(Router, { optional: true });

  handleError(error: unknown): void {
    const normalized =
      error instanceof Error ? error : new Error(String(error));
    const source = this.detectSource(normalized);
    const correlationId = this.telemetry?.getLastCorrelationId() ?? undefined;
    const report = {
      source,
      message: normalized.message,
      stack: normalized.stack,
      route: this.router?.url,
      correlationId,
      timestamp: new Date().toISOString(),
    };

    if (this.telemetry) {
      this.telemetry.recordError(report);
    } else {
      console.error('[PortalError]', report);
    }

    this.eventBus?.emit({
      type: 'mfe:error',
      remoteName: source,
      message: normalized.message,
      ...(correlationId ? { correlationId } : {}),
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

    const manifest = getFederationManifest();
    for (const [remoteName, remoteEntryUrl] of Object.entries(manifest)) {
      if (stack.includes(remoteName)) {
        return remoteName;
      }

      const baseUrl = remoteEntryUrl.replace(/\/remoteEntry\.json(\?.*)?$/, '');
      if (baseUrl && stack.includes(baseUrl)) {
        return remoteName;
      }

      try {
        const origin = new URL(remoteEntryUrl).origin;
        if (origin && stack.includes(origin)) {
          return remoteName;
        }
      } catch {
        // Ignora URLs relativas não parseáveis isoladamente.
      }
    }

    for (const mod of this.runtimeConfig?.modules ?? []) {
      const remoteName = mod.remote?.remoteName;
      if (remoteName && stack.includes(remoteName)) {
        return remoteName;
      }
    }

    const currentUrl = this.router?.url?.split(/[?#]/)[0] ?? '';
    for (const mod of this.runtimeConfig?.modules ?? []) {
      const remoteName = mod.remote?.remoteName;
      if (!remoteName) {
        continue;
      }
      const routePrefix = mod.route.replace(/\/+$/, '');
      if (
        routePrefix &&
        (currentUrl === routePrefix || currentUrl.startsWith(`${routePrefix}/`))
      ) {
        return remoteName;
      }
    }

    return 'portal';
  }
}
