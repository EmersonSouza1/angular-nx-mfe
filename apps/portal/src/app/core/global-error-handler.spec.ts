import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import {
  PORTAL_EVENT_BUS,
  PORTAL_NOTIFICATIONS,
  PORTAL_TELEMETRY,
} from '@nxseed2/contracts';
import { vi } from 'vitest';
import { GlobalErrorHandler } from './global-error-handler';
import {
  PORTAL_RUNTIME_CONFIG,
  resetFederationManifest,
  setFederationManifest,
} from './runtime-config';

describe('GlobalErrorHandler', () => {
  afterEach(() => {
    resetFederationManifest();
  });

  it('detects any remote dynamically from federation manifest, records telemetry with correlationId, and notifies user', () => {
    const emitSpy = vi.fn();
    const notifySpy = vi.fn();
    const recordErrorSpy = vi.fn();
    setFederationManifest({
      'mfe-fiscal': 'http://localhost:4201/remoteEntry.json',
      'mfe-financeiro': 'https://cdn.corp.local/financeiro/remoteEntry.json',
    });

    TestBed.configureTestingModule({
      providers: [
        GlobalErrorHandler,
        { provide: PORTAL_EVENT_BUS, useValue: { emit: emitSpy } },
        { provide: PORTAL_NOTIFICATIONS, useValue: { notify: notifySpy } },
        {
          provide: PORTAL_TELEMETRY,
          useValue: {
            recordError: recordErrorSpy,
            getLastCorrelationId: () => 'corr-xyz',
            setLastCorrelationId: vi.fn(),
          },
        },
      ],
    });

    const handler = TestBed.inject(GlobalErrorHandler);
    const error = new Error('Falha no widget');
    error.stack =
      'Error: Falha\n at https://cdn.corp.local/financeiro/chunk.js:1:1';

    handler.handleError(error);

    expect(recordErrorSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        source: 'mfe-financeiro',
        message: 'Falha no widget',
        correlationId: 'corr-xyz',
      }),
    );
    expect(emitSpy).toHaveBeenCalledWith({
      type: 'mfe:error',
      remoteName: 'mfe-financeiro',
      message: 'Falha no widget',
      correlationId: 'corr-xyz',
    });
    expect(notifySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'error',
        title: 'Erro no módulo mfe-financeiro',
      }),
    );
  });

  it('falls back to active route module mapping when stack does not contain remote URL', () => {
    const emitSpy = vi.fn();
    const notifySpy = vi.fn();
    const consoleSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);

    TestBed.configureTestingModule({
      providers: [
        GlobalErrorHandler,
        { provide: Router, useValue: { url: '/fiscal/obrigacoes' } },
        {
          provide: PORTAL_RUNTIME_CONFIG,
          useValue: {
            modules: [
              {
                id: 'fiscal',
                label: 'Fiscal',
                route: '/fiscal',
                remote: {
                  remoteName: 'mfe-fiscal',
                  exposedModule: './routes',
                  exportName: 'MFE_FISCAL_ROUTES',
                },
              },
            ],
          },
        },
        { provide: PORTAL_EVENT_BUS, useValue: { emit: emitSpy } },
        { provide: PORTAL_NOTIFICATIONS, useValue: { notify: notifySpy } },
      ],
    });

    const handler = TestBed.inject(GlobalErrorHandler);
    const error = new Error('Erro sem URL no stack');
    error.stack = 'Error: generic';

    handler.handleError(error);

    expect(emitSpy).toHaveBeenCalledWith({
      type: 'mfe:error',
      remoteName: 'mfe-fiscal',
      message: 'Erro sem URL no stack',
    });
    consoleSpy.mockRestore();
  });
});
