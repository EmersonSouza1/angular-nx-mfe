import 'zone.js';
import 'zone.js/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FiscalObligation } from '@nxseed2/contracts';
import { of, throwError } from 'rxjs';
import { FiscalDashboardComponent } from './fiscal-dashboard.component';
import { FISCAL_OBLIGATIONS_DATA_SOURCE } from './fiscal-obligations.data-source';

const OBLIGATIONS: readonly FiscalObligation[] = [
  {
    id: '1',
    reference: 'ICMS',
    company: 'Matriz',
    dueDate: '2026-07-20',
    amount: 100,
    status: 'OPEN',
  },
  {
    id: '2',
    reference: 'ISS',
    company: 'Matriz',
    dueDate: '2026-07-21',
    amount: 200,
    status: 'OPEN',
  },
  {
    id: '3',
    reference: 'SPED',
    company: 'Matriz',
    dueDate: '2026-07-18',
    amount: 0,
    status: 'PROCESSING',
  },
  {
    id: '4',
    reference: 'DCTF',
    company: 'Matriz',
    dueDate: '2026-07-10',
    amount: 300,
    status: 'OVERDUE',
  },
  {
    id: '5',
    reference: 'PIS',
    company: 'Matriz',
    dueDate: '2026-06-20',
    amount: 400,
    status: 'COMPLETED',
  },
];

describe('FiscalDashboardComponent', () => {
  it('computes indicator counts from FISCAL_OBLIGATIONS_DATA_SOURCE', async () => {
    await TestBed.configureTestingModule({
      imports: [FiscalDashboardComponent],
      providers: [
        provideRouter([]),
        {
          provide: FISCAL_OBLIGATIONS_DATA_SOURCE,
          useValue: { list: () => of(OBLIGATIONS) },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(FiscalDashboardComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const cards = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('article.card'),
    ).map((card) => ({
      label: card.querySelector('span')?.textContent?.trim(),
      value: card.querySelector('strong')?.textContent?.trim(),
    }));

    expect(cards).toEqual([
      { label: 'Obrigações abertas', value: '2' },
      { label: 'Em processamento', value: '1' },
      { label: 'Vencidas', value: '1' },
      { label: 'Concluídas no mês', value: '1' },
    ]);
  });

  it('displays error alert with retry button when loading fails', async () => {
    let shouldFail = true;
    await TestBed.configureTestingModule({
      imports: [FiscalDashboardComponent],
      providers: [
        provideRouter([]),
        {
          provide: FISCAL_OBLIGATIONS_DATA_SOURCE,
          useValue: {
            list: () =>
              shouldFail
                ? throwError(() => new Error('Network error'))
                : of(OBLIGATIONS),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(FiscalDashboardComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'Não foi possível carregar os indicadores fiscais.',
    );

    shouldFail = false;
    (
      element.querySelector('[role="alert"] button') as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(element.querySelectorAll('article.card')).toHaveLength(4);
  });
});
