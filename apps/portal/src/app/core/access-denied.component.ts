import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '@nxseed2/ui';

@Component({
  selector: 'app-access-denied',
  standalone: true,
  imports: [EmptyStateComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card shadow-sm">
      <div class="card-body">
        <lib-empty-state
          title="Acesso não autorizado"
          description="Você não possui permissão para acessar este módulo."
        />
        <div class="d-flex justify-content-center mt-3">
          <a class="btn btn-primary" routerLink="/">Voltar ao início</a>
        </div>
      </div>
    </section>
  `,
})
export class AccessDeniedComponent {}
