import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  FiscalObligation,
  FiscalObligationStatus,
  PORTAL_EVENT_BUS,
} from '@nxseed2/contracts';
import { PageHeaderComponent } from '@nxseed2/ui';
import { take } from 'rxjs';
import { FiscalObligationsService } from './fiscal-obligations.service';

@Component({
  selector: 'app-fiscal-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeaderComponent, RouterLink],
  template: `
    <section class="container-fluid px-0">
      <lib-page-header
        eyebrow="Microfrontend"
        title="Módulo Fiscal"
        description="Acompanhe as principais rotinas e pendências fiscais."
      >
        <a actions class="btn btn-primary" routerLink="obrigacoes">
          Consultar obrigações
        </a>
      </lib-page-header>

      @if (loading()) {
        <div class="card shadow-sm">
          <div class="card-body text-center py-5" aria-live="polite">
            <div class="spinner-border text-primary" role="status"></div>
            <p class="text-body-secondary mb-0 mt-3">
              Carregando indicadores...
            </p>
          </div>
        </div>
      } @else if (error()) {
        <div class="alert alert-danger" role="alert">
          {{ error() }}
          <button
            class="btn btn-sm btn-outline-danger ms-2"
            type="button"
            (click)="load(true)"
          >
            Tentar novamente
          </button>
        </div>
      } @else {
        <div class="row g-3">
          @for (item of indicators(); track item.label) {
            <div class="col-12 col-sm-6 col-lg-3">
              <article class="card h-100 shadow-sm">
                <div class="card-body">
                  <span class="text-body-secondary d-block mb-2">{{
                    item.label
                  }}</span>
                  <strong class="display-6" [class]="item.className">{{
                    item.value
                  }}</strong>
                </div>
              </article>
            </div>
          }
        </div>
      }
    </section>
  `,
})
export class FiscalDashboardComponent {
  private readonly service = inject(FiscalObligationsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly eventBus = inject(PORTAL_EVENT_BUS, { optional: true });

  protected readonly obligations = signal<readonly FiscalObligation[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  protected readonly indicators = computed(() => [
    {
      label: 'Obrigações abertas',
      value: this.countByStatus('OPEN'),
      className: 'text-primary',
    },
    {
      label: 'Em processamento',
      value: this.countByStatus('PROCESSING'),
      className: 'text-info',
    },
    {
      label: 'Vencidas',
      value: this.countByStatus('OVERDUE'),
      className: 'text-danger',
    },
    {
      label: 'Concluídas no mês',
      value: this.countByStatus('COMPLETED'),
      className: 'text-success',
    },
  ]);

  constructor() {
    this.eventBus?.emit({ type: 'navigation:title', title: 'Módulo Fiscal' });
    this.load();
  }

  protected load(forceRefresh = false): void {
    this.loading.set(true);
    this.error.set('');

    this.service
      .list(forceRefresh)
      .pipe(take(1), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (obligations) => {
          this.obligations.set(obligations);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Não foi possível carregar os indicadores fiscais.');
          this.loading.set(false);
        },
      });
  }

  private countByStatus(status: FiscalObligationStatus): number {
    return this.obligations().filter((item) => item.status === status).length;
  }
}
