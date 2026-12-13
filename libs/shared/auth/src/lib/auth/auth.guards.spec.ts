import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { authGuard, permissionGuard } from './auth.guards';
import { AuthService } from './auth.service';

describe('auth guards', () => {
  let authService: AuthService;
  let router: Router;
  const route = {} as ActivatedRouteSnapshot;
  const state = {} as RouterStateSnapshot;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  it('authGuard redirects to "/" when unauthenticated and allows when authenticated', () => {
    const denied = TestBed.runInInjectionContext(() => authGuard(route, state));
    expect(denied).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(denied as UrlTree)).toBe('/');

    authService.setUser({ id: '1', name: 'User', permissions: [] });
    const allowed = TestBed.runInInjectionContext(() =>
      authGuard(route, state),
    );
    expect(allowed).toBe(true);
  });

  it('permissionGuard redirects to fallback route when missing permission and allows when present', () => {
    const guard = permissionGuard('fiscal:read', '/acesso-negado');

    const denied = TestBed.runInInjectionContext(() => guard(route, state));
    expect(denied).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(denied as UrlTree)).toBe('/acesso-negado');

    authService.setUser({
      id: '1',
      name: 'User',
      permissions: ['fiscal:read'],
    });
    const allowed = TestBed.runInInjectionContext(() => guard(route, state));
    expect(allowed).toBe(true);
  });
});
