import {
  ChangeDetectionStrategy,
  Component,
  input,
  model,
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

  protected closeMobile(): void {
    if (this.mobileOpen()) {
      this.mobileOpen.set(false);
    }
  }

  protected initial(label: string): string {
    return label.trim().charAt(0).toUpperCase();
  }
}
