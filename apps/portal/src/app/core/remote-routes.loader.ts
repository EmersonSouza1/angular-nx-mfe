import { Route } from '@angular/router';
import { loadRemoteModule } from '@angular-architects/native-federation';
import { RemoteErrorComponent } from './remote-error.component';

export interface LoadRemoteRoutesOptions {
  maxRetries?: number;
  retryDelayMs?: number;
  timeoutMs?: number;
  remoteRoute?: string;
  remoteEntry?: string;
  loader?: typeof loadRemoteModule;
}

const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_RETRY_DELAY_MS = 300;
const DEFAULT_TIMEOUT_MS = 8_000;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  if (timeoutMs <= 0) {
    return promise;
  }

  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(
        new Error(
          `Tempo limite (${timeoutMs}ms) excedido ao carregar módulo remoto.`,
        ),
      );
    }, timeoutMs);

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err: unknown) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function delay(ms: number): Promise<void> {
  if (ms <= 0) {
    return Promise.resolve();
  }
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function loadRemoteRoutes(
  remoteName: string,
  exposedModule: string,
  exportName: string,
  remoteLabel = remoteName,
  options: LoadRemoteRoutesOptions = {},
): Promise<Route[]> {
  const maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
  const retryDelayMs = options.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const loader = options.loader ?? loadRemoteModule;

  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const remotePromise = options.remoteEntry
        ? loader<Record<string, unknown>>({
            remoteName,
            remoteEntry: options.remoteEntry,
            exposedModule,
          })
        : loader<Record<string, unknown>>(remoteName, exposedModule);
      const remoteModule = await withTimeout(remotePromise, timeoutMs);
      const routes = remoteModule?.[exportName];

      if (!Array.isArray(routes)) {
        throw new Error(
          `Exportação "${exportName}" inválida no módulo remoto "${remoteName}".`,
        );
      }

      return routes as Route[];
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        await delay(retryDelayMs * 2 ** attempt);
      }
    }
  }

  console.error(
    `Falha ao carregar o módulo remoto "${remoteName}" após ${maxRetries + 1} tentativa(s)`,
    lastError,
  );
  const fallbackData = {
    remoteName: remoteLabel,
    remoteRoute: options.remoteRoute,
  };
  return [
    {
      path: '',
      component: RemoteErrorComponent,
      data: fallbackData,
    },
    {
      path: '**',
      component: RemoteErrorComponent,
      data: fallbackData,
    },
  ];
}
