import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import { NotificationType, PortalNotification } from '@nxseed2/contracts';

@Component({
  selector: 'lib-toast-container',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (notifications().length > 0) {
      <div
        class="toast-stack position-fixed bottom-0 end-0 p-3 d-flex flex-column gap-2"
        aria-live="polite"
        aria-atomic="false"
      >
        @for (item of notifications(); track item.id) {
          <div
            class="alert alert-dismissible shadow-sm mb-0"
            [class]="alertClass(item.type)"
            role="status"
          >
            @if (item.title) {
              <strong class="d-block">{{ item.title }}</strong>
            }
            <span>{{ item.message }}</span>
            <button
              type="button"
              class="btn-close"
              aria-label="Fechar notificação"
              (click)="dismiss.emit(item.id)"
            ></button>
          </div>
        }
      </div>
    }
  `,
  styles: `
    .toast-stack {
      z-index: 1080;
      max-width: min(380px, calc(100vw - 1.5rem));
    }
  `,
})
export class ToastContainerComponent {
  readonly notifications = input.required<readonly PortalNotification[]>();
  readonly dismiss = output<string>();

  protected alertClass(type: NotificationType): string {
    return ALERT_CLASS_MAP[type];
  }
}

const ALERT_CLASS_MAP: Record<NotificationType, string> = {
  info: 'alert-info',
  success: 'alert-success',
  warning: 'alert-warning',
  error: 'alert-danger',
};
