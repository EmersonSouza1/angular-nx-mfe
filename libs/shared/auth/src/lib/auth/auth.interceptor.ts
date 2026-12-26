import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { PORTAL_RUNTIME_CONFIG } from '@nxseed2/contracts';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const runtimeConfig = inject(PORTAL_RUNTIME_CONFIG, { optional: true });

  if (runtimeConfig?.authMode === 'bff') {
    const apiOrigins = [
      runtimeConfig.apiUrl,
      runtimeConfig.apiCore,
      runtimeConfig.apiNotificationUrl,
    ].filter(Boolean);
    const isApiRequest =
      req.url.startsWith('/api') ||
      apiOrigins.some((origin) => req.url.startsWith(origin));

    return next(
      isApiRequest && !req.withCredentials
        ? req.clone({ withCredentials: true })
        : req,
    );
  }

  const token = authService.getAccessToken();

  if (
    !token ||
    authService.isTokenExpired() ||
    req.headers.has('Authorization')
  ) {
    return next(req);
  }

  const authorizedRequest = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });

  return next(authorizedRequest);
};
