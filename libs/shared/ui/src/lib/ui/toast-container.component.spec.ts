import { TestBed } from '@angular/core/testing';
import { PortalNotification } from '@nxseed2/contracts';
import { ToastContainerComponent } from './toast-container.component';

describe('ToastContainerComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ToastContainerComponent],
    }).compileComponents();
  });

  it('renders notifications with severity styling and emits dismiss on close', async () => {
    const notifications: PortalNotification[] = [
      {
        id: 'n-1',
        type: 'error',
        title: 'Erro',
        message: 'Falha ao carregar módulo.',
      },
    ];

    const fixture = TestBed.createComponent(ToastContainerComponent);
    fixture.componentRef.setInput('notifications', notifications);

    const dismissedIds: string[] = [];
    fixture.componentInstance.dismiss.subscribe((id) => dismissedIds.push(id));

    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const alert = element.querySelector('[role="status"]');
    expect(alert?.classList.contains('alert-danger')).toBe(true);
    expect(alert?.textContent).toContain('Erro');
    expect(alert?.textContent).toContain('Falha ao carregar módulo.');

    (
      element.querySelector(
        'button[aria-label="Fechar notificação"]',
      ) as HTMLButtonElement
    ).click();
    expect(dismissedIds).toEqual(['n-1']);
  });
});
