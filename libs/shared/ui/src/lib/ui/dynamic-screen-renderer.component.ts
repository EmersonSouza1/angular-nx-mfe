import { CurrencyPipe, DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import {
  DynamicScreenBadgeRule,
  DynamicScreenColumn,
  DynamicScreenField,
  DynamicScreenSchema,
  DynamicScreenVariant,
} from '@nxseed2/contracts';
import { EmptyStateComponent } from './empty-state.component';
import { PageHeaderComponent } from './page-header.component';

interface ComputedKpi {
  readonly label: string;
  readonly value: number;
  readonly format: 'number' | 'currency';
  readonly className: string;
}

const VARIANT_TEXT_CLASS: Record<DynamicScreenVariant, string> = {
  primary: 'text-primary',
  secondary: 'text-secondary',
  success: 'text-success',
  danger: 'text-danger',
  warning: 'text-warning',
  info: 'text-info',
};

const VARIANT_BADGE_CLASS: Record<DynamicScreenVariant, string> = {
  primary: 'text-bg-primary',
  secondary: 'text-bg-secondary',
  success: 'text-bg-success',
  danger: 'text-bg-danger',
  warning: 'text-bg-warning',
  info: 'text-bg-info',
};

@Component({
  selector: 'lib-dynamic-screen-renderer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CurrencyPipe,
    DatePipe,
    EmptyStateComponent,
    FormsModule,
    PageHeaderComponent,
    ReactiveFormsModule,
  ],
  styleUrl: './dynamic-screen-renderer.component.scss',
  template: `
    <section class="container-fluid px-0">
      <lib-page-header
        [eyebrow]="schema().eyebrow ?? 'Tela dinâmica'"
        [title]="schema().title"
        [description]="schema().description ?? ''"
      >
        @if (demoMode()) {
          <span class="badge text-bg-warning align-self-center">
            Dados demonstrativos
          </span>
        }
        @if (canToggleCreateForm()) {
          <button
            type="button"
            class="btn btn-primary"
            (click)="toggleFormPanel()"
            [attr.aria-expanded]="formPanelOpen()"
          >
            {{ formPanelOpen() ? 'Fechar formulário' : 'Novo registro' }}
          </button>
        }
      </lib-page-header>

      <div class="visually-hidden" aria-live="polite" role="status">
        {{ liveAnnouncement() }}
      </div>

      @if (computedKpis().length > 0) {
        <div class="row g-3 mb-4">
          @for (kpi of computedKpis(); track kpi.label) {
            <div class="col-6 col-lg-3">
              <article class="card h-100 shadow-sm">
                <div class="card-body">
                  <span class="text-body-secondary d-block mb-1">{{
                    kpi.label
                  }}</span>
                  <strong class="d-block fs-3" [class]="kpi.className">
                    @if (kpi.format === 'currency') {
                      {{
                        kpi.value
                          | currency: 'BRL' : 'symbol' : '1.2-2' : 'pt-BR'
                      }}
                    } @else {
                      {{ kpi.value }}
                    }
                  </strong>
                </div>
              </article>
            </div>
          }
        </div>
      }

      @if (showFormSection()) {
        <section
          class="card shadow-sm mb-4"
          [attr.aria-label]="schema().form?.title ?? 'Formulário dinâmico'"
        >
          <div class="card-body">
            @if (schema().form?.title) {
              <h2 class="h5 fw-semibold mb-3">{{ schema().form?.title }}</h2>
            }

            <form
              [formGroup]="formGroup()"
              (ngSubmit)="onFormSubmit()"
              novalidate
            >
              <div class="row g-3">
                @for (field of formFields(); track field.name) {
                  <div [class]="fieldColClass(field)">
                    @if (field.type === 'checkbox') {
                      <div class="form-check mt-2">
                        <input
                          [id]="fieldId(field.name)"
                          type="checkbox"
                          class="form-check-input"
                          [formControlName]="field.name"
                          [attr.aria-invalid]="
                            isFieldInvalid(field.name) ? 'true' : 'false'
                          "
                          [attr.aria-describedby]="fieldDescribedBy(field)"
                          (blur)="onFieldBlur(field)"
                        />
                        <label
                          [for]="fieldId(field.name)"
                          class="form-check-label"
                        >
                          {{ field.label }}
                          @if (field.validation?.required) {
                            <span class="text-danger" aria-hidden="true"
                              >*</span
                            >
                          }
                        </label>
                        @if (field.hint) {
                          <div [id]="hintId(field.name)" class="form-text mt-1">
                            {{ field.hint }}
                          </div>
                        }
                        @if (isFieldInvalid(field.name)) {
                          <div
                            [id]="errorId(field.name)"
                            class="dynamic-field-error text-danger small mt-1"
                          >
                            Erro: {{ fieldErrorMessage(field) }}
                          </div>
                        }
                      </div>
                    } @else {
                      <label [for]="fieldId(field.name)" class="form-label">
                        {{ field.label }}
                        @if (field.validation?.required) {
                          <span class="text-danger" aria-hidden="true">*</span>
                        }
                      </label>

                      @if (field.hint) {
                        <div
                          [id]="hintId(field.name)"
                          class="form-text mt-0 mb-1"
                        >
                          {{ field.hint }}
                        </div>
                      }

                      @if (field.type === 'select') {
                        <select
                          [id]="fieldId(field.name)"
                          class="form-select"
                          [class.is-invalid]="isFieldInvalid(field.name)"
                          [formControlName]="field.name"
                          [required]="Boolean(field.validation?.required)"
                          [attr.aria-invalid]="
                            isFieldInvalid(field.name) ? 'true' : 'false'
                          "
                          [attr.aria-describedby]="fieldDescribedBy(field)"
                          (blur)="onFieldBlur(field)"
                        >
                          <option value="">
                            {{ field.placeholder ?? 'Selecione uma opção' }}
                          </option>
                          @for (opt of field.options ?? []; track opt.value) {
                            <option [value]="opt.value">
                              {{ opt.label }}
                            </option>
                          }
                        </select>
                      } @else if (field.type === 'textarea') {
                        <textarea
                          [id]="fieldId(field.name)"
                          class="form-control"
                          rows="3"
                          [class.is-invalid]="isFieldInvalid(field.name)"
                          [formControlName]="field.name"
                          [placeholder]="field.placeholder ?? ''"
                          [required]="Boolean(field.validation?.required)"
                          [attr.minlength]="field.validation?.minLength ?? null"
                          [attr.maxlength]="field.validation?.maxLength ?? null"
                          [attr.aria-invalid]="
                            isFieldInvalid(field.name) ? 'true' : 'false'
                          "
                          [attr.aria-describedby]="fieldDescribedBy(field)"
                          (blur)="onFieldBlur(field)"
                        ></textarea>
                      } @else {
                        <input
                          [id]="fieldId(field.name)"
                          [type]="field.type"
                          class="form-control"
                          [class.is-invalid]="isFieldInvalid(field.name)"
                          [formControlName]="field.name"
                          [placeholder]="field.placeholder ?? ''"
                          [attr.autocomplete]="field.autocomplete ?? null"
                          [required]="Boolean(field.validation?.required)"
                          [attr.minlength]="field.validation?.minLength ?? null"
                          [attr.maxlength]="field.validation?.maxLength ?? null"
                          [attr.min]="field.validation?.min ?? null"
                          [attr.max]="field.validation?.max ?? null"
                          [attr.pattern]="field.validation?.pattern ?? null"
                          [attr.aria-invalid]="
                            isFieldInvalid(field.name) ? 'true' : 'false'
                          "
                          [attr.aria-describedby]="fieldDescribedBy(field)"
                          (blur)="onFieldBlur(field)"
                        />
                      }

                      @if (isFieldInvalid(field.name)) {
                        <div
                          [id]="errorId(field.name)"
                          class="dynamic-field-error text-danger small mt-1"
                        >
                          Erro: {{ fieldErrorMessage(field) }}
                        </div>
                      }
                    }
                  </div>
                }
              </div>

              <div class="d-flex gap-2 justify-content-end mt-4">
                @if (schema().layout === 'crud') {
                  <button
                    type="button"
                    class="btn btn-outline-secondary"
                    (click)="cancelForm()"
                  >
                    Cancelar
                  </button>
                }
                <button
                  type="submit"
                  class="btn btn-primary"
                  [disabled]="submitting()"
                >
                  {{
                    submitting()
                      ? 'Salvando...'
                      : (schema().form?.submitLabel ?? 'Salvar')
                  }}
                </button>
              </div>
            </form>
          </div>
        </section>
      }

      @if (showTableSection()) {
        <section class="card shadow-sm" aria-label="Listagem de registros">
          @if ((schema().filters?.length ?? 0) > 0) {
            <div class="card-body border-bottom">
              <div class="row g-3">
                @for (filter of schema().filters ?? []; track filter.key) {
                  <div
                    [class]="
                      filter.type === 'search'
                        ? 'col-12 col-md-8'
                        : 'col-12 col-md-4'
                    "
                  >
                    <label [for]="filterId(filter.key)" class="form-label">
                      {{ filter.label }}
                    </label>
                    @if (filter.type === 'select') {
                      <select
                        [id]="filterId(filter.key)"
                        class="form-select"
                        [ngModel]="filterValue(filter.key)"
                        (ngModelChange)="updateFilter(filter.key, $event)"
                      >
                        <option value="ALL">Todos</option>
                        @for (opt of filter.options ?? []; track opt.value) {
                          <option [value]="opt.value">{{ opt.label }}</option>
                        }
                      </select>
                    } @else {
                      <input
                        [id]="filterId(filter.key)"
                        class="form-control"
                        type="search"
                        [placeholder]="filter.placeholder ?? 'Pesquisar...'"
                        [ngModel]="filterValue(filter.key)"
                        (ngModelChange)="updateFilter(filter.key, $event)"
                      />
                    }
                  </div>
                }
              </div>
            </div>
          }

          @if (loading()) {
            <div class="card-body text-center py-5" aria-live="polite">
              <div class="spinner-border text-primary" role="status"></div>
              <p class="text-body-secondary mb-0 mt-3">Carregando dados...</p>
            </div>
          } @else if (error()) {
            <div class="alert alert-danger m-3" role="alert">
              {{ error() }}
              <button
                class="btn btn-sm btn-outline-danger ms-2"
                type="button"
                (click)="reload.emit()"
              >
                Tentar novamente
              </button>
            </div>
          } @else if (filteredRecords().length === 0) {
            <div class="card-body">
              <lib-empty-state
                title="Nenhum registro encontrado"
                description="Ajuste os filtros ou adicione um novo item."
              />
            </div>
          } @else {
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0">
                <thead class="table-light">
                  <tr>
                    @for (col of schema().columns ?? []; track col.key) {
                      <th scope="col" [class]="columnAlignClass(col)">
                        {{ col.label }}
                      </th>
                    }
                    @if (schema().allowDelete) {
                      <th scope="col" class="text-end">Ações</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (
                    row of filteredRecords();
                    track recordTrackId(row, $index)
                  ) {
                    <tr>
                      @for (col of schema().columns ?? []; track col.key) {
                        <td [class]="columnAlignClass(col)">
                          @if (col.format === 'currency') {
                            {{
                              toNumber(row[col.key])
                                | currency: 'BRL' : 'symbol' : '1.2-2' : 'pt-BR'
                            }}
                          } @else if (col.format === 'date') {
                            {{ toDateValue(row[col.key]) | date: 'dd/MM/yyyy' }}
                          } @else if (col.format === 'badge') {
                            @if (resolveBadge(col, row[col.key]); as badge) {
                              <span
                                class="badge"
                                [class]="badgeClass(badge.variant)"
                              >
                                {{ badge.label }}
                              </span>
                            } @else {
                              {{ row[col.key] }}
                            }
                          } @else if (col.format === 'boolean') {
                            {{ row[col.key] ? 'Sim' : 'Não' }}
                          } @else {
                            {{ row[col.key] }}
                          }
                        </td>
                      }
                      @if (schema().allowDelete) {
                        <td class="text-end">
                          <button
                            type="button"
                            class="btn btn-outline-danger btn-sm"
                            (click)="onDeleteRow(row, $index)"
                            [attr.aria-label]="
                              'Remover registro ' + recordTrackId(row, $index)
                            "
                          >
                            Remover
                          </button>
                        </td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      }
    </section>
  `,
})
export class DynamicScreenRendererComponent {
  private readonly hostRef = inject(ElementRef<HTMLElement>);

