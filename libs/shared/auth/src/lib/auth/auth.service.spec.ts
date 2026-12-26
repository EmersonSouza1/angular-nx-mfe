import { TestBed } from '@angular/core/testing';
import { PORTAL_EVENT_BUS } from '@nxseed2/contracts';
import { vi } from 'vitest';
import { AUTH_STORAGE_MODE, AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    sessionStorage.clear();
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
    expect(sessionStorage.getItem('portal.auth.user')).toBeNull();
  });

  it('persists user in sessionStorage and restores on a fresh AuthService instance', () => {
    const user = {
      id: 'user-2',
      name: 'Ana Silva',
      email: 'admin@portal.local',
      permissions: ['fiscal:read'],
      accessToken: 'jwt-456',
    };

    service.setUser(user);
    expect(sessionStorage.getItem('portal.auth.user')).toBeTruthy();

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const restoredService = TestBed.inject(AuthService);

    expect(restoredService.isAuthenticated()).toBe(true);
    expect(restoredService.currentUser()).toEqual(user);
  });

  it('keeps state strictly in memory when AUTH_STORAGE_MODE is "memory"', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: AUTH_STORAGE_MODE, useValue: 'memory' }],
    });
    const memoryService = TestBed.inject(AuthService);

    memoryService.setUser({
      id: 'user-mem',
      name: 'Memória',
      permissions: ['fiscal:read'],
    });

    expect(memoryService.isAuthenticated()).toBe(true);
    expect(sessionStorage.getItem('portal.auth.user')).toBeNull();
  });

  it('emits auth:login and auth:logout events and treats expired sessions as unauthenticated', () => {
    const emitSpy = vi.fn();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: PORTAL_EVENT_BUS, useValue: { emit: emitSpy } }],
    });
    const busService = TestBed.inject(AuthService);

    busService.setUser({
      id: 'user-exp',
      name: 'Expirado',
      permissions: ['fiscal:read'],
      expiresAt: Date.now() - 1000,
    });
    expect(emitSpy).toHaveBeenCalledWith({
      type: 'auth:login',
      userId: 'user-exp',
    });
    expect(busService.isAuthenticated()).toBe(false);
    expect(busService.isTokenExpired()).toBe(true);

    busService.clear('expired');
    expect(emitSpy).toHaveBeenCalledWith({
      type: 'auth:logout',
      reason: 'expired',
    });
  });
});
