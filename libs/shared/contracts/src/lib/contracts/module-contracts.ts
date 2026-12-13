export interface PortalModule {
  id: string;
  label: string;
  route: string;
  requiredPermission?: string;
}
