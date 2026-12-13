import { Route } from '@angular/router';
import { authGuard, guestGuard, permissionGuard } from '@nxseed2/auth';
import { AccessDeniedComponent } from './core/access-denied.component';
import { LoginComponent } from './core/login.component';
import { loadRemoteRoutes } from './core/remote-routes.loader';
import { HomeComponent } from './home.component';

export const appRoutes: Route[] = [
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
  {
    path: 'fiscal',
    canActivate: [authGuard, permissionGuard('fiscal:read', '/acesso-negado')],
    loadChildren: () =>
      loadRemoteRoutes('mfe-fiscal', './routes', 'MFE_FISCAL_ROUTES', 'Fiscal'),
  },
  { path: '**', redirectTo: '' },
];
