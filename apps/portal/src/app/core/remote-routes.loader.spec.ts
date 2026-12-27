import { Route } from '@angular/router';
import { vi } from 'vitest';
import { RemoteErrorComponent } from './remote-error.component';
import { loadRemoteRoutes } from './remote-routes.loader';

describe('loadRemoteRoutes', () => {
  it('retries transient failures and resolves remote routes when a later attempt succeeds', async () => {
    const routes: Route[] = [{ path: '' }];
    const loader = vi
      .fn()
      .mockRejectedValueOnce(new Error('network blip'))
      .mockResolvedValueOnce({ MFE_FISCAL_ROUTES: routes });

    const loaded = await loadRemoteRoutes(
      'mfe-fiscal',
      './routes',
      'MFE_FISCAL_ROUTES',
      'Fiscal',
      {
        maxRetries: 2,
        retryDelayMs: 0,
        timeoutMs: 1000,
        loader: loader as never,
      },
    );

    expect(loader).toHaveBeenCalledTimes(2);
    expect(loaded).toBe(routes);
  });

  it('returns fallback RemoteErrorComponent routes after exhausting retries', async () => {
    const consoleSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    const loader = vi.fn().mockRejectedValue(new Error('offline'));

    const loaded = await loadRemoteRoutes(
      'mfe-fiscal',
      './routes',
      'MFE_FISCAL_ROUTES',
      'Fiscal',
      {
        maxRetries: 1,
        retryDelayMs: 0,
        timeoutMs: 1000,
        remoteRoute: '/fiscal',
        loader: loader as never,
      },
    );

    expect(loader).toHaveBeenCalledTimes(2);
    expect(loaded[0].component).toBe(RemoteErrorComponent);
    expect(loaded[0].data).toEqual({
      remoteName: 'Fiscal',
      remoteRoute: '/fiscal',
    });
    consoleSpy.mockRestore();
  });

  it('passes remoteEntry options to loader when loading a post-login dynamic remote', async () => {
    const routes: Route[] = [{ path: '' }];
    const loader = vi
      .fn()
      .mockResolvedValueOnce({ MFE_FINANCEIRO_ROUTES: routes });

    const loaded = await loadRemoteRoutes(
      'mfe-financeiro',
      './routes',
      'MFE_FINANCEIRO_ROUTES',
      'Financeiro',
      {
        maxRetries: 0,
        remoteEntry: 'http://localhost:4202/remoteEntry.json',
        loader: loader as never,
      },
    );

    expect(loader).toHaveBeenCalledWith({
      remoteName: 'mfe-financeiro',
      remoteEntry: 'http://localhost:4202/remoteEntry.json',
      exposedModule: './routes',
    });
    expect(loaded).toBe(routes);
  });
});
