import {
  computed,
  DestroyRef,
  inject,
  Injectable,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import {
  DynamicScreenSchema,
  PORTAL_EVENT_BUS,
  PortalCatalogResponse,
  PortalModule,
} from '@nxseed2/contracts';
import { DynamicScreenStoreService } from '@nxseed2/ui';
import { firstValueFrom } from 'rxjs';
import { PORTAL_CATALOG_PROVIDER } from './portal-catalog.provider';
import { buildPortalRoutes } from './portal-routes.factory';
import { PORTAL_RUNTIME_CONFIG } from './runtime-config';

function attachCatalogRemotes(
  modules: readonly PortalModule[],
  remotes?: Readonly<Record<string, string>>,
): readonly PortalModule[] {
  if (!remotes) {
    return modules;
  }

  return modules.map((mod) => {
    const remoteEntry =
      mod.remote && !mod.remote.remoteEntry
        ? remotes[mod.remote.remoteName]
        : mod.remote?.remoteEntry;

    return {
      ...mod,
      ...(mod.remote
        ? {
            remote: {
              ...mod.remote,
              ...(remoteEntry ? { remoteEntry } : {}),
            },
          }
        : {}),
      ...(mod.children
        ? { children: attachCatalogRemotes(mod.children, remotes) }
        : {}),
    };
  });
}

function mergePortalModules(
  baseModules: readonly PortalModule[],
  dynamicModules: readonly PortalModule[],
): readonly PortalModule[] {
  const byId = new Map<string, PortalModule>();
  for (const mod of baseModules) {
    byId.set(mod.id, mod);
  }
  for (const mod of dynamicModules) {
    byId.set(mod.id, mod);
  }
  return Array.from(byId.values());
}

@Injectable({ providedIn: 'root' })
export class PortalModuleRegistryService {
  private readonly runtimeConfig = inject(PORTAL_RUNTIME_CONFIG, {
    optional: true,
  });
  private readonly catalogProvider = inject(PORTAL_CATALOG_PROVIDER, {
    optional: true,
  });
  private readonly router = inject(Router, { optional: true });
  private readonly screenStore = inject(DynamicScreenStoreService);
  private readonly eventBus = inject(PORTAL_EVENT_BUS, { optional: true });
  private readonly destroyRef = inject(DestroyRef);

  private readonly baseModulesState = signal<readonly PortalModule[]>(
    this.runtimeConfig?.modules ?? [],
  );
  private readonly dynamicModulesState = signal<readonly PortalModule[]>([]);
  private readonly syncingState = signal(false);
  private readonly loadedState = signal(false);
  private pendingSync: Promise<void> | null = null;

  readonly modules = computed(() =>
    mergePortalModules(this.baseModulesState(), this.dynamicModulesState()),
  );
  readonly syncing = this.syncingState.asReadonly();
  readonly catalogLoaded = this.loadedState.asReadonly();

  constructor() {
    this.eventBus?.events$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((event) => {
        if (event.type === 'auth:login') {
          void this.syncCatalog();
        } else if (event.type === 'auth:logout') {
          this.resetCatalog();
        }
      });
  }

  async syncCatalog(force = false): Promise<void> {
    if (!this.catalogProvider) {
      return;
    }
    if (this.pendingSync && !force) {
      return this.pendingSync;
    }
    if (this.loadedState() && !force) {
      return;
    }

    const request = this.fetchAndApplyCatalog();
    this.pendingSync = request;

    try {
      await request;
    } finally {
      if (this.pendingSync === request) {
        this.pendingSync = null;
      }
    }
  }

  registerRuntimeModule(
    module: PortalModule,
    schema?: DynamicScreenSchema,
  ): void {
    if (schema) {
      this.screenStore.registerSchema(schema);
    }

    this.dynamicModulesState.update((current) => [
      ...current.filter((item) => item.id !== module.id),
      module,
    ]);
    this.applyRouterConfig();
  }

  resetCatalog(): void {
    this.pendingSync = null;
    this.loadedState.set(false);
    this.syncingState.set(false);
    this.dynamicModulesState.set([]);
    this.screenStore.clear();
    this.applyRouterConfig();
  }

  private async fetchAndApplyCatalog(): Promise<void> {
    if (!this.catalogProvider) {
      return;
    }

    this.syncingState.set(true);
    try {
      const catalog: PortalCatalogResponse = await firstValueFrom(
        this.catalogProvider.loadCatalog(),
      );

      if (catalog.screens) {
        this.screenStore.registerSchemas(catalog.screens);
      }

      const resolvedModules = attachCatalogRemotes(
        catalog.modules ?? [],
        catalog.remotes,
      );
      this.dynamicModulesState.set(resolvedModules);
      this.loadedState.set(true);
      this.applyRouterConfig();
    } catch (err) {
      console.error('Falha ao sincronizar o catálogo dinâmico do portal.', err);
    } finally {
      this.syncingState.set(false);
    }
  }

  private applyRouterConfig(): void {
    if (this.router && this.runtimeConfig) {
      this.router.resetConfig(
        buildPortalRoutes(this.runtimeConfig, this.modules()),
      );
    }

    this.eventBus?.emit({
      type: 'portal:catalog-updated',
      moduleCount: this.modules().length,
    });
  }
}
