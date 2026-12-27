import { PortalModule } from './module-contracts';

export type DynamicScreenFieldType =
  'text' | 'email' | 'number' | 'date' | 'select' | 'textarea' | 'checkbox';

export interface DynamicScreenOption {
  readonly label: string;
  readonly value: string;
}

export interface DynamicScreenFieldValidation {
  readonly required?: boolean;
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly min?: number;
  readonly max?: number;
  readonly pattern?: string;
  readonly patternMessage?: string;
}

export interface DynamicScreenField {
  readonly name: string;
  readonly label: string;
  readonly type: DynamicScreenFieldType;
  readonly placeholder?: string;
  readonly hint?: string;
  readonly defaultValue?: string | number | boolean;
  readonly colSpan?: 12 | 6 | 4 | 3;
  readonly options?: readonly DynamicScreenOption[];
  readonly validation?: DynamicScreenFieldValidation;
  readonly autocomplete?: string;
}

export type DynamicScreenColumnFormat =
  'text' | 'currency' | 'date' | 'badge' | 'boolean';

export type DynamicScreenVariant =
  'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info';

export interface DynamicScreenBadgeRule {
  readonly label: string;
  readonly variant: DynamicScreenVariant;
}

export interface DynamicScreenColumn {
  readonly key: string;
  readonly label: string;
  readonly format?: DynamicScreenColumnFormat;
  readonly align?: 'start' | 'center' | 'end';
  readonly badges?: Readonly<Record<string, DynamicScreenBadgeRule>>;
}

export interface DynamicScreenFilter {
  readonly key: string;
  readonly label: string;
  readonly type: 'search' | 'select';
  readonly placeholder?: string;
  readonly searchFields?: readonly string[];
  readonly options?: readonly DynamicScreenOption[];
}

export interface DynamicScreenKpi {
  readonly label: string;
  readonly aggregate: 'count' | 'sum' | 'countWhere';
  readonly field?: string;
  readonly equals?: string | number | boolean;
  readonly format?: 'number' | 'currency';
  readonly variant?: DynamicScreenVariant;
}

export interface DynamicScreenDataSource {
  readonly mode?: 'static' | 'http';
  readonly endpoint?: string;
  readonly createEndpoint?: string;
  readonly deleteEndpoint?: string;
  readonly idField?: string;
  readonly initialData?: readonly Record<string, unknown>[];
}

export interface DynamicScreenFormConfig {
  readonly title?: string;
  readonly submitLabel?: string;
  readonly fields: readonly DynamicScreenField[];
}

export interface DynamicScreenSchema {
  readonly id: string;
  readonly eyebrow?: string;
  readonly title: string;
  readonly description?: string;
  readonly layout: 'crud' | 'table' | 'form';
  readonly kpis?: readonly DynamicScreenKpi[];
  readonly filters?: readonly DynamicScreenFilter[];
  readonly columns?: readonly DynamicScreenColumn[];
  readonly form?: DynamicScreenFormConfig;
  readonly allowCreate?: boolean;
  readonly allowDelete?: boolean;
  readonly dataSource?: DynamicScreenDataSource;
}

export interface DynamicScreenModuleConfig {
  readonly schemaId: string;
  readonly schemaUrl?: string;
  readonly schema?: DynamicScreenSchema;
}

export interface PortalCatalogResponse {
  readonly modules: readonly PortalModule[];
  readonly screens?: Readonly<Record<string, DynamicScreenSchema>>;
  readonly remotes?: Readonly<Record<string, string>>;
}
