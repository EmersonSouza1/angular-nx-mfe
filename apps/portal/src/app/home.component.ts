import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '@nxseed2/auth';
import { PORTAL_EVENT_BUS, PortalModule } from '@nxseed2/contracts';
import { EmptyStateComponent, PageHeaderComponent } from '@nxseed2/ui';
import { PortalModuleRegistryService } from './core/portal-module-registry.service';

@Component({
  selector: 'app-home',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, EmptyStateComponent, PageHeaderComponent],
  template: `
    <section class="bg-body rounded-4 border shadow-sm p-4 p-lg-5">
      <lib-page-header
        eyebrow="Visão geral"
        title="Central de módulos corporativos"
        description="Acesse os sistemas da empresa por uma experiência única e modular."
      />

      @if (accessibleModules().length > 0) {
        <div class="row g-3 mt-1">
          @for (module of accessibleModules(); track module.id) {
            <div class="col-12 col-md-6 col-lg-4">
              <article class="card h-100 shadow-sm">
                <div class="card-body d-flex flex-column">
                  <div
                    class="d-flex align-items-center justify-content-between gap-2 mb-2"
                  >
                    <h2 class="h5 fw-semibold mb-0">{{ module.label }}</h2>
                    <span class="badge text-bg-light border">
                      {{ moduleTypeLabel(module) }}
                    </span>
                  </div>
                  @if (module.description) {
                    <p class="text-body-secondary small flex-grow-1 mb-3">
                      {{ module.description }}
                    </p>
                  } @else {
                    <p class="text-body-secondary small flex-grow-1 mb-3">
                      Acesse as funcionalidades do módulo {{ module.label }}.
                    </p>
                  }
                  <a
                    class="btn btn-primary btn-sm align-self-start"
                    [routerLink]="primaryRoute(module)"
                  >
                    Abrir módulo {{ module.label }}
                  </a>
                </div>
              </article>
            </div>
          }
        </div>
      } @else if (hasConfiguredModules()) {
        <lib-empty-state
          title="Nenhum módulo disponível"
          description="Seu usuário ainda não possui permissões atribuídas para os módulos cadastrados."
        />
      } @else {
        <a class="btn btn-primary" routerLink="/fiscal">Abrir módulo Fiscal</a>
      }
    </section>
  `,
})
export class HomeComponent {
  private readonly eventBus = inject(PORTAL_EVENT_BUS, { optional: true });
  private readonly authService = inject(AuthService);
  private readonly moduleRegistry = inject(PortalModuleRegistryService);

  protected readonly hasConfiguredModules = computed(
    () => this.moduleRegistry.modules().length > 0,
  );

  protected readonly accessibleModules = computed(() =>
    this.moduleRegistry
      .modules()
      .filter(
        (mod) =>
          !mod.requiredPermission ||
          this.authService.hasPermission(mod.requiredPermission),
      ),
  );

  constructor() {
    this.eventBus?.emit({ type: 'navigation:title', title: 'Início' });
  }

  protected moduleTypeLabel(mod: PortalModule): string {
    if (mod.remote) {
      return 'Microfrontend';
    }
    if (
      mod.dynamicScreen ||
      mod.children?.some((child) => Boolean(child.dynamicScreen))
    ) {
      return 'Tela dinâmica';
    }
    return 'Módulo';
  }

  protected primaryRoute(mod: PortalModule): string {
    if (mod.remote || mod.dynamicScreen) {
      return mod.route;
    }
    return mod.children?.[0]?.route ?? mod.route;
  }
}
