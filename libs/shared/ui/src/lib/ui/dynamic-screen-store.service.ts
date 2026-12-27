import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import {
  DynamicScreenModuleConfig,
  DynamicScreenSchema,
} from '@nxseed2/contracts';
import { Observable, of, tap, throwError } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class DynamicScreenStoreService {
  private readonly http = inject(HttpClient, { optional: true });
  private readonly schemasState = signal<
    ReadonlyMap<string, DynamicScreenSchema>
  >(new Map());

  readonly schemas = this.schemasState.asReadonly();

  registerSchemas(
    entries: Readonly<Record<string, DynamicScreenSchema>>,
  ): void {
    this.schemasState.update((current) => {
      const next = new Map(current);
      for (const [key, schema] of Object.entries(entries)) {
        next.set(key, schema);
      }
      return next;
    });
  }

  registerSchema(schema: DynamicScreenSchema): void {
    this.schemasState.update((current) => {
      const next = new Map(current);
      next.set(schema.id, schema);
      return next;
    });
  }

  getSchema(schemaId: string): DynamicScreenSchema | undefined {
    return this.schemasState().get(schemaId);
  }

  clear(): void {
    this.schemasState.set(new Map());
  }

  resolveSchema(
    config: DynamicScreenModuleConfig,
  ): Observable<DynamicScreenSchema> {
    if (config.schema) {
      return of(config.schema);
    }

    const cached = this.getSchema(config.schemaId);
    if (cached) {
      return of(cached);
    }

    if (config.schemaUrl && this.http) {
      return this.http
        .get<DynamicScreenSchema>(config.schemaUrl)
        .pipe(tap((schema) => this.registerSchema(schema)));
    }

    return throwError(
      () =>
        new Error(
          `Definição da tela dinâmica "${config.schemaId}" não encontrada no catálogo.`,
        ),
    );
  }
}
