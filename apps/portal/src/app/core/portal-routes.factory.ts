import { Route } from '@angular/router';
import {
  authGuard,
  childPermissionGuard,
  guestGuard,
  permissionGuard,
} from '@nxseed2/auth';
import { PortalModule, PortalRuntimeConfig } from '@nxseed2/contracts';
import { createDynamicScreenRoute } from '@nxseed2/ui';
import { HomeComponent } from '../home.component';
import { AccessDeniedComponent } from './access-denied.component';
import { LoginComponent } from './login.component';
import { loadRemoteRoutes } from './remote-routes.loader';

function trimLeadingSlashes(route: string): string {
  return route.replace(/^\/+/, '').replace(/\/+$/, '');
}

function relativeChildPath(parentPath: string, childRoute: string): string {
  const normalizedChild = trimLeadingSlashes(childRoute);
  if (!parentPath) {
    return normalizedChild;
  }
  if (normalizedChild === parentPath) {
    return '';
  }
  if (normalizedChild.startsWith(`${parentPath}/`)) {
    return normalizedChild.slice(parentPath.length + 1);
  }
  return normalizedChild;
}

function moduleGuards(mod: PortalModule) {
  return mod.requiredPermission
    ? [authGuard, permissionGuard(mod.requiredPermission, '/acesso-negado')]
    : [authGuard];
}

function buildModuleRoute(mod: PortalModule): Route | null {
  const path = trimLeadingSlashes(mod.route);
  const guards = moduleGuards(mod);

  if (mod.remote !== undefined) {
    const remote = mod.remote;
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
          { remoteRoute: mod.route, remoteEntry: remote.remoteEntry },
        ),
    };
  }

  if (mod.dynamicScreen !== undefined) {
    return createDynamicScreenRoute(path, mod.dynamicScreen, {
      canActivate: guards,
      moduleLabel: mod.label,
    });
  }

  const dynamicChildren = (mod.children ?? []).filter(
    (
      child,
    ): child is PortalModule & {
      dynamicScreen: NonNullable<PortalModule['dynamicScreen']>;
    } => child.dynamicScreen !== undefined,
  );
  if (dynamicChildren.length > 0) {
    const childRoutes: Route[] = dynamicChildren.map((child) =>
      createDynamicScreenRoute(
        relativeChildPath(path, child.route),
        child.dynamicScreen,
        {
          canActivate: moduleGuards(child),
          moduleLabel: child.label,
        },
      ),
    );

    const hasIndexRoute = childRoutes.some((child) => child.path === '');
    if (!hasIndexRoute && childRoutes[0]?.path) {
      childRoutes.unshift({
        path: '',
        pathMatch: 'full',
        redirectTo: childRoutes[0].path,
      });
    }

    return {
      path,
      canActivate: guards,
      children: childRoutes,
    };
  }

  return null;
}

export function buildPortalRoutes(
  config: PortalRuntimeConfig,
  modulesOverride?: readonly PortalModule[],
): Route[] {
  const sourceModules = modulesOverride ?? config.modules ?? [];
  const moduleRoutes = sourceModules
    .map((mod) => buildModuleRoute(mod))
    .filter((route): route is Route => route !== null);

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
    ...moduleRoutes,
    { path: '**', redirectTo: '' },
  ];
}
