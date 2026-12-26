import type { PortalRuntimeConfig } from '@nxseed2/contracts';
import { vi } from 'vitest';
import {
  getFederationManifest,
  getPortalRuntimeConfig,
  loadFederationManifest,
  loadPortalRuntimeConfig,
  resetFederationManifest,
  resetPortalRuntimeConfig,
} from './runtime-config.loader';

function createValidConfig(): PortalRuntimeConfig {
  return {
    environment: {
      name: 'local',
      label: 'Ambiente local',
      production: false,
    },
    federationManifestUrl: '/assets/federation.manifest.json',
    apiUrl: 'http://localhost:8080/api',
    apiVersion: 'v1',
    rootUrl: 'http://localhost:4200',
    systemId: 'portal-corporativo',
    apiCore: 'http://localhost:8080/core',
    apiNotificationUrl: 'http://localhost:8080/notifications',
    systemExternalCode: 'PORTAL',
    auth: {
      clientId: 'client-id',
      authority: 'https://login.microsoftonline.com/tenant',
      redirectUri: 'http://localhost:4200',
    },
  };
}

describe('runtime-config.loader', () => {
  beforeEach(() => {
    resetPortalRuntimeConfig();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    resetPortalRuntimeConfig();
    resetFederationManifest();
  });

  it('throws when getPortalRuntimeConfig is called before loading', () => {
    expect(() => getPortalRuntimeConfig()).toThrow(
      'A configuração de runtime ainda não foi carregada.',
    );
  });

  it('loads, validates, and deep-freezes the runtime config', async () => {
    const validConfig = createValidConfig();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => validConfig,
      }),
    );

    const loaded = await loadPortalRuntimeConfig('/portal-config.json');

    expect(loaded).toEqual(validConfig);
    expect(getPortalRuntimeConfig()).toBe(loaded);
    expect(Object.isFrozen(loaded)).toBe(true);
    expect(Object.isFrozen(loaded.environment)).toBe(true);
    expect(Object.isFrozen(loaded.auth)).toBe(true);
  });

  it('throws a descriptive error when HTTP response fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
      }),
    );

    await expect(
      loadPortalRuntimeConfig('/portal-config.json'),
    ).rejects.toThrow(
      'Não foi possível carregar /portal-config.json: HTTP 503',
    );
  });

  it('throws listing missing or invalid fields', async () => {
    const invalidConfig = {
      ...createValidConfig(),
      apiNotificationUrl: '   ',
      systemExternalCode: '',
      environment: {
        name: 'local',
        label: 'Ambiente local',
        production: 'false' as unknown as boolean,
      },
      auth: {
        clientId: '',
        authority: 'https://login.microsoftonline.com/tenant',
        redirectUri: 'http://localhost:4200',
      },
    };

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => invalidConfig,
      }),
    );

    await expect(loadPortalRuntimeConfig()).rejects.toThrow(
      'Configuração de runtime inválida: apiNotificationUrl, systemExternalCode, auth.clientId, environment.production',
    );
  });

  it('validates and freezes configured modules and remote entries', async () => {
    const configWithModules: PortalRuntimeConfig = {
      ...createValidConfig(),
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
              label: 'Obrigações fiscais',
              route: '/fiscal/obrigacoes',
              requiredPermission: 'fiscal:read',
            },
          ],
        },
      ],
    };

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => configWithModules,
      }),
    );

    const loaded = await loadPortalRuntimeConfig();
    expect(Object.isFrozen(loaded.modules)).toBe(true);
    expect(Object.isFrozen(loaded.modules?.[0])).toBe(true);
    expect(Object.isFrozen(loaded.modules?.[0]?.remote)).toBe(true);
    expect(Object.isFrozen(loaded.modules?.[0]?.children)).toBe(true);
    expect(Object.isFrozen(loaded.modules?.[0]?.children?.[0])).toBe(true);
  });

  it('rejects unsupported authMode and dataSourceMode values', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ...createValidConfig(),
          authMode: 'invalid-mode',
          dataSourceMode: 'invalid-ds',
        }),
      }),
    );

    await expect(loadPortalRuntimeConfig()).rejects.toThrow(
      'Configuração de runtime inválida: authMode, dataSourceMode',
    );
  });

  it('loads, validates, and freezes the federation manifest', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          'mfe-fiscal': 'http://localhost:4201/remoteEntry.json',
        }),
      }),
    );

    const manifest = await loadFederationManifest(
      '/assets/federation.manifest.json',
    );
    expect(manifest['mfe-fiscal']).toBe(
      'http://localhost:4201/remoteEntry.json',
    );
    expect(getFederationManifest()).toBe(manifest);
    expect(Object.isFrozen(manifest)).toBe(true);
  });
});
