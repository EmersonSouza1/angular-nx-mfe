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
  runtimeConfig = Object.freeze({
    ...config,
    environment: Object.freeze({ ...config.environment }),
    auth: Object.freeze({ ...config.auth }),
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

  if (missing.length > 0) {
    throw new Error(`Configuração de runtime inválida: ${missing.join(', ')}`);
  }
}
