import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AuthService } from '@nxseed2/auth';
import { PortalModule } from '@nxseed2/contracts';
import { SidenavComponent } from '@nxseed2/ui';
import { PORTAL_RUNTIME_CONFIG } from './core/runtime-config';

@Component({
  imports: [RouterOutlet, SidenavComponent],
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly runtimeConfig = inject(PORTAL_RUNTIME_CONFIG);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly title = 'Portal Corporativo';
  protected readonly environmentLabel = this.runtimeConfig.environment.label;
  protected readonly sidebarCollapsed = signal(false);
  protected readonly mobileMenuOpen = signal(false);
  protected readonly isAuthenticated = this.authService.isAuthenticated;
  protected readonly currentUser = this.authService.currentUser;

  private readonly allModules: readonly PortalModule[] = [
    { id: 'home', label: 'Início', route: '/' },
    {
      id: 'fiscal',
      label: 'Fiscal',
      route: '/fiscal',
      requiredPermission: 'fiscal:read',
    },
  ];

  protected readonly visibleModules = computed(() =>
    this.allModules.filter(
      (module) =>
        !module.requiredPermission ||
        this.authService.hasPermission(module.requiredPermission),
    ),
  );

  protected logout(): void {
    this.authService.clear();
    this.mobileMenuOpen.set(false);
    void this.router.navigateByUrl('/login');
  }
}