  readonly schema = input.required<DynamicScreenSchema>();
  readonly records = input<readonly Record<string, unknown>[]>([]);
  readonly loading = input(false);
  readonly submitting = input(false);
  readonly error = input('');
  readonly demoMode = input(false);

  readonly reload = output<void>();
  readonly createRecord = output<Record<string, unknown>>();
  readonly deleteRecord = output<string>();
  readonly submitForm = output<Record<string, unknown>>();

  protected readonly Boolean = Boolean;
  protected readonly formGroup = signal<FormGroup>(new FormGroup({}));
  protected readonly formPanelOpen = signal(false);
  protected readonly submittedOnce = signal(false);
  protected readonly filterValues = signal<Record<string, string>>({});
  protected readonly liveAnnouncement = signal('');

  protected readonly formFields = computed(
    () => this.schema().form?.fields ?? [],
  );

  protected readonly canToggleCreateForm = computed(
    () =>
      this.schema().layout === 'crud' &&
      this.schema().allowCreate !== false &&
      this.formFields().length > 0,
  );

  protected readonly showFormSection = computed(
    () =>
      this.formFields().length > 0 &&
      (this.schema().layout === 'form' || this.formPanelOpen()),
  );

  protected readonly showTableSection = computed(
    () => this.schema().layout === 'crud' || this.schema().layout === 'table',
  );

