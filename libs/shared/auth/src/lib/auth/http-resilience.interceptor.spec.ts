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
import {
  PORTAL_EVENT_BUS,
  PORTAL_NOTIFICATIONS,
  PORTAL_TELEMETRY,
} from '@nxseed2/contracts';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AUTH_PROVIDER } from './auth.provider';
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
  const setCorrelationSpy = vi.fn();

  beforeEach(() => {
    sessionStorage.clear();
    emitSpy.mockReset();
    notifySpy.mockReset();
    setCorrelationSpy.mockReset();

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
        {
          provide: PORTAL_TELEMETRY,
          useValue: {
            recordError: vi.fn(),
            getLastCorrelationId: vi.fn(() => null),
            setLastCorrelationId: setCorrelationSpy,
          },
        },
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
    const correlationId = req.request.headers.get('X-Correlation-Id');
    expect(correlationId).toBeTruthy();
    expect(setCorrelationSpy).toHaveBeenCalledWith(correlationId);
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

  it('refreshes session and replays the request once on 401 when refresh is supported', async () => {
    const refreshSpy = vi.fn().mockReturnValue(
      of({
        id: '1',
        name: 'Ana',
        permissions: ['fiscal:read'],
        accessToken: 'fresh-token',
      }),
    );

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'login', component: DummyComponent }]),
        provideHttpClient(withInterceptors([httpResilienceInterceptor])),
        provideHttpClientTesting(),
        {
          provide: AUTH_PROVIDER,
          useValue: { login: vi.fn(), refresh: refreshSpy },
        },
        { provide: PORTAL_EVENT_BUS, useValue: { emit: emitSpy } },
      ],
    });

    const localHttp = TestBed.inject(HttpClient);
    const localHttpMock = TestBed.inject(HttpTestingController);
    const localAuth = TestBed.inject(AuthService);

    let result: unknown;
    localHttp.get('/api/data').subscribe((res) => (result = res));

    const firstReq = localHttpMock.expectOne('/api/data');
    firstReq.flush('Expired', { status: 401, statusText: 'Unauthorized' });

    const replayReq = localHttpMock.expectOne('/api/data');
    expect(replayReq.request.headers.get('Authorization')).toBe(
      'Bearer fresh-token',
    );
    replayReq.flush({ ok: true });

    expect(refreshSpy).toHaveBeenCalledTimes(1);
    expect(localAuth.getAccessToken()).toBe('fresh-token');
    expect(result).toEqual({ ok: true });
    localHttpMock.verify();
  });

  it('clears auth and redirects to /login when refresh fails on 401', async () => {
    const refreshSpy = vi
      .fn()
      .mockReturnValue(throwError(() => new Error('refresh failed')));

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'login', component: DummyComponent }]),
        provideHttpClient(withInterceptors([httpResilienceInterceptor])),
        provideHttpClientTesting(),
        {
          provide: AUTH_PROVIDER,
          useValue: { login: vi.fn(), refresh: refreshSpy },
        },
        { provide: PORTAL_EVENT_BUS, useValue: { emit: emitSpy } },
      ],
    });

    const localHttp = TestBed.inject(HttpClient);
    const localHttpMock = TestBed.inject(HttpTestingController);
    const localRouter = TestBed.inject(Router);

    localHttp.get('/api/data').subscribe({ error: () => undefined });

    const firstReq = localHttpMock.expectOne('/api/data');
    firstReq.flush('Expired', { status: 401, statusText: 'Unauthorized' });

    await vi.waitFor(() => {
      expect(localRouter.url).toBe('/login');
    });
    expect(refreshSpy).toHaveBeenCalledTimes(1);
    localHttpMock.verify();
  });
});
