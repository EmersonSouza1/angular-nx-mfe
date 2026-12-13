import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { PORTAL_EVENT_BUS, PORTAL_NOTIFICATIONS } from '@nxseed2/contracts';
import { vi } from 'vitest';
import { AuthService } from './auth.service';
import { httpResilienceInterceptor } from './http-resilience.interceptor';

@Component({ standalone: true, template: '' })
class DummyComponent {}

describe('httpResilienceInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let router: Router;
  const emitSpy = vi.fn();
  const notifySpy = vi.fn();

  beforeEach(() => {
    sessionStorage.clear();
    emitSpy.mockReset();
    notifySpy.mockReset();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', component: DummyComponent },
          { path: 'acesso-negado', component: DummyComponent },
        ]),
        provideHttpClient(withInterceptors([httpResilienceInterceptor])),
        provideHttpClientTesting(),
        { provide: PORTAL_EVENT_BUS, useValue: { emit: emitSpy } },
        { provide: PORTAL_NOTIFICATIONS, useValue: { notify: notifySpy } },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('adds X-Correlation-Id header to outgoing requests', () => {
    http.get('/api/items').subscribe();

    const req = httpMock.expectOne('/api/items');
    expect(req.request.headers.get('X-Correlation-Id')).toBeTruthy();
    req.flush([]);
  });

  it('clears auth, emits unauthorized event, and navigates to /login on 401', async () => {
    authService.setUser({ id: '1', name: 'Ana', permissions: ['fiscal:read'] });

    http.get('/api/protected').subscribe({ error: () => undefined });

    const req = httpMock.expectOne('/api/protected');
    req.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    await vi.waitFor(() => {
      expect(router.url).toBe('/login');
    });
    expect(authService.isAuthenticated()).toBe(false);
    expect(emitSpy).toHaveBeenCalledWith({
      type: 'auth:unauthorized',
      source: '/api/protected',
    });
  });

  it('notifies user and navigates to /acesso-negado on 403', async () => {
    http.get('/api/forbidden').subscribe({ error: () => undefined });

    const req = httpMock.expectOne('/api/forbidden');
    req.flush('Forbidden', { status: 403, statusText: 'Forbidden' });

    await vi.waitFor(() => {
      expect(router.url).toBe('/acesso-negado');
    });
    expect(notifySpy).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'warning', title: 'Acesso negado' }),
    );
  });
});