  protected readonly computedKpis = computed<readonly ComputedKpi[]>(() => {
    const kpis = this.schema().kpis ?? [];
    const rows = this.records();

    return kpis.map((kpi) => {
      let value = 0;
      const field = kpi.field;
      if (kpi.aggregate === 'count') {
        value = rows.length;
      } else if (kpi.aggregate === 'sum' && field) {
        value = rows.reduce((acc, row) => acc + this.toNumber(row[field]), 0);
      } else if (kpi.aggregate === 'countWhere' && field) {
        value = rows.filter((row) => row[field] === kpi.equals).length;
      }

      return {
        label: kpi.label,
        value,
        format: kpi.format ?? 'number',
        className: kpi.variant ? VARIANT_TEXT_CLASS[kpi.variant] : '',
      };
    });
  });

  protected readonly filteredRecords = computed(() => {
    const rows = this.records();
    const filters = this.schema().filters ?? [];
    const values = this.filterValues();
    const columns = this.schema().columns ?? [];

    if (filters.length === 0) {
      return rows;
    }

    return rows.filter((row) =>
      filters.every((filter) => {
        const raw = (values[filter.key] ?? '').trim();
        if (!raw || (filter.type === 'select' && raw === 'ALL')) {
          return true;
        }

        if (filter.type === 'select') {
          return String(row[filter.key] ?? '') === raw;
        }

        const term = raw.toLocaleLowerCase('pt-BR');
        const keys =
          filter.searchFields && filter.searchFields.length > 0
            ? filter.searchFields
            : columns.map((col) => col.key);
        return keys.some((key) =>
          String(row[key] ?? '')
            .toLocaleLowerCase('pt-BR')
            .includes(term),
        );
      }),
    );
  });

