import type {
  PortalAuthMode,
  PortalDataSourceMode,
  PortalModule,
  PortalRuntimeConfig,
} from '@nxseed2/contracts';

const VALID_AUTH_MODES: readonly PortalAuthMode[] = ['local', 'http', 'bff'];
const VALID_DATA_SOURCE_MODES: readonly PortalDataSourceMode[] = [
  'demo',
  'http',
];

let runtimeConfig: PortalRuntimeConfig | undefined;
let federationManifest: Readonly<Record<string, string>> = Object.freeze({});

export async function loadPortalRuntimeConfig(
  url = '/portal-config.json',
): Promise<PortalRuntimeConfig> {
  const response = await fetch(url, { cache: 'no-store' });

  if (!response.ok) {
    throw new Error(
      `Não foi possível carregar ${url}: HTTP ${response.status}`,
    );
  }

  const config = (await response.json()) as PortalRuntimeConfig;
  validateRuntimeConfig(config);
  const frozenModules = config.modules
    ? Object.freeze(config.modules.map((mod) => freezeModule(mod)))
    : undefined;

  runtimeConfig = Object.freeze({
    ...config,
    environment: Object.freeze({ ...config.environment }),
    auth: Object.freeze({ ...config.auth }),
    ...(frozenModules ? { modules: frozenModules } : {}),
  });
  return runtimeConfig;
}

export async function loadFederationManifest(
  url: string,
): Promise<Readonly<Record<string, string>>> {
  const response = await fetch(url, { cache: 'no-store' });

  if (!response.ok) {
    throw new Error(
      `Não foi possível carregar o manifesto de federação ${url}: HTTP ${response.status}`,
    );
  }

  const parsed = (await response.json()) as unknown;
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Manifesto de federação inválido: esperado objeto JSON.');
  }

  const entries: Record<string, string> = {};
  for (const [remoteName, remoteEntryUrl] of Object.entries(parsed)) {
    if (typeof remoteEntryUrl !== 'string' || remoteEntryUrl.trim() === '') {
      throw new Error(
        `Manifesto de federação inválido para o remote "${remoteName}".`,
      );
    }
    entries[remoteName] = remoteEntryUrl;
  }

  federationManifest = Object.freeze(entries);
  return federationManifest;
}

export function getFederationManifest(): Readonly<Record<string, string>> {
  return federationManifest;
}

export function setFederationManifest(manifest: Record<string, string>): void {
  federationManifest = Object.freeze({ ...manifest });
}

export function resetFederationManifest(): void {
  federationManifest = Object.freeze({});
}

export function getPortalRuntimeConfig(): PortalRuntimeConfig {
  if (!runtimeConfig) {
    throw new Error('A configuração de runtime ainda não foi carregada.');
  }

  return runtimeConfig;
}

export function resetPortalRuntimeConfig(): void {
  runtimeConfig = undefined;
}

function validateRuntimeConfig(config: PortalRuntimeConfig): void {
  const requiredValues: Array<[string, unknown]> = [
    ['environment.name', config?.environment?.name],
    ['environment.label', config?.environment?.label],
    ['federationManifestUrl', config?.federationManifestUrl],
    ['apiUrl', config?.apiUrl],
    ['apiVersion', config?.apiVersion],
    ['rootUrl', config?.rootUrl],
    ['systemId', config?.systemId],
    ['apiCore', config?.apiCore],
    ['apiNotificationUrl', config?.apiNotificationUrl],
    ['systemExternalCode', config?.systemExternalCode],
    ['auth.clientId', config?.auth?.clientId],
    ['auth.authority', config?.auth?.authority],
    ['auth.redirectUri', config?.auth?.redirectUri],
  ];

  const missing = requiredValues
    .filter(([, value]) => typeof value !== 'string' || value.trim() === '')
    .map(([path]) => path);

  if (typeof config?.environment?.production !== 'boolean') {
    missing.push('environment.production');
  }

  if (
    config?.authMode !== undefined &&
    !VALID_AUTH_MODES.includes(config.authMode)
  ) {
    missing.push('authMode');
  }

  if (
    config?.dataSourceMode !== undefined &&
    !VALID_DATA_SOURCE_MODES.includes(config.dataSourceMode)
  ) {
    missing.push('dataSourceMode');
  }

  if (config?.modules !== undefined) {
    if (!Array.isArray(config.modules)) {
      missing.push('modules');
    } else {
      config.modules.forEach((mod, index) => {
        validateModule(mod, `modules[${index}]`, missing);
      });
    }
  }

  if (missing.length > 0) {
    throw new Error(`Configuração de runtime inválida: ${missing.join(', ')}`);
  }
}

function freezeModule(mod: PortalModule): PortalModule {
  return Object.freeze({
    ...mod,
    ...(mod.remote ? { remote: Object.freeze({ ...mod.remote }) } : {}),
    ...(mod.dynamicScreen
      ? { dynamicScreen: Object.freeze({ ...mod.dynamicScreen }) }
      : {}),
    ...(mod.children
      ? {
          children: Object.freeze(
            mod.children.map((child) => freezeModule(child)),
          ),
        }
      : {}),
  });
}

function validateModule(
  mod: PortalModule,
  path: string,
  missing: string[],
): void {
  if (typeof mod?.id !== 'string' || mod.id.trim() === '') {
    missing.push(`${path}.id`);
  }
  if (typeof mod?.label !== 'string' || mod.label.trim() === '') {
    missing.push(`${path}.label`);
  }
  if (typeof mod?.route !== 'string' || mod.route.trim() === '') {
    missing.push(`${path}.route`);
  }
  if (mod?.remote !== undefined) {
    if (
      typeof mod.remote?.remoteName !== 'string' ||
      mod.remote.remoteName.trim() === ''
    ) {
      missing.push(`${path}.remote.remoteName`);
    }
    if (
      typeof mod.remote?.exposedModule !== 'string' ||
      mod.remote.exposedModule.trim() === ''
    ) {
      missing.push(`${path}.remote.exposedModule`);
    }
    if (
      typeof mod.remote?.exportName !== 'string' ||
      mod.remote.exportName.trim() === ''
    ) {
      missing.push(`${path}.remote.exportName`);
    }
  }
  if (mod?.dynamicScreen !== undefined) {
    if (
      typeof mod.dynamicScreen?.schemaId !== 'string' ||
      mod.dynamicScreen.schemaId.trim() === ''
    ) {
      missing.push(`${path}.dynamicScreen.schemaId`);
    }
  }
  if (mod?.children !== undefined) {
    if (!Array.isArray(mod.children)) {
      missing.push(`${path}.children`);
    } else {
      mod.children.forEach((child, index) => {
        validateModule(child, `${path}.children[${index}]`, missing);
      });
    }
  }
}
