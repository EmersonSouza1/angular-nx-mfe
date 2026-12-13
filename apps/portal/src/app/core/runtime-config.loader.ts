import type { PortalRuntimeConfig } from '@nxseed2/contracts';

let runtimeConfig: PortalRuntimeConfig | undefined;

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
    ? Object.freeze(
        config.modules.map((mod) =>
          Object.freeze({
            ...mod,
            ...(mod.remote ? { remote: Object.freeze({ ...mod.remote }) } : {}),
          }),
        ),
      )
    : undefined;

  runtimeConfig = Object.freeze({
    ...config,
    environment: Object.freeze({ ...config.environment }),
    auth: Object.freeze({ ...config.auth }),
    ...(frozenModules ? { modules: frozenModules } : {}),
  });
  return runtimeConfig;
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

  if (config?.modules !== undefined) {
    if (!Array.isArray(config.modules)) {
      missing.push('modules');
    } else {
      config.modules.forEach((mod, index) => {
        if (typeof mod?.id !== 'string' || mod.id.trim() === '') {
          missing.push(`modules[${index}].id`);
        }
        if (typeof mod?.label !== 'string' || mod.label.trim() === '') {
          missing.push(`modules[${index}].label`);
        }
        if (typeof mod?.route !== 'string' || mod.route.trim() === '') {
          missing.push(`modules[${index}].route`);
        }
        if (mod?.remote !== undefined) {
          if (
            typeof mod.remote?.remoteName !== 'string' ||
            mod.remote.remoteName.trim() === ''
          ) {
            missing.push(`modules[${index}].remote.remoteName`);
          }
          if (
            typeof mod.remote?.exposedModule !== 'string' ||
            mod.remote.exposedModule.trim() === ''
          ) {
            missing.push(`modules[${index}].remote.exposedModule`);
          }
          if (
            typeof mod.remote?.exportName !== 'string' ||
            mod.remote.exportName.trim() === ''
          ) {
            missing.push(`modules[${index}].remote.exportName`);
          }
        }
      });
    }
  }

  if (missing.length > 0) {
    throw new Error(`Configuração de runtime inválida: ${missing.join(', ')}`);
  }
}
