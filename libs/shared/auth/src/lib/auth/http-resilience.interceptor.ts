import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { PORTAL_EVENT_BUS, PORTAL_NOTIFICATIONS } from '@nxseed2/contracts';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

function createCorrelationId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return `corr-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

export const httpResilienceInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const eventBus = inject(PORTAL_EVENT_BUS, { optional: true });
  const notifications = inject(PORTAL_NOTIFICATIONS, { optional: true });

  const requestWithCorrelation = req.headers.has('X-Correlation-Id')
    ? req
    : req.clone({
        setHeaders: {
          'X-Correlation-Id': createCorrelationId(),
        },
      });

  return next(requestWithCorrelation).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 401) {
          authService.clear();
          eventBus?.emit({ type: 'auth:unauthorized', source: req.url });
          void router.navigateByUrl('/login');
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
