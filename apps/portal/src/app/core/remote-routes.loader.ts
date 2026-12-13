import { Route } from '@angular/router';
import { loadRemoteModule } from '@angular-architects/native-federation';
import { RemoteErrorComponent } from './remote-error.component';

export async function loadRemoteRoutes(
  remoteName: string,
  exposedModule: string,
  exportName: string,
  remoteLabel = remoteName,
): Promise<Route[]> {
  try {
    const remoteModule = await loadRemoteModule<Record<string, unknown>>(
      remoteName,
      exposedModule,
    );
    const routes = remoteModule?.[exportName];

    if (!Array.isArray(routes)) {
      throw new Error(
        `Exportação "${exportName}" inválida no módulo remoto "${remoteName}".`,
      );
    }

    return routes as Route[];
  } catch (err) {
    console.error(`Falha ao carregar o módulo remoto "${remoteName}"`, err);
    return [
      {
        path: '',
        component: RemoteErrorComponent,
        data: { remoteName: remoteLabel },
      },
      {
        path: '**',
        component: RemoteErrorComponent,
        data: { remoteName: remoteLabel },
      },
    ];
  }
}
