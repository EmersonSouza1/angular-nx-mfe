import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { vi } from 'vitest';
import { FISCAL_OBLIGATIONS_DATA_SOURCE } from './fiscal-obligations.data-source';
import { FiscalObligationsService } from './fiscal-obligations.service';

describe('FiscalObligationsService', () => {
  it('should list the demonstration obligations', async () => {
    TestBed.configureTestingModule({});
    const service = TestBed.inject(FiscalObligationsService);

    const obligations = await firstValueFrom(service.list());

    expect(obligations.length).toBeGreaterThan(0);
    expect(obligations.every((item) => item.id && item.reference)).toBe(true);
  });

  it('caches list() responses and supports forceRefresh and invalidateCache()', async () => {
    const listSpy = vi.fn().mockReturnValue(of([]));
    TestBed.configureTestingModule({
      providers: [
        {
          provide: FISCAL_OBLIGATIONS_DATA_SOURCE,
          useValue: { list: listSpy },
        },
      ],
    });
    const service = TestBed.inject(FiscalObligationsService);

    await firstValueFrom(service.list());
    await firstValueFrom(service.list());
    expect(listSpy).toHaveBeenCalledTimes(1);

    await firstValueFrom(service.list(true));
    expect(listSpy).toHaveBeenCalledTimes(2);

    service.invalidateCache();
    await firstValueFrom(service.list());
    expect(listSpy).toHaveBeenCalledTimes(3);
  });
});
