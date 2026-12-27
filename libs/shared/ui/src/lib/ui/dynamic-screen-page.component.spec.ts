import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import {
  DynamicScreenSchema,
  PORTAL_EVENT_BUS,
  PORTAL_NOTIFICATIONS,
  PortalEvent,
  PortalNotification,
} from '@nxseed2/contracts';
import { of, Subject } from 'rxjs';
import { vi } from 'vitest';
import { DynamicScreenPageComponent } from './dynamic-screen-page.component';
import { createDynamicScreenRoute } from './dynamic-screen-route';
import { DynamicScreenStoreService } from './dynamic-screen-store.service';

registerLocaleData(localePt, 'pt-BR');

const TEST_SCHEMA: DynamicScreenSchema = {
  id: 'fornecedores',
  eyebrow: 'Server-Driven UI',
  title: 'Fornecedores homologados',
  layout: 'crud',
  allowCreate: true,
  allowDelete: true,
  columns: [{ key: 'name', label: 'Nome' }],
  form: {
    title: 'Novo fornecedor',
    fields: [
      {
        name: 'name',
        label: 'Nome',
        type: 'text',
        validation: { required: true },
      },
    ],
  },
  dataSource: {
    mode: 'static',
    idField: 'id',
    initialData: [{ id: 'f-1', name: 'Alpha Ltda' }],
  },
};

describe('DynamicScreenPageComponent & createDynamicScreenRoute', () => {
  it('createDynamicScreenRoute builds a route from inline schema or schema reference', () => {
    const inlineRoute = createDynamicScreenRoute('fornecedores', TEST_SCHEMA, {
      moduleLabel: 'Fornecedores',
    });
    expect(inlineRoute.path).toBe('fornecedores');
    expect(inlineRoute.component).toBe(DynamicScreenPageComponent);
    expect(inlineRoute.data?.['dynamicScreen']).toEqual({
      schemaId: 'fornecedores',
      schema: TEST_SCHEMA,
    });

    const remoteRoute = createDynamicScreenRoute('notas', {
      schemaId: 'notas',
      schemaUrl: '/api/fiscal/screens/notas',
    });
    expect(remoteRoute.path).toBe('notas');
    expect(remoteRoute.data?.['dynamicScreen']).toEqual({
      schemaId: 'notas',
      schemaUrl: '/api/fiscal/screens/notas',
    });
  });

  it('resolves schema from DynamicScreenStoreService, emits page title, and supports local CRUD', async () => {
    const events$ = new Subject<PortalEvent>();
    const emit = vi.fn((event: PortalEvent) => events$.next(event));
    const items = signal<readonly PortalNotification[]>([]);
    const notify = vi.fn((input: Omit<PortalNotification, 'id'>) => {
      const id = `n-${items().length + 1}`;
      items.update((list) => [...list, { ...input, id }]);
      return id;
    });

    await TestBed.configureTestingModule({
      imports: [DynamicScreenPageComponent],
      providers: [
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        {
          provide: ActivatedRoute,
          useValue: {
            data: of({ dynamicScreen: { schemaId: 'fornecedores' } }),
          },
        },
        {
          provide: PORTAL_EVENT_BUS,
          useValue: { events$: events$.asObservable(), emit },
        },
        {
          provide: PORTAL_NOTIFICATIONS,
          useValue: {
            notifications: items.asReadonly(),
            notify,
            dismiss: vi.fn(),
            clear: vi.fn(),
          },
        },
      ],
    }).compileComponents();

    const store = TestBed.inject(DynamicScreenStoreService);
    store.registerSchema(TEST_SCHEMA);

    const fixture = TestBed.createComponent(DynamicScreenPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain(
      'Fornecedores homologados',
    );
    expect(el.textContent).toContain('Alpha Ltda');
    expect(emit).toHaveBeenCalledWith({
      type: 'navigation:title',
      title: 'Fornecedores homologados',
    });

    const removeBtn = el.querySelector('tbody button') as HTMLButtonElement;
    removeBtn.click();
    fixture.detectChanges();

    expect(el.querySelectorAll('tbody tr')).toHaveLength(0);
    expect(notify).toHaveBeenCalled();
  });
});
