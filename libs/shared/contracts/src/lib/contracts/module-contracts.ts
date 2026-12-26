export interface RemoteModuleConfig {
  remoteName: string;
  exposedModule: string;
  exportName: string;
}

export interface PortalModule {
  id: string;
  label: string;
  route: string;
  requiredPermission?: string;
  remote?: RemoteModuleConfig;
  children?: readonly PortalModule[];
}
