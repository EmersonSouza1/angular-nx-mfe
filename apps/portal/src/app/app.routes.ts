import { Route } from '@angular/router';
import { permissionGuard } from '@nxseed2/auth';
import { AccessDeniedComponent } from './core/access-denied.component';
import { loadRemoteRoutes } from './core/remote-routes.loader';
import { HomeComponent } from './home.component';

export const appRoutes: Route[] = [
  { path: '', pathMatch: 'full', component: HomeComponent },
  { path: 'acesso-negado', component: AccessDeniedComponent },
  {
    path: 'fiscal',
    canActivate: [permissionGuard('fiscal:read', '/acesso-negado')],
    loadChildren: () =>
      loadRemoteRoutes('mfe-fiscal', './routes', 'MFE_FISCAL_ROUTES', 'Fiscal'),
  },
  { path: '**', redirectTo: '' },
];
