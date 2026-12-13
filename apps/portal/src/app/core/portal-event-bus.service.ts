import { Injectable } from '@angular/core';
import { PortalEvent, PortalEventBus } from '@nxseed2/contracts';
import { Subject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class PortalEventBusService implements PortalEventBus {
  private readonly subject = new Subject<PortalEvent>();
  readonly events$ = this.subject.asObservable();

  emit(event: PortalEvent): void {
    this.subject.next(event);
  }
}
