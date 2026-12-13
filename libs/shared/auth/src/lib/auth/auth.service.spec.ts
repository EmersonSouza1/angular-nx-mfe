import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AuthService);
  });

  it('starts unauthenticated without permissions or token', () => {
    expect(service.currentUser()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.hasPermission('fiscal:read')).toBe(false);
    expect(service.hasAnyPermission(['fiscal:read', 'admin'])).toBe(false);
    expect(service.getAccessToken()).toBeNull();
  });

  it('updates authentication state, permissions, and token when setUser is called', () => {
    service.setUser({
      id: 'user-1',
      name: 'Maria',
      permissions: ['fiscal:read'],
      accessToken: 'jwt-123',
    });

    expect(service.isAuthenticated()).toBe(true);
    expect(service.hasPermission('fiscal:read')).toBe(true);
    expect(service.hasPermission('fiscal:write')).toBe(false);
    expect(service.hasAnyPermission(['fiscal:write', 'fiscal:read'])).toBe(
      true,
    );
    expect(service.getAccessToken()).toBe('jwt-123');
  });

  it('clears user state on clear()', () => {
    service.setUser({
      id: 'user-1',
      name: 'Maria',
      permissions: ['fiscal:read'],
      accessToken: 'jwt-123',
    });

    service.clear();

    expect(service.currentUser()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.getAccessToken()).toBeNull();
  });
});
