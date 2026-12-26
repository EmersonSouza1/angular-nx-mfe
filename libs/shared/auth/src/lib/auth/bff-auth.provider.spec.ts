import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { PORTAL_RUNTIME_CONFIG } from '@nxseed2/contracts';
import { firstValueFrom } from 'rxjs';
import { BffAuthProvider } from './bff-auth.provider';

describe('BffAuthProvider', () => {
  let provider: BffAuthProvider;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: PORTAL_RUNTIME_CONFIG,
          useValue: { apiUrl: 'https://api.corp.local/api/' },
        },
      ],
    });

    provider = TestBed.inject(BffAuthProvider);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('uses withCredentials and strips accessToken on login and restoreSession', async () => {
    const loginPromise = firstValueFrom(
      provider.login({ email: 'ana@corp.local', password: 'secret' }),
    );
    const loginReq = httpMock.expectOne(
      'https://api.corp.local/api/auth/login',
    );
    expect(loginReq.request.withCredentials).toBe(true);
    loginReq.flush({
      id: 'u1',
      name: 'Ana',
      permissions: ['fiscal:read'],
      accessToken: 'should-not-remain-in-js',
    });

    const user = await loginPromise;
    expect(user).toEqual({
      id: 'u1',
      name: 'Ana',
      permissions: ['fiscal:read'],
    });

    const restorePromise = firstValueFrom(provider.restoreSession());
    const meReq = httpMock.expectOne('https://api.corp.local/api/auth/me');
    expect(meReq.request.withCredentials).toBe(true);
    meReq.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(await restorePromise).toBeNull();
  });
});
