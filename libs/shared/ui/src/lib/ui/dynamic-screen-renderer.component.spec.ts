import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DynamicScreenSchema } from '@nxseed2/contracts';
import { vi } from 'vitest';
import { DynamicScreenRendererComponent } from './dynamic-screen-renderer.component';

registerLocaleData(localePt, 'pt-BR');

const SAMPLE_CRUD_SCHEMA: DynamicScreenSchema = {
  id: 'suppliers',
  eyebrow: 'Cadastros',
  title: 'Fornecedores',
  description: 'Gerencie fornecedores homologados.',
  layout: 'crud',
  allowCreate: true,
  allowDelete: true,
  kpis: [
    { label: 'Total', aggregate: 'count', variant: 'primary' },
    {
      label: 'Ativos',
      aggregate: 'countWhere',
      field: 'status',
      equals: 'ACTIVE',
      variant: 'success',
    },
    {
      label: 'Volume anual',
      aggregate: 'sum',
      field: 'annualVolume',
      format: 'currency',
      variant: 'info',
    },
  ],
  filters: [
    {
      key: 'search',
      label: 'Buscar',
      type: 'search',
      placeholder: 'Nome ou e-mail',
      searchFields: ['name', 'email'],
    },
    {
      key: 'status',
      label: 'Situação',
      type: 'select',
      options: [
        { label: 'Ativo', value: 'ACTIVE' },
        { label: 'Inativo', value: 'INACTIVE' },
      ],
    },
  ],
  columns: [
    { key: 'name', label: 'Nome' },
    { key: 'email', label: 'E-mail' },
    { key: 'annualVolume', label: 'Volume', format: 'currency', align: 'end' },
    {
      key: 'status',
      label: 'Situação',
      format: 'badge',
      badges: {
        ACTIVE: { label: 'Ativo', variant: 'success' },
        INACTIVE: { label: 'Inativo', variant: 'secondary' },
      },
    },
  ],
  form: {
    title: 'Novo fornecedor',
    submitLabel: 'Cadastrar',
    fields: [
      {
        name: 'name',
        label: 'Razão social',
        type: 'text',
        hint: 'Informe o nome completo da empresa.',
        validation: { required: true, minLength: 3 },
      },
      {
        name: 'email',
        label: 'E-mail',
        type: 'email',
        validation: { required: true },
      },
      {
        name: 'annualVolume',
        label: 'Volume anual',
        type: 'number',
        defaultValue: 0,
        validation: { min: 0 },
      },
      {
        name: 'status',
        label: 'Situação',
        type: 'select',
        defaultValue: 'ACTIVE',
        options: [
          { label: 'Ativo', value: 'ACTIVE' },
          { label: 'Inativo', value: 'INACTIVE' },
        ],
        validation: { required: true },
      },
    ],
  },
};

describe('DynamicScreenRendererComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DynamicScreenRendererComponent],
      providers: [{ provide: LOCALE_ID, useValue: 'pt-BR' }],
    }).compileComponents();
  });

  it('renders KPIs, filters rows by search/select, and emits deleteRecord', async () => {
    const fixture = TestBed.createComponent(DynamicScreenRendererComponent);
    fixture.componentRef.setInput('schema', SAMPLE_CRUD_SCHEMA);
    fixture.componentRef.setInput('records', [
      {
        id: 'sup-1',
        name: 'Alpha Ltda',
        email: 'contato@alpha.com',
        annualVolume: 12000,
        status: 'ACTIVE',
      },
      {
        id: 'sup-2',
        name: 'Beta S.A.',
        email: 'financeiro@beta.com',
        annualVolume: 8000,
        status: 'INACTIVE',
      },
    ]);

    const deleteSpy = vi.fn();
    fixture.componentInstance.deleteRecord.subscribe(deleteSpy);

    fixture.detectChanges();
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain('Fornecedores');
    expect(el.querySelectorAll('tbody tr')).toHaveLength(2);
    expect(el.textContent).toContain('Alpha Ltda');
    expect(el.textContent).toContain('Ativo');

    const searchInput = el.querySelector(
      'input[type="search"]',
    ) as HTMLInputElement;
    searchInput.value = 'Beta';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(el.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(el.textContent).toContain('Beta S.A.');

    const deleteButton = el.querySelector('tbody button') as HTMLButtonElement;
    deleteButton.click();
    expect(deleteSpy).toHaveBeenCalledWith('sup-2');
  });

  it('keeps aria-invalid false before interaction, validates on submit, and emits createRecord when valid', async () => {
    const fixture = TestBed.createComponent(DynamicScreenRendererComponent);
    fixture.componentRef.setInput('schema', SAMPLE_CRUD_SCHEMA);
    fixture.componentRef.setInput('records', []);

    const createSpy = vi.fn();
    fixture.componentInstance.createRecord.subscribe(createSpy);

    fixture.detectChanges();
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    const toggleBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Novo registro'),
    ) as HTMLButtonElement;
    toggleBtn.click();
    fixture.detectChanges();

    const nameInput = el.querySelector(
      '#suppliers-field-name',
    ) as HTMLInputElement;
    const emailInput = el.querySelector(
      '#suppliers-field-email',
    ) as HTMLInputElement;
    expect(nameInput.getAttribute('aria-invalid')).toBe('false');
    expect(nameInput.getAttribute('aria-describedby')).toBe(
      'suppliers-hint-name',
    );

    const submitBtn = el.querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement;
    submitBtn.click();
    fixture.detectChanges();

    expect(createSpy).not.toHaveBeenCalled();
    expect(nameInput.getAttribute('aria-invalid')).toBe('true');
    expect(nameInput.getAttribute('aria-describedby')).toContain(
      'suppliers-error-name',
    );

    nameInput.value = 'Gamma Tecnologia';
    nameInput.dispatchEvent(new Event('input'));
    emailInput.value = 'contato@gamma.com';
    emailInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    submitBtn.click();
    fixture.detectChanges();

    expect(createSpy).toHaveBeenCalledWith({
      name: 'Gamma Tecnologia',
      email: 'contato@gamma.com',
      annualVolume: 0,
      status: 'ACTIVE',
    });
  });
});
