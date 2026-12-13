import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AuthService } from '@nxseed2/auth';
import { PORTAL_NOTIFICATIONS, PortalModule } from '@nxseed2/contracts';
import { SidenavComponent, ToastContainerComponent } from '@nxseed2/ui';
import { PortalNotificationCenter } from './core/portal-notifications.service';
import { PORTAL_RUNTIME_CONFIG } from './core/runtime-config';

@Component({
  imports: [RouterOutlet, SidenavComponent, ToastContainerComponent],
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly runtimeConfig = inject(PORTAL_RUNTIME_CONFIG);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notificationService =
    inject(PORTAL_NOTIFICATIONS, { optional: true }) ??
    inject(PortalNotificationCenter);
  protected readonly title = 'Portal Corporativo';
  protected readonly environmentLabel = this.runtimeConfig.environment.label;
  protected readonly sidebarCollapsed = signal(false);
  protected readonly mobileMenuOpen = signal(false);
  protected readonly isAuthenticated = this.authService.isAuthenticated;
  protected readonly currentUser = this.authService.currentUser;
  protected readonly notifications = this.notificationService.notifications;

  private readonly allModules: readonly PortalModule[] = [
    { id: 'home', label: 'Início', route: '/' },
    ...(this.runtimeConfig.modules ?? []),
  ];

  protected readonly visibleModules = computed(() =>
    this.filterModulesByPermission(this.allModules),
  );

  private filterModulesByPermission(
    modules: readonly PortalModule[],
  ): PortalModule[] {
    return modules
      .filter(
        (module) =>
          !module.requiredPermission ||
          this.authService.hasPermission(module.requiredPermission),
      )
      .map((module) =>
        module.children
          ? {
              ...module,
              children: this.filterModulesByPermission(module.children),
            }
          : module,
      );
  }

  protected logout(): void {
    this.authService.clear();
    this.mobileMenuOpen.set(false);
    void this.router.navigateByUrl('/login');
  }

  protected dismissNotification(id: string): void {
    this.notificationService.dismiss(id);
  }
}
