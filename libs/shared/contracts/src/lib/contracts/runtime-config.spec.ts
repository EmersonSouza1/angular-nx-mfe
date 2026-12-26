import { TestBed } from '@angular/core/testing';
import { PORTAL_RUNTIME_CONFIG, PortalRuntimeConfig } from './runtime-config';

describe('PORTAL_RUNTIME_CONFIG', () => {
  it('can be provided and injected via TestBed', () => {
    const config: PortalRuntimeConfig = {
      environment: { name: 'test', label: 'Teste', production: false },
      federationManifestUrl: '/assets/federation.manifest.json',
      apiUrl: 'http://localhost/api',
      apiVersion: 'v1',
      rootUrl: 'http://localhost:4200',
      systemId: 'portal-test',
      apiCore: 'http://localhost/core',
      apiNotificationUrl: 'http://localhost/notifications',
      systemExternalCode: 'PORTAL_TEST',
      auth: {
        clientId: 'client-id',
        authority: 'http://localhost/auth',
        redirectUri: 'http://localhost:4200',
      },
    };

    TestBed.configureTestingModule({
      providers: [{ provide: PORTAL_RUNTIME_CONFIG, useValue: config }],
    });

    expect(TestBed.inject(PORTAL_RUNTIME_CONFIG)).toEqual(config);
  });
});
