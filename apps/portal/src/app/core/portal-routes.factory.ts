import { Route } from '@angular/router';
import {
  authGuard,
  childPermissionGuard,
  guestGuard,
  permissionGuard,
} from '@nxseed2/auth';
import { PortalRuntimeConfig } from '@nxseed2/contracts';
import { HomeComponent } from '../home.component';
import { AccessDeniedComponent } from './access-denied.component';
import { LoginComponent } from './login.component';
import { loadRemoteRoutes } from './remote-routes.loader';

export function buildPortalRoutes(config: PortalRuntimeConfig): Route[] {
  const remoteRoutes: Route[] = (config.modules ?? [])
    .filter((mod) => mod.remote !== undefined)
    .map((mod) => {
      const remote = mod.remote!;
      const path = mod.route.replace(/^\/+/, '');
      const guards = mod.requiredPermission
        ? [authGuard, permissionGuard(mod.requiredPermission, '/acesso-negado')]
        : [authGuard];
      const childGuards = mod.children?.length
        ? [childPermissionGuard(mod.children, '/acesso-negado')]
        : undefined;

      return {
        path,
        canActivate: guards,
        ...(childGuards ? { canActivateChild: childGuards } : {}),
        loadChildren: () =>
          loadRemoteRoutes(
            remote.remoteName,
            remote.exposedModule,
            remote.exportName,
            mod.label,
            { remoteRoute: mod.route },
          ),
      };
    });

  return [
    { path: 'login', canActivate: [guestGuard], component: LoginComponent },
    {
      path: '',
      pathMatch: 'full',
      canActivate: [authGuard],
      component: HomeComponent,
    },
    {
      path: 'acesso-negado',
      canActivate: [authGuard],
      component: AccessDeniedComponent,
    },
    ...remoteRoutes,
    { path: '**', redirectTo: '' },
  ];
}
