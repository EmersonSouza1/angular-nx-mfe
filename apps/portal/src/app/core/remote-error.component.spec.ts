import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { RemoteErrorComponent } from './remote-error.component';
import { PORTAL_REMOTE_RETRY } from './remote-retry.token';

describe('RemoteErrorComponent', () => {
  const retrySpy = vi.fn().mockResolvedValue(true);

  beforeEach(async () => {
    retrySpy.mockClear();
    await TestBed.configureTestingModule({
      imports: [RemoteErrorComponent],
      providers: [
        provideRouter([]),
        { provide: PORTAL_REMOTE_RETRY, useValue: retrySpy },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: { remoteName: 'Fiscal', remoteRoute: '/fiscal' },
            },
          },
        },
      ],
    }).compileComponents();
  });

  it('renders the unavailable message with the remote name and link to home', () => {
    const fixture = TestBed.createComponent(RemoteErrorComponent);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain(
      'Módulo temporariamente indisponível',
    );
    expect(compiled.textContent).toContain('módulo Fiscal');
    expect(compiled.querySelector('a[href="/"]')?.textContent).toContain(
      'Voltar ao início',
    );
  });

  it('retries via PORTAL_REMOTE_RETRY without reloading the browser window', async () => {
    const fixture = TestBed.createComponent(RemoteErrorComponent);
    fixture.detectChanges();

    const retryButton = (fixture.nativeElement as HTMLElement).querySelector(
      'button.btn-primary',
    ) as HTMLButtonElement;
    retryButton.click();
    await fixture.whenStable();

    expect(retrySpy).toHaveBeenCalledTimes(1);
  });
});
