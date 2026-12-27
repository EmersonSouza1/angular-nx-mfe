import type { DynamicScreenModuleConfig } from './dynamic-screen';

export interface RemoteModuleConfig {
  remoteName: string;
  exposedModule: string;
  exportName: string;
  remoteEntry?: string;
}

export interface PortalModule {
  id: string;
  label: string;
  description?: string;
  route: string;
  requiredPermission?: string;
  remote?: RemoteModuleConfig;
  dynamicScreen?: DynamicScreenModuleConfig;
  children?: readonly PortalModule[];
}
