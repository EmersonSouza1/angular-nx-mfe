import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  AUTH_PROVIDER,
  AuthService,
  DEMO_AUTH_ACCOUNTS,
  DemoAuthAccount,
} from '@nxseed2/auth';
import { take } from 'rxjs';
import { PortalModuleRegistryService } from './portal-module-registry.service';
import { PORTAL_RUNTIME_CONFIG } from './runtime-config';

@Component({
  selector: 'app-login',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  styleUrl: './login.component.scss',
  template: `
    <main
      class="login-page min-vh-100 d-flex align-items-center justify-content-center bg-body-tertiary p-3 p-sm-4"
    >
      <section
        class="login-card card shadow-sm border-0 w-100"
        aria-labelledby="login-heading"
      >
        <div class="card-body p-4 p-sm-5">
          <header class="mb-4">
            <div
              class="d-flex align-items-center justify-content-between gap-2 mb-2"
            >
              <span class="text-primary fw-semibold text-uppercase small">
                Portal Corporativo
              </span>
              <span class="badge text-bg-light border">
                {{ environmentLabel }}
              </span>
            </div>
            <h1 id="login-heading" class="h3 fw-bold mb-1">Entrar</h1>
            <p class="text-body-secondary mb-0">
              Acesse sua conta para continuar.
            </p>
          </header>

          <form (ngSubmit)="submit()" novalidate>
            <div class="mb-3">
              <label for="email" class="form-label">E-mail</label>
              <input
                id="email"
                name="email"
                type="email"
                class="form-control"
                autocomplete="username"
                spellcheck="false"
                enterkeyhint="next"
                required
                placeholder="nome@portal.local"
                [ngModel]="email()"
                (ngModelChange)="email.set($event)"
              />
            </div>

            <div class="mb-3">
              <label for="password" class="form-label">Senha</label>
              <div class="input-group">
                <input
                  id="password"
                  name="password"
                  [type]="showPassword() ? 'text' : 'password'"
                  class="form-control"
                  autocomplete="current-password"
                  enterkeyhint="done"
                  required
                  placeholder="Digite sua senha"
                  [ngModel]="password()"
                  (ngModelChange)="password.set($event)"
                />
                <button
                  type="button"
                  class="btn btn-outline-secondary"
                  (click)="showPassword.set(!showPassword())"
                  [attr.aria-pressed]="showPassword()"
                  [attr.aria-label]="
                    showPassword() ? 'Ocultar senha' : 'Mostrar senha'
                  "
                >
                  {{ showPassword() ? 'Ocultar' : 'Mostrar' }}
                </button>
              </div>
            </div>

            @if (error()) {
              <div class="alert alert-danger py-2 mb-3" role="alert">
                {{ error() }}
              </div>
            }

            <button
              type="submit"
              class="btn btn-primary w-100"
              [disabled]="submitting()"
            >
              {{ submitting() ? 'Entrando...' : 'Entrar' }}
            </button>
          </form>

          @if (showDemoAccounts) {
            <hr class="my-4" />

            <section aria-label="Perfis de demonstração">
              <h2 class="h6 text-body-secondary fw-semibold mb-2">
                Perfis de demonstração
              </h2>
              <div class="d-grid gap-2">
                @for (account of demoAccounts; track account.email) {
                  <button
                    type="button"
                    class="btn btn-outline-secondary btn-sm text-start"
                    (click)="fillDemoAccount(account)"
                  >
                    <span class="d-block fw-semibold">{{ account.label }}</span>
                    <span class="d-block small text-body-secondary">
                      {{ account.email }} &middot; {{ account.description }}
                    </span>
                  </button>
                }
              </div>
            </section>
          }
        </div>
      </section>
    </main>
  `,
})
export class LoginComponent {
  private readonly authProvider = inject(AUTH_PROVIDER);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly runtimeConfig = inject(PORTAL_RUNTIME_CONFIG);
  private readonly moduleRegistry = inject(PortalModuleRegistryService);

  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly showPassword = signal(false);
  protected readonly submitting = signal(false);
  protected readonly error = signal('');
  protected readonly demoAccounts = DEMO_AUTH_ACCOUNTS;
  protected readonly environmentLabel = this.runtimeConfig.environment.label;
  protected readonly showDemoAccounts =
    !this.runtimeConfig.environment.production &&
    (this.runtimeConfig.authMode ?? 'local') === 'local';

  protected fillDemoAccount(account: DemoAuthAccount): void {
    this.email.set(account.email);
    this.password.set(account.password);
    this.error.set('');
  }

  protected submit(): void {
    const email = this.email().trim();
    const password = this.password();

    if (!email || !password) {
      this.error.set('Informe e-mail e senha para entrar.');
      return;
    }

    this.submitting.set(true);
    this.error.set('');

    this.authProvider
      .login({ email, password })
      .pipe(take(1), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (user) => {
          this.authService.setUser(user);
          void this.moduleRegistry.syncCatalog(true).finally(() => {
            this.submitting.set(false);
            void this.router.navigateByUrl('/');
          });
        },
        error: (err: unknown) => {
          this.error.set(
            err instanceof Error
              ? err.message
              : 'Não foi possível realizar o login.',
          );
          this.submitting.set(false);
        },
      });
  }
}
