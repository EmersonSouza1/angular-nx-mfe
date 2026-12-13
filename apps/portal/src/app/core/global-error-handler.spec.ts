import { TestBed } from '@angular/core/testing';
import { PORTAL_EVENT_BUS, PORTAL_NOTIFICATIONS } from '@nxseed2/contracts';
import { vi } from 'vitest';
import { GlobalErrorHandler } from './global-error-handler';

describe('GlobalErrorHandler', () => {
  it('identifies error source, emits mfe:error event, and notifies user', () => {
    const emitSpy = vi.fn();
    const notifySpy = vi.fn();
    const consoleSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);

    TestBed.configureTestingModule({
      providers: [
        GlobalErrorHandler,
        { provide: PORTAL_EVENT_BUS, useValue: { emit: emitSpy } },
        { provide: PORTAL_NOTIFICATIONS, useValue: { notify: notifySpy } },
      ],
    });

    const handler = TestBed.inject(GlobalErrorHandler);
    const error = new Error('Falha no widget');
    error.stack = 'Error: Falha\n at http://localhost:4201/chunk.js:1:1';

    handler.handleError(error);

    expect(consoleSpy).toHaveBeenCalled();
    expect(emitSpy).toHaveBeenCalledWith({
      type: 'mfe:error',
      remoteName: 'mfe-fiscal',
      message: 'Falha no widget',
    });
    expect(notifySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'error',
        title: 'Erro no módulo mfe-fiscal',
      }),
    );

    consoleSpy.mockRestore();
  });
});
