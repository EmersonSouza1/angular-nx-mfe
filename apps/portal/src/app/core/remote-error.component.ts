import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EmptyStateComponent } from '@nxseed2/ui';

@Component({
  selector: 'app-remote-error',
  standalone: true,
  imports: [EmptyStateComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card shadow-sm">
      <div class="card-body">
        <lib-empty-state
          title="Módulo temporariamente indisponível"
          [description]="description"
        />
        <div class="d-flex justify-content-center gap-2 mt-3">
          <button type="button" class="btn btn-primary" (click)="reload()">
            Tentar novamente
          </button>
          <a class="btn btn-outline-secondary" routerLink="/">
            Voltar ao início
          </a>
        </div>
      </div>
    </section>
  `,
})
export class RemoteErrorComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly remoteName =
    (this.route.snapshot.data['remoteName'] as string | undefined) ??
    'solicitado';

  protected readonly description = `Não foi possível carregar o módulo ${this.remoteName}. Verifique se o serviço está disponível e tente novamente.`;

  protected reload(): void {
    window.location.reload();
  }
}
