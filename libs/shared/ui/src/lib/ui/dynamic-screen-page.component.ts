import { HttpClient } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import {
  DynamicScreenModuleConfig,
  DynamicScreenSchema,
  PORTAL_EVENT_BUS,
  PORTAL_NOTIFICATIONS,
  PORTAL_RUNTIME_CONFIG,
} from '@nxseed2/contracts';
import { take } from 'rxjs';
import { DynamicScreenRendererComponent } from './dynamic-screen-renderer.component';
import { DynamicScreenStoreService } from './dynamic-screen-store.service';

@Component({
  selector: 'lib-dynamic-screen-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DynamicScreenRendererComponent],
  template: `
    @if (schemaLoading()) {
      <section class="card shadow-sm">
        <div class="card-body text-center py-5" aria-live="polite">
          <div class="spinner-border text-primary" role="status"></div>
          <p class="text-body-secondary mb-0 mt-3">
            Carregando definição da tela...
          </p>
        </div>
      </section>
    } @else if (schemaError()) {
      <div class="alert alert-danger" role="alert">
        {{ schemaError() }}
      </div>
    } @else if (schema(); as currentSchema) {
      <lib-dynamic-screen-renderer
        [schema]="currentSchema"
        [records]="records()"
        [loading]="recordsLoading()"
        [submitting]="submitting()"
        [error]="recordsError()"
        [demoMode]="isDemoMode"
        (reload)="reloadRecords()"
        (createRecord)="handleCreateRecord($event)"
        (deleteRecord)="handleDeleteRecord($event)"
        (submitForm)="handleSubmitForm($event)"
      />
    }
  `,
})
export class DynamicScreenPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly store = inject(DynamicScreenStoreService);
  private readonly http = inject(HttpClient, { optional: true });
  private readonly runtimeConfig = inject(PORTAL_RUNTIME_CONFIG, {
    optional: true,
  });
  private readonly eventBus = inject(PORTAL_EVENT_BUS, { optional: true });
  private readonly notifications = inject(PORTAL_NOTIFICATIONS, {
    optional: true,
  });
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isDemoMode =
    (this.runtimeConfig?.dataSourceMode ?? 'demo') === 'demo';

  protected readonly schema = signal<DynamicScreenSchema | null>(null);
  protected readonly schemaLoading = signal(true);
  protected readonly schemaError = signal('');

  protected readonly records = signal<readonly Record<string, unknown>[]>([]);
  protected readonly recordsLoading = signal(false);
  protected readonly recordsError = signal('');
  protected readonly submitting = signal(false);

  private localSequence = 1;

  constructor() {
    this.route.data
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((data) => {
        const config = data['dynamicScreen'] as
          DynamicScreenModuleConfig | undefined;
        if (!config) {
          this.schemaLoading.set(false);
          this.schemaError.set(
            'Configuração de tela dinâmica ausente na rota.',
          );
          return;
        }
        this.loadSchema(config);
      });
  }

  protected reloadRecords(): void {
    const current = this.schema();
    if (current) {
      this.loadRecords(current);
    }
  }

  protected handleCreateRecord(payload: Record<string, unknown>): void {
    const current = this.schema();
    if (!current) {
      return;
    }

    const endpoint =
      current.dataSource?.createEndpoint ?? current.dataSource?.endpoint;

    if (this.shouldUseHttp(current) && endpoint && this.http) {
      this.submitting.set(true);
      this.http
        .post<Record<string, unknown>>(this.resolveEndpoint(endpoint), payload)
        .pipe(take(1), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (created) => {
            this.records.update((list) => [created ?? payload, ...list]);
            this.submitting.set(false);
            this.notifications?.notify({
              type: 'success',
              title: current.title,
              message: 'Registro salvo com sucesso.',
            });
          },
          error: () => {
            this.submitting.set(false);
            this.notifications?.notify({
              type: 'error',
              title: current.title,
              message: 'Não foi possível salvar o registro.',
            });
          },
        });
      return;
    }

    const idField = current.dataSource?.idField ?? 'id';
    const created: Record<string, unknown> = {
      [idField]: `${current.id}-${Date.now()}-${this.localSequence++}`,
      ...payload,
    };
    this.records.update((list) => [created, ...list]);
    this.notifications?.notify({
      type: 'success',
      title: current.title,
      message: 'Registro adicionado com sucesso.',
    });
  }

  protected handleDeleteRecord(id: string): void {
    const current = this.schema();
    if (!current) {
      return;
    }

    const idField = current.dataSource?.idField ?? 'id';
    const endpoint =
      current.dataSource?.deleteEndpoint ?? current.dataSource?.endpoint;

    if (this.shouldUseHttp(current) && endpoint && this.http) {
      const targetUrl = `${this.resolveEndpoint(endpoint).replace(/\/+$/, '')}/${encodeURIComponent(id)}`;
      this.http
        .delete(targetUrl)
        .pipe(take(1), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.records.update((list) =>
              list.filter((row) => String(row[idField] ?? '') !== id),
            );
            this.notifications?.notify({
              type: 'info',
              title: current.title,
              message: 'Registro removido.',
            });
          },
          error: () => {
            this.notifications?.notify({
              type: 'error',
              title: current.title,
              message: 'Não foi possível remover o registro.',
            });
          },
        });
      return;
    }

    this.records.update((list) =>
      list.filter((row) => String(row[idField] ?? '') !== id),
    );
    this.notifications?.notify({
      type: 'info',
      title: current.title,
      message: 'Registro removido.',
    });
  }

  protected handleSubmitForm(payload: Record<string, unknown>): void {
    const current = this.schema();
    if (!current) {
      return;
    }

    const endpoint =
      current.dataSource?.createEndpoint ?? current.dataSource?.endpoint;

    if (this.shouldUseHttp(current) && endpoint && this.http) {
      this.submitting.set(true);
      this.http
        .post(this.resolveEndpoint(endpoint), payload)
        .pipe(take(1), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.submitting.set(false);
            this.notifications?.notify({
              type: 'success',
              title: current.title,
              message: 'Dados enviados com sucesso.',
            });
          },
          error: () => {
            this.submitting.set(false);
            this.notifications?.notify({
              type: 'error',
              title: current.title,
              message: 'Não foi possível enviar os dados.',
            });
          },
        });
      return;
    }

    this.notifications?.notify({
      type: 'success',
      title: current.title,
      message: 'Solicitação registrada em modo demonstrativo.',
    });
  }

  private loadSchema(config: DynamicScreenModuleConfig): void {
    this.schemaLoading.set(true);
    this.schemaError.set('');

    this.store
      .resolveSchema(config)
      .pipe(take(1), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (resolved) => {
          this.schema.set(resolved);
          this.schemaLoading.set(false);
          this.eventBus?.emit({
            type: 'navigation:title',
            title: resolved.title,
          });
          this.loadRecords(resolved);
        },
        error: (err: unknown) => {
          this.schemaLoading.set(false);
          this.schemaError.set(
            err instanceof Error
              ? err.message
              : 'Não foi possível carregar a tela dinâmica.',
          );
        },
      });
  }

  private loadRecords(current: DynamicScreenSchema): void {
    if (current.layout === 'form') {
      this.records.set([]);
      this.recordsLoading.set(false);
      this.recordsError.set('');
      return;
    }

    const endpoint = current.dataSource?.endpoint;
    if (this.shouldUseHttp(current) && endpoint && this.http) {
      this.recordsLoading.set(true);
      this.recordsError.set('');
      this.http
        .get<readonly Record<string, unknown>[]>(this.resolveEndpoint(endpoint))
        .pipe(take(1), takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (items) => {
            this.records.set(Array.isArray(items) ? items : []);
            this.recordsLoading.set(false);
          },
          error: () => {
            this.recordsError.set(
              'Não foi possível carregar os registros da tela.',
            );
            this.recordsLoading.set(false);
          },
        });
      return;
    }

    this.records.set(current.dataSource?.initialData ?? []);
    this.recordsLoading.set(false);
    this.recordsError.set('');
  }

  private shouldUseHttp(current: DynamicScreenSchema): boolean {
    return !this.isDemoMode || current.dataSource?.mode === 'http';
  }

  private resolveEndpoint(endpoint: string): string {
    if (/^https?:\/\//i.test(endpoint)) {
      return endpoint;
    }
    const baseUrl = (this.runtimeConfig?.apiUrl ?? '').replace(/\/+$/, '');
    const normalized = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    return `${baseUrl}${normalized}`;
  }
}
