import { inject, Injectable } from '@angular/core';
import { FiscalObligation } from '@nxseed2/contracts';
import { Observable, shareReplay } from 'rxjs';
import { FISCAL_OBLIGATIONS_DATA_SOURCE } from './fiscal-obligations.data-source';

@Injectable({ providedIn: 'root' })
export class FiscalObligationsService {
  private readonly dataSource = inject(FISCAL_OBLIGATIONS_DATA_SOURCE);
  private cached$: Observable<readonly FiscalObligation[]> | null = null;

  list(forceRefresh = false): Observable<readonly FiscalObligation[]> {
    if (forceRefresh || !this.cached$) {
      this.cached$ = this.dataSource
        .list()
        .pipe(shareReplay({ bufferSize: 1, refCount: false }));
    }
    return this.cached$;
  }

  invalidateCache(): void {
    this.cached$ = null;
  }
}
