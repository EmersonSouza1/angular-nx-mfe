import {
  ChangeDetectionStrategy,
  Component,
  input,
  model,
  signal,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { PortalModule } from '@nxseed2/contracts';

@Component({
  selector: 'lib-sidenav',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive],
  host: {
    '(document:keydown.escape)': 'closeMobile()',
  },
  template: `
    @if (mobileOpen()) {
      <div
        class="sidenav-backdrop d-md-none"
        aria-hidden="true"
        (click)="closeMobile()"
      ></div>
    }
    <aside
      class="sidenav d-flex flex-column"
      [id]="id()"
      [class.sidenav-collapsed]="collapsed()"
      [class.sidenav-mobile-open]="mobileOpen()"
      [attr.role]="mobileOpen() ? 'dialog' : null"
      [attr.aria-modal]="mobileOpen() ? 'true' : null"
      [attr.aria-label]="mobileOpen() ? 'Menu de navegação' : null"
    >
      <div
        class="sidenav-header d-flex align-items-center justify-content-between"
      >
        @if (!collapsed() || mobileOpen()) {
          <span class="sidenav-brand fw-semibold text-truncate">{{
            brand()
          }}</span>
        }
        <button
          type="button"
          class="sidenav-toggle btn btn-sm d-none d-md-inline-flex"
          (click)="collapsed.set(!collapsed())"
          [attr.aria-expanded]="!collapsed()"
          [attr.aria-label]="collapsed() ? 'Expandir menu' : 'Retrair menu'"
        >
          <span class="sidenav-toggle-icon" [class.rotated]="collapsed()"
            >&#8249;</span
          >
        </button>
        <button
          type="button"
          class="sidenav-toggle btn btn-sm d-md-none"
          (click)="closeMobile()"
          aria-label="Fechar menu"
        >
          &times;
        </button>
      </div>

      <nav class="sidenav-nav flex-grow-1" aria-label="Módulos do portal">
        @for (module of modules(); track module.id) {
          @if (module.children?.length && (!collapsed() || mobileOpen())) {
            <div class="sidenav-group">
              <button
                type="button"
                class="sidenav-link sidenav-group-toggle d-flex align-items-center justify-content-between w-100"
                [attr.aria-expanded]="isExpanded(module.id)"
                (click)="toggleGroup(module.id)"
              >
                <span class="d-flex align-items-center gap-2 min-width-0">
                  <span class="sidenav-link-icon">{{
                    initial(module.label)
                  }}</span>
                  <span class="sidenav-link-label text-truncate">{{
                    module.label
                  }}</span>
                </span>
                <span
                  class="sidenav-chevron"
                  [class.expanded]="isExpanded(module.id)"
                  aria-hidden="true"
                  >&#8250;</span
                >
              </button>

              @if (isExpanded(module.id)) {
                <div class="sidenav-submenu d-flex flex-column">
                  @for (child of module.children; track child.id) {
                    <a
                      class="sidenav-link sidenav-sublink text-truncate"
                      [routerLink]="child.route"
                      routerLinkActive="active"
                      ariaCurrentWhenActive="page"
                      [routerLinkActiveOptions]="{ exact: true }"
                      [title]="child.label"
                      (click)="closeMobile()"
                    >
                      {{ child.label }}
                    </a>
                  }
                </div>
              }
            </div>
          } @else {
            <a
              class="sidenav-link d-flex align-items-center gap-2"
              [routerLink]="module.route"
              routerLinkActive="active"
              ariaCurrentWhenActive="page"
              [routerLinkActiveOptions]="{ exact: module.route === '/' }"
              [title]="module.label"
              (click)="closeMobile()"
            >
              <span class="sidenav-link-icon">{{ initial(module.label) }}</span>
              @if (!collapsed() || mobileOpen()) {
                <span class="sidenav-link-label text-truncate">{{
                  module.label
                }}</span>
              }
            </a>
          }
        }
      </nav>
    </aside>
  `,
  styleUrl: './sidenav.component.scss',
})
export class SidenavComponent {
  readonly id = input('portal-sidenav');
  readonly modules = input.required<PortalModule[]>();
  readonly brand = input('Portal');
  readonly collapsed = model(false);
  readonly mobileOpen = model(false);

  protected readonly expandedGroups = signal<ReadonlySet<string>>(new Set());

  protected isExpanded(groupId: string): boolean {
    return this.expandedGroups().has(groupId);
  }

  protected toggleGroup(groupId: string): void {
    this.expandedGroups.update((current) => {
      const next = new Set(current);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  }

  protected closeMobile(): void {
    if (this.mobileOpen()) {
      this.mobileOpen.set(false);
    }
  }

  protected initial(label: string): string {
    return label.trim().charAt(0).toUpperCase();
  }
}
