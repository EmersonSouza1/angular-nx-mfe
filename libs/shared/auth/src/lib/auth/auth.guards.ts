import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { PortalModule } from '@nxseed2/contracts';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.isAuthenticated()
    ? true
    : router.createUrlTree(['/login']);
};

export const guestGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.isAuthenticated() ? router.createUrlTree(['/']) : true;
};

export function permissionGuard(
  requiredPermission: string,
  fallbackRoute = '/acesso-negado',
): CanActivateFn {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) {
      return router.createUrlTree(['/login']);
    }

    return authService.hasPermission(requiredPermission)
      ? true
      : router.createUrlTree([fallbackRoute]);
  };
}

function normalizePath(url: string): string {
  const withoutQuery = url.split(/[?#]/)[0] ?? '/';
  const trimmed = withoutQuery.replace(/\/+$/, '');
  return trimmed === ''
    ? '/'
    : trimmed.startsWith('/')
      ? trimmed
      : `/${trimmed}`;
}

function flattenModules(modules: readonly PortalModule[]): PortalModule[] {
  const result: PortalModule[] = [];
  for (const mod of modules) {
    result.push(mod);
    if (mod.children?.length) {
      result.push(...flattenModules(mod.children));
    }
  }
  return result;
}

export function childPermissionGuard(
  children: readonly PortalModule[],
  fallbackRoute = '/acesso-negado',
): CanActivateChildFn {
  const flattened = flattenModules(children).filter((mod) =>
    Boolean(mod.requiredPermission),
  );

  return (_childRoute, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) {
      return router.createUrlTree(['/login']);
    }

    const targetPath = normalizePath(state.url);
    const matching = flattened
      .filter((mod) => {
        const modPath = normalizePath(mod.route);
        return targetPath === modPath || targetPath.startsWith(`${modPath}/`);
      })
      .sort(
        (a, b) => normalizePath(b.route).length - normalizePath(a.route).length,
      )[0];

    if (!matching?.requiredPermission) {
      return true;
    }

    return authService.hasPermission(matching.requiredPermission)
      ? true
      : router.createUrlTree([fallbackRoute]);
  };
}
