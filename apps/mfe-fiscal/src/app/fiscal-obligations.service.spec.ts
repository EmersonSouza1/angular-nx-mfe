import { TestBed } from '@angular/core/testing';
import { PORTAL_EVENT_BUS, PortalEvent } from '@nxseed2/contracts';
import { firstValueFrom, of, Subject, throwError } from 'rxjs';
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

  it('evicts cache on error and automatically invalidates on auth:logout / auth:unauthorized events', async () => {
    const events$ = new Subject<PortalEvent>();
    const listSpy = vi
      .fn()
      .mockReturnValueOnce(throwError(() => new Error('HTTP 500')))
      .mockReturnValue(of([]));

    TestBed.configureTestingModule({
      providers: [
        {
          provide: FISCAL_OBLIGATIONS_DATA_SOURCE,
          useValue: { list: listSpy },
        },
        {
          provide: PORTAL_EVENT_BUS,
          useValue: {
            events$: events$.asObservable(),
            emit: (e: PortalEvent) => events$.next(e),
          },
        },
      ],
    });
    const service = TestBed.inject(FiscalObligationsService);

    await expect(firstValueFrom(service.list())).rejects.toThrow('HTTP 500');
    await firstValueFrom(service.list());
    expect(listSpy).toHaveBeenCalledTimes(2);

    await firstValueFrom(service.list());
    expect(listSpy).toHaveBeenCalledTimes(2);

    events$.next({ type: 'auth:logout', reason: 'manual' });
    await firstValueFrom(service.list());
    expect(listSpy).toHaveBeenCalledTimes(3);

    events$.next({ type: 'auth:unauthorized' });
    await firstValueFrom(service.list());
    expect(listSpy).toHaveBeenCalledTimes(4);
  });
});