  constructor() {
    effect(() => {
      const currentSchema = this.schema();
      this.formGroup.set(this.buildFormGroup(currentSchema.form?.fields ?? []));
      this.submittedOnce.set(false);
      this.formPanelOpen.set(currentSchema.layout === 'form');
      this.filterValues.set({});
      this.liveAnnouncement.set('');
    });
  }

  protected toggleFormPanel(): void {
    this.formPanelOpen.update((open) => !open);
    if (!this.formPanelOpen()) {
      this.resetForm();
    }
  }

  protected cancelForm(): void {
    this.formPanelOpen.set(false);
    this.resetForm();
  }

  protected onFormSubmit(): void {
    const group = this.formGroup();
    this.submittedOnce.set(true);
    group.markAllAsTouched();

    if (group.invalid) {
      this.liveAnnouncement.set(
        'Existem campos com erro. Revise os itens destacados.',
      );
      queueMicrotask(() => {
        const firstInvalid = this.hostRef.nativeElement.querySelector(
          '[aria-invalid="true"]',
        ) as HTMLElement | null;
        firstInvalid?.focus();
      });
      return;
    }

    const payload = this.normalizeFormPayload(
      group.getRawValue() as Record<string, unknown>,
    );

    if (this.schema().layout === 'form') {
      this.submitForm.emit(payload);
    } else {
      this.createRecord.emit(payload);
      this.formPanelOpen.set(false);
    }

    this.liveAnnouncement.set('Formulário enviado com sucesso.');
    this.resetForm();
  }

