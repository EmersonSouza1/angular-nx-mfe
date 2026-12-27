import { Route } from '@angular/router';
import {
  DynamicScreenModuleConfig,
  DynamicScreenSchema,
} from '@nxseed2/contracts';
import { DynamicScreenPageComponent } from './dynamic-screen-page.component';

export interface DynamicScreenRouteOptions {
  readonly canActivate?: Route['canActivate'];
  readonly moduleLabel?: string;
}

function isDynamicScreenSchema(
  source: DynamicScreenSchema | DynamicScreenModuleConfig,
): source is DynamicScreenSchema {
  return 'layout' in source && 'title' in source;
}

export function createDynamicScreenRoute(
  path: string,
  source: DynamicScreenSchema | DynamicScreenModuleConfig,
  options: DynamicScreenRouteOptions = {},
): Route {
  const dynamicScreen: DynamicScreenModuleConfig = isDynamicScreenSchema(source)
    ? { schemaId: source.id, schema: source }
    : source;

  return {
    path,
    ...(options.canActivate ? { canActivate: options.canActivate } : {}),
    component: DynamicScreenPageComponent,
    data: {
      dynamicScreen,
      ...(options.moduleLabel ? { moduleLabel: options.moduleLabel } : {}),
    },
  };
}
