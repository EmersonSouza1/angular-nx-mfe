import {
  HttpContextToken,
  HttpErrorResponse,
  HttpInterceptorFn,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  PORTAL_EVENT_BUS,
  PORTAL_NOTIFICATIONS,
  PORTAL_TELEMETRY,
} from '@nxseed2/contracts';
import { catchError, switchMap, throwError } from 'rxjs';
import { AUTH_PROVIDER } from './auth.provider';
import { AuthService } from './auth.service';

const AUTH_RETRY_ATTEMPTED = new HttpContextToken<boolean>(() => false);

function createCorrelationId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return `corr-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

function isAuthLifecycleUrl(url: string): boolean {
  return /\/auth\/(login|refresh|logout)(\?|$)/.test(url);
}

export const httpResilienceInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const authProvider = inject(AUTH_PROVIDER, { optional: true });
  const router = inject(Router);
  const eventBus = inject(PORTAL_EVENT_BUS, { optional: true });
  const notifications = inject(PORTAL_NOTIFICATIONS, { optional: true });
  const telemetry = inject(PORTAL_TELEMETRY, { optional: true });

  const existingCorrelationId = req.headers.get('X-Correlation-Id');
  const correlationId = existingCorrelationId ?? createCorrelationId();
  telemetry?.setLastCorrelationId(correlationId);

  const requestWithCorrelation = existingCorrelationId
    ? req
    : req.clone({
        setHeaders: {
          'X-Correlation-Id': correlationId,
        },
      });

  const handleUnauthorized = (error: HttpErrorResponse) => {
    authService.clear('unauthorized');
    eventBus?.emit({ type: 'auth:unauthorized', source: req.url });
    void router.navigateByUrl('/login');
    return throwError(() => error);
  };

  return next(requestWithCorrelation).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 401) {
          const canRefresh =
            typeof authProvider?.refresh === 'function' &&
            !requestWithCorrelation.context.get(AUTH_RETRY_ATTEMPTED) &&
            !isAuthLifecycleUrl(req.url);

          if (canRefresh && authProvider?.refresh) {
            return authProvider.refresh().pipe(
              switchMap((refreshedUser) => {
                authService.setUser(refreshedUser);
                const retryHeaders = refreshedUser.accessToken
                  ? { Authorization: `Bearer ${refreshedUser.accessToken}` }
                  : undefined;
                const retriedRequest = requestWithCorrelation.clone({
                  ...(retryHeaders ? { setHeaders: retryHeaders } : {}),
                  context: requestWithCorrelation.context.set(
                    AUTH_RETRY_ATTEMPTED,
                    true,
                  ),
                });
                return next(retriedRequest);
              }),
              catchError(() => handleUnauthorized(error)),
            );
          }

          return handleUnauthorized(error);
        } else if (error.status === 403) {
          notifications?.notify({
            type: 'warning',
            title: 'Acesso negado',
            message: 'Você não possui permissão para executar esta operação.',
          });
          void router.navigateByUrl('/acesso-negado');
        }
      }

      return throwError(() => error);
    }),
  );
};
