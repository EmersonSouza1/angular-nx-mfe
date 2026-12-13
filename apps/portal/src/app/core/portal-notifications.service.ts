import { Injectable, signal } from '@angular/core';
import {
  PortalNotification,
  PortalNotificationService,
} from '@nxseed2/contracts';

@Injectable({ providedIn: 'root' })
export class PortalNotificationCenter implements PortalNotificationService {
  private readonly items = signal<readonly PortalNotification[]>([]);
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
  private sequence = 0;

  readonly notifications = this.items.asReadonly();

  notify(input: Omit<PortalNotification, 'id'>): string {
    const id = `notif-${++this.sequence}`;
    const entry: PortalNotification = { ...input, id };
    this.items.update((list) => [...list, entry]);

    const durationMs = input.durationMs ?? 5000;
    if (durationMs > 0) {
      const timer = setTimeout(() => this.dismiss(id), durationMs);
      this.timers.set(id, timer);
    }

    return id;
  }

  dismiss(id: string): void {
    const timer = this.timers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
    this.items.update((list) => list.filter((item) => item.id !== id));
  }

  clear(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
    this.items.set([]);
  }
}
