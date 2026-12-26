import { DestroyRef, inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FiscalObligation, PORTAL_EVENT_BUS } from '@nxseed2/contracts';
import { catchError, Observable, shareReplay, throwError } from 'rxjs';
import { FISCAL_OBLIGATIONS_DATA_SOURCE } from './fiscal-obligations.data-source';

@Injectable({ providedIn: 'root' })
export class FiscalObligationsService {
  private readonly dataSource = inject(FISCAL_OBLIGATIONS_DATA_SOURCE);
  private readonly eventBus = inject(PORTAL_EVENT_BUS, { optional: true });
  private readonly destroyRef = inject(DestroyRef);
  private cached$: Observable<readonly FiscalObligation[]> | null = null;

  constructor() {
    this.eventBus?.events$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((event) => {
        if (
          event.type === 'auth:logout' ||
          event.type === 'auth:unauthorized'
        ) {
          this.invalidateCache();
        }
      });
  }

  list(forceRefresh = false): Observable<readonly FiscalObligation[]> {
    if (forceRefresh || !this.cached$) {
      this.cached$ = this.dataSource.list().pipe(
        catchError((error: unknown) => {
          this.cached$ = null;
          return throwError(() => error);
        }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }
    return this.cached$;
  }

  invalidateCache(): void {
    this.cached$ = null;
  }
}
