import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FiscalObligation, PORTAL_RUNTIME_CONFIG } from '@nxseed2/contracts';
import { of } from 'rxjs';
import { FiscalObligationsComponent } from './fiscal-obligations.component';
import { FISCAL_OBLIGATIONS_DATA_SOURCE } from './fiscal-obligations.data-source';

registerLocaleData(localePt, 'pt-BR');

const OBLIGATIONS: readonly FiscalObligation[] = [
  {
    id: 'obl-test',
    reference: 'ICMS 06/2026',
    company: 'Empresa Teste',
    dueDate: '2026-07-20',
    amount: 18450.75,
    status: 'OPEN',
  },
];

describe('FiscalObligationsComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FiscalObligationsComponent],
      providers: [
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        {
          provide: FISCAL_OBLIGATIONS_DATA_SOURCE,
          useValue: { list: () => of(OBLIGATIONS) },
        },
      ],
    }).compileComponents();
  });

  it('should render obligations with pt-BR currency formatting', async () => {
    const fixture = TestBed.createComponent(FiscalObligationsComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const row = (fixture.nativeElement as HTMLElement).querySelector(
      'tbody tr',
    );
    expect(row?.textContent).toContain('ICMS 06/2026');
    expect(row?.textContent).toContain('20/07/2026');
    expect(row?.textContent).toMatch(/R\$\s18\.450,75/);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Dados demonstrativos',
    );
  });

  it('hides demonstration badge when runtime dataSourceMode is http', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [FiscalObligationsComponent],
      providers: [
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        {
          provide: PORTAL_RUNTIME_CONFIG,
          useValue: { dataSourceMode: 'http' },
        },
        {
          provide: FISCAL_OBLIGATIONS_DATA_SOURCE,
          useValue: { list: () => of(OBLIGATIONS) },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(FiscalObligationsComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain(
      'Dados demonstrativos',
    );
  });
});