  protected onDeleteRow(row: Record<string, unknown>, index: number): void {
    const id = this.recordTrackId(row, index);
    this.deleteRecord.emit(id);
  }

  protected onFieldBlur(field: DynamicScreenField): void {
    const control = this.formGroup().get(field.name);
    control?.markAsTouched();
    if (this.isFieldInvalid(field.name)) {
      this.liveAnnouncement.set(
        `${field.label}: ${this.fieldErrorMessage(field)}`,
      );
    }
  }

  protected isFieldInvalid(name: string): boolean {
    const control = this.formGroup().get(name);
    if (!control || !control.invalid) {
      return false;
    }
    return control.touched || this.submittedOnce();
  }

  protected fieldErrorMessage(field: DynamicScreenField): string {
    const control = this.formGroup().get(field.name);
    if (!control?.errors) {
      return '';
    }
    if (control.errors['required'] || control.errors['requiredTrue']) {
      return `O campo "${field.label}" é obrigatório.`;
    }
    if (control.errors['email']) {
      return 'Informe um endereço de e-mail válido.';
    }
    if (control.errors['minlength']) {
      const required = (
        control.errors['minlength'] as { requiredLength: number }
      ).requiredLength;
      return `Informe pelo menos ${required} caracteres.`;
    }
    if (control.errors['maxlength']) {
      const required = (
        control.errors['maxlength'] as { requiredLength: number }
      ).requiredLength;
      return `Informe no máximo ${required} caracteres.`;
    }
    if (control.errors['min']) {
      const min = (control.errors['min'] as { min: number }).min;
      return `O valor mínimo permitido é ${min}.`;
    }
    if (control.errors['max']) {
      const max = (control.errors['max'] as { max: number }).max;
      return `O valor máximo permitido é ${max}.`;
    }
    if (control.errors['pattern']) {
      return (
        field.validation?.patternMessage ??
        `O formato informado para "${field.label}" é inválido.`
      );
    }
    return 'Valor inválido.';
  }

  protected fieldId(name: string): string {
    return `${this.schema().id}-field-${name}`;
  }

  protected hintId(name: string): string {
    return `${this.schema().id}-hint-${name}`;
  }

  protected errorId(name: string): string {
    return `${this.schema().id}-error-${name}`;
  }

  protected filterId(key: string): string {
    return `${this.schema().id}-filter-${key}`;
  }

  protected fieldDescribedBy(field: DynamicScreenField): string | null {
    const ids: string[] = [];
    if (field.hint) {
      ids.push(this.hintId(field.name));
    }
    if (this.isFieldInvalid(field.name)) {
      ids.push(this.errorId(field.name));
    }
    return ids.length > 0 ? ids.join(' ') : null;
  }

