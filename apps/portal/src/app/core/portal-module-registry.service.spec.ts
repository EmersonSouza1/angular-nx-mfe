import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import {
  DynamicScreenSchema,
  PORTAL_EVENT_BUS,
  PortalCatalogResponse,
  PortalRuntimeConfig,
} from '@nxseed2/contracts';
import { DynamicScreenStoreService } from '@nxseed2/ui';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { PORTAL_CATALOG_PROVIDER } from './portal-catalog.provider';
import { PortalEventBusService } from './portal-event-bus.service';
import { PortalModuleRegistryService } from './portal-module-registry.service';
import { PORTAL_RUNTIME_CONFIG } from './runtime-config';

const BASE_CONFIG: PortalRuntimeConfig = {
  environment: {
    name: 'test',
    label: 'Teste',
    production: false,
  },
  federationManifestUrl: '/assets/federation.manifest.json',
  apiUrl: 'http://localhost/api',
  apiVersion: 'v1',
  rootUrl: 'http://localhost:4200',
  systemId: 'portal-test',
  apiCore: 'http://localhost/core',
  apiNotificationUrl: 'http://localhost/notifications',
  systemExternalCode: 'PORTAL_TEST',
  auth: {
    clientId: 'client',
    authority: 'http://localhost/auth',
    redirectUri: 'http://localhost:4200',
  },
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
    },
  ],
};

const DYNAMIC_SCHEMA: DynamicScreenSchema = {
  id: 'clientes',
  title: 'Clientes',
  layout: 'table',
  columns: [{ key: 'name', label: 'Nome' }],
};

describe('PortalModuleRegistryService', () => {
  it('syncs backend catalog after login, registers dynamic screens and routes, and resets on logout', async () => {
    const catalogResponse: PortalCatalogResponse = {
      modules: [
        {
          id: 'cadastros',
          label: 'Cadastros',
          route: '/cadastros',
          requiredPermission: 'cadastros:read',
          children: [
            {
              id: 'cadastros-clientes',
              label: 'Clientes',
              route: '/cadastros/clientes',
              dynamicScreen: { schemaId: 'clientes' },
            },
          ],
        },
        {
          id: 'financeiro',
          label: 'Financeiro',
          route: '/financeiro',
          remote: {
            remoteName: 'mfe-financeiro',
            exposedModule: './routes',
            exportName: 'MFE_FINANCEIRO_ROUTES',
          },
        },
      ],
      screens: {
        clientes: DYNAMIC_SCHEMA,
      },
      remotes: {
        'mfe-financeiro': 'http://localhost:4202/remoteEntry.json',
      },
    };

    const loadCatalog = vi.fn().mockReturnValue(of(catalogResponse));

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: PORTAL_RUNTIME_CONFIG, useValue: BASE_CONFIG },
        { provide: PORTAL_EVENT_BUS, useExisting: PortalEventBusService },
        { provide: PORTAL_CATALOG_PROVIDER, useValue: { loadCatalog } },
      ],
    });

    const registry = TestBed.inject(PortalModuleRegistryService);
    const screenStore = TestBed.inject(DynamicScreenStoreService);
    const router = TestBed.inject(Router);
    const eventBus = TestBed.inject(PortalEventBusService);
    const resetSpy = vi.spyOn(router, 'resetConfig');

    expect(registry.modules().map((m) => m.id)).toEqual(['fiscal']);

    await registry.syncCatalog();

    expect(loadCatalog).toHaveBeenCalledTimes(1);
    expect(registry.modules().map((m) => m.id)).toEqual([
      'fiscal',
      'cadastros',
      'financeiro',
    ]);
    const financeiro = registry.modules().find((m) => m.id === 'financeiro');
    expect(financeiro?.remote?.remoteEntry).toBe(
      'http://localhost:4202/remoteEntry.json',
    );
    expect(screenStore.getSchema('clientes')).toEqual(DYNAMIC_SCHEMA);
    expect(resetSpy).toHaveBeenCalled();

    const routePaths = router.config.map((r) => r.path);
    expect(routePaths).toContain('cadastros');
    expect(routePaths).toContain('financeiro');

    eventBus.emit({ type: 'auth:logout', reason: 'manual' });
    expect(registry.modules().map((m) => m.id)).toEqual(['fiscal']);
    expect(screenStore.getSchema('clientes')).toBeUndefined();
    expect(router.config.map((r) => r.path)).not.toContain('cadastros');
  });

  it('allows registering a runtime module and schema programmatically', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: PORTAL_RUNTIME_CONFIG, useValue: BASE_CONFIG },
      ],
    });

    const registry = TestBed.inject(PortalModuleRegistryService);
    const screenStore = TestBed.inject(DynamicScreenStoreService);
    const router = TestBed.inject(Router);

    registry.registerRuntimeModule(
      {
        id: 'runtime-clientes',
        label: 'Clientes Runtime',
        route: '/runtime-clientes',
        dynamicScreen: { schemaId: 'clientes' },
      },
      DYNAMIC_SCHEMA,
    );

    expect(registry.modules().some((m) => m.id === 'runtime-clientes')).toBe(
      true,
    );
    expect(screenStore.getSchema('clientes')).toEqual(DYNAMIC_SCHEMA);
    expect(router.config.map((r) => r.path)).toContain('runtime-clientes');
  });
});
