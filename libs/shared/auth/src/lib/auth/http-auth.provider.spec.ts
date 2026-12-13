import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { PORTAL_RUNTIME_CONFIG } from '@nxseed2/contracts';
import { HttpAuthProvider } from './http-auth.provider';

describe('HttpAuthProvider', () => {
  let provider: HttpAuthProvider;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: PORTAL_RUNTIME_CONFIG,
          useValue: { apiUrl: 'http://localhost:8080/api/' },
        },
      ],
    });

    provider = TestBed.inject(HttpAuthProvider);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('posts credentials to apiUrl/auth/login and returns user', () => {
    let resolvedName = '';
    provider
      .login({ email: 'ana@portal.local', password: 'secret' })
      .subscribe((user) => {
        resolvedName = user.name;
      });

    const req = httpMock.expectOne('http://localhost:8080/api/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      email: 'ana@portal.local',
      password: 'secret',
    });
    req.flush({
      id: '1',
      name: 'Ana',
      permissions: ['fiscal:read'],
      accessToken: 'jwt-token',
    });

    expect(resolvedName).toBe('Ana');
  });
});