  protected fieldColClass(field: DynamicScreenField): string {
    const span = field.colSpan ?? 6;
    return span === 12 ? 'col-12' : `col-12 col-md-${span}`;
  }

  protected filterValue(key: string): string {
    const values = this.filterValues();
    if (key in values) {
      return values[key];
    }
    const filter = this.schema().filters?.find((item) => item.key === key);
    return filter?.type === 'select' ? 'ALL' : '';
  }

  protected updateFilter(key: string, value: string): void {
    this.filterValues.update((current) => ({ ...current, [key]: value }));
  }

  protected columnAlignClass(col: DynamicScreenColumn): string {
    if (col.align === 'end') {
      return 'text-end';
    }
    if (col.align === 'center') {
      return 'text-center';
    }
    return '';
  }

  protected resolveBadge(
    col: DynamicScreenColumn,
    value: unknown,
  ): DynamicScreenBadgeRule | null {
    const key = String(value ?? '');
    return col.badges?.[key] ?? null;
  }

  protected badgeClass(variant: DynamicScreenVariant): string {
    return VARIANT_BADGE_CLASS[variant];
  }

  protected toNumber(value: unknown): number {
    const num = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(num) ? num : 0;
  }

  protected toDateValue(value: unknown): string | number | Date | null {
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      value instanceof Date
    ) {
      return value;
    }
    return null;
  }

  protected recordTrackId(row: Record<string, unknown>, index: number): string {
    const idField = this.schema().dataSource?.idField ?? 'id';
    const candidate = row[idField];
    return candidate !== undefined && candidate !== null
      ? String(candidate)
      : String(index);
  }

  private buildFormGroup(fields: readonly DynamicScreenField[]): FormGroup {
    const controls: Record<string, AbstractControl> = {};
    for (const field of fields) {
      const defaultValue =
        field.defaultValue !== undefined
          ? field.defaultValue
          : field.type === 'checkbox'
            ? false
            : '';
      controls[field.name] = new FormControl(
        defaultValue,
        this.buildValidators(field),
      );
    }
    return new FormGroup(controls);
  }

  private buildValidators(field: DynamicScreenField): ValidatorFn[] {
    const validators: ValidatorFn[] = [];
    const rules = field.validation;

    if (rules?.required) {
      validators.push(
        field.type === 'checkbox'
          ? Validators.requiredTrue
          : Validators.required,
      );
    }
    if (field.type === 'email') {
      validators.push(Validators.email);
    }
    if (rules?.minLength !== undefined) {
      validators.push(Validators.minLength(rules.minLength));
    }
    if (rules?.maxLength !== undefined) {
      validators.push(Validators.maxLength(rules.maxLength));
    }
    if (rules?.min !== undefined) {
      validators.push(Validators.min(rules.min));
    }
    if (rules?.max !== undefined) {
      validators.push(Validators.max(rules.max));
    }
    if (rules?.pattern) {
      validators.push(Validators.pattern(rules.pattern));
    }
    return validators;
  }

  private normalizeFormPayload(
    raw: Record<string, unknown>,
  ): Record<string, unknown> {
    const normalized: Record<string, unknown> = {};
    for (const field of this.formFields()) {
      const value = raw[field.name];
      if (field.type === 'number') {
        normalized[field.name] =
          value === '' || value === null || value === undefined
            ? null
            : Number(value);
      } else if (typeof value === 'string') {
        normalized[field.name] = value.trim();
      } else {
        normalized[field.name] = value;
      }
    }
    return normalized;
  }

  private resetForm(): void {
    const defaults: Record<string, unknown> = {};
    for (const field of this.formFields()) {
      defaults[field.name] =
        field.defaultValue !== undefined
          ? field.defaultValue
          : field.type === 'checkbox'
            ? false
            : '';
    }
    this.formGroup().reset(defaults);
    this.submittedOnce.set(false);
  }
}
