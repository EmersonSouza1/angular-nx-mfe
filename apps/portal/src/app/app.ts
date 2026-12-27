import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { Router, RouterOutlet } from '@angular/router';
import { AUTH_PROVIDER, AuthService } from '@nxseed2/auth';
import {
  PORTAL_EVENT_BUS,
  PORTAL_NOTIFICATIONS,
  PortalModule,
} from '@nxseed2/contracts';
import { SidenavComponent, ToastContainerComponent } from '@nxseed2/ui';
import { catchError, EMPTY, take } from 'rxjs';
import { PortalModuleRegistryService } from './core/portal-module-registry.service';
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
  private readonly moduleRegistry = inject(PortalModuleRegistryService);
  private readonly authService = inject(AuthService);
  private readonly authProvider = inject(AUTH_PROVIDER, { optional: true });
  private readonly router = inject(Router);
  private readonly titleService = inject(Title);
  private readonly destroyRef = inject(DestroyRef);
  private readonly eventBus = inject(PORTAL_EVENT_BUS, { optional: true });
  private readonly notificationService =
    inject(PORTAL_NOTIFICATIONS, { optional: true }) ??
    inject(PortalNotificationCenter);
  protected readonly title = 'Portal Corporativo';
  protected readonly activePageTitle = signal<string | null>(null);
  protected readonly environmentLabel = this.runtimeConfig.environment.label;
  protected readonly sidebarCollapsed = signal(false);
  protected readonly mobileMenuOpen = signal(false);
  protected readonly isAuthenticated = this.authService.isAuthenticated;
  protected readonly currentUser = this.authService.currentUser;
  protected readonly notifications = this.notificationService.notifications;

  protected readonly visibleModules = computed(() => {
    const allModules: readonly PortalModule[] = [
      { id: 'home', label: 'Início', route: '/' },
      ...this.moduleRegistry.modules(),
    ];
    return this.filterModulesByPermission(allModules);
  });

  constructor() {
    this.titleService.setTitle(this.title);
    this.eventBus?.events$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((event) => {
        if (event.type === 'navigation:title') {
          const normalized = event.title.trim();
          this.activePageTitle.set(normalized || null);
          this.titleService.setTitle(
            normalized ? `${normalized} — ${this.title}` : this.title,
          );
        }
      });
  }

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
    this.authProvider
      ?.logout?.()
      .pipe(
        take(1),
        catchError(() => EMPTY),
      )
      .subscribe();
    this.authService.clear('manual');
    this.activePageTitle.set(null);
    this.titleService.setTitle(this.title);
    this.mobileMenuOpen.set(false);
    void this.router.navigateByUrl('/login');
  }

  protected dismissNotification(id: string): void {
    this.notificationService.dismiss(id);
  }
}
