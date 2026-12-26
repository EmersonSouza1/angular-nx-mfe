import { PortalRuntimeConfig } from '@nxseed2/contracts';
import { buildPortalRoutes } from './portal-routes.factory';

function createBaseConfig(): PortalRuntimeConfig {
  return {
    environment: {
      name: 'test',
      label: 'Teste',
      production: false,
    },
    federationManifestUrl: '/assets/federation.manifest.json',
    apiUrl: 'http://localhost/api',
    apiVersion: 'v1',
    rootUrl: 'http://localhost:4200',
    systemId: 'portal',
    apiCore: 'http://localhost/core',
    apiNotificationUrl: 'http://localhost/notifications',
    systemExternalCode: 'PORTAL',
    auth: {
      clientId: 'client',
      authority: 'http://localhost/auth',
      redirectUri: 'http://localhost:4200',
    },
  };
}

describe('buildPortalRoutes', () => {
  it('builds core routes and dynamic remote routes from runtime config', () => {
    const routes = buildPortalRoutes({
      ...createBaseConfig(),
      modules: [
        {
          id: 'fiscal',
          label: 'Fiscal',
          route: '/fiscal',
          requiredPermission: 'fiscal:read',
          remote: {
            remoteName: 'mfe-fiscal',
            exposedModule: './routes',
            exportName: 'MFE_FISCAL_ROUTES',
          },
          children: [
            {
              id: 'fiscal-obligations',
              label: 'Obrigações',
              route: '/fiscal/obrigacoes',
              requiredPermission: 'fiscal:read',
            },
          ],
        },
        {
          id: 'local-only',
          label: 'Local',
          route: '/local',
        },
      ],
    });

    const paths = routes.map((route) => route.path);
    expect(paths).toEqual(['login', '', 'acesso-negado', 'fiscal', '**']);

    const fiscalRoute = routes.find((route) => route.path === 'fiscal');
    expect(fiscalRoute?.canActivate).toHaveLength(2);
    expect(fiscalRoute?.canActivateChild).toHaveLength(1);
    expect(typeof fiscalRoute?.loadChildren).toBe('function');
  });
});
