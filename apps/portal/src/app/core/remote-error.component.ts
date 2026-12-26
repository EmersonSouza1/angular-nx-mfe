import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EmptyStateComponent } from '@nxseed2/ui';
import { PORTAL_REMOTE_RETRY } from './remote-retry.token';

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
          <button
            type="button"
            class="btn btn-primary"
            [disabled]="retrying()"
            (click)="retry()"
          >
            {{ retrying() ? 'Tentando novamente...' : 'Tentar novamente' }}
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
  private readonly router = inject(Router);
  private readonly retryRemote = inject(PORTAL_REMOTE_RETRY, {
    optional: true,
  });
  private readonly remoteName =
    (this.route.snapshot.data['remoteName'] as string | undefined) ??
    'solicitado';
  private readonly remoteRoute = this.route.snapshot.data['remoteRoute'] as
    string | undefined;

  protected readonly retrying = signal(false);
  protected readonly description = `Não foi possível carregar o módulo ${this.remoteName}. Verifique se o serviço está disponível e tente novamente.`;

  protected async retry(): Promise<void> {
    if (!this.retryRemote) {
      window.location.reload();
      return;
    }

    this.retrying.set(true);
    try {
      const targetUrl = this.router.url || this.remoteRoute || '/';
      await this.retryRemote(targetUrl);
    } finally {
      this.retrying.set(false);
    }
  }
}
