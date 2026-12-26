import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService, DEMO_AUTH_ACCOUNTS } from '@nxseed2/auth';
import { LoginComponent } from './login.component';
import { PORTAL_RUNTIME_CONFIG } from './runtime-config';

@Component({
  standalone: true,
  template: '<p>Home</p>',
})
class DummyHomeComponent {}

describe('LoginComponent', () => {
  let authService: AuthService;
  let router: Router;

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([{ path: '', component: DummyHomeComponent }]),
        {
          provide: PORTAL_RUNTIME_CONFIG,
          useValue: {
            environment: {
              name: 'test',
              label: 'Ambiente de teste',
              production: false,
            },
            federationManifestUrl: '/assets/federation.manifest.json',
            apiUrl: 'http://localhost/api',
            apiVersion: 'v1',
            rootUrl: 'http://localhost:4200',
            systemId: 'portal-test',
            apiCore: 'http://localhost/core',
            apiNotificationUrl: 'http://localhost/notifications',
            systemExternalCode: 'PORTAL_TEST',
            auth: {
              clientId: '',
              authority: '',
              redirectUri: 'http://localhost:4200',
            },
          },
        },
      ],
    }).compileComponents();

    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  it('renders accessible sign-in form with autofill attributes and password toggle', async () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const emailInput = element.querySelector('#email') as HTMLInputElement;
    const passwordInput = element.querySelector(
      '#password',
    ) as HTMLInputElement;
    const toggleBtn = element.querySelector(
      'button[aria-label="Mostrar senha"]',
    ) as HTMLButtonElement;

    expect(emailInput.getAttribute('autocomplete')).toBe('username');
    expect(passwordInput.getAttribute('autocomplete')).toBe('current-password');
    expect(passwordInput.type).toBe('password');

    toggleBtn.click();
    fixture.detectChanges();
    expect(passwordInput.type).toBe('text');
  });

  it('fills demo account, authenticates, and navigates to "/"', async () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const demoButtons = element.querySelectorAll(
      'section[aria-label="Perfis de demonstração"] button',
    );
    (demoButtons[0] as HTMLButtonElement).click();
    fixture.detectChanges();

    (element.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit'),
    );
    fixture.detectChanges();
    await fixture.whenStable();

    expect(authService.isAuthenticated()).toBe(true);
    expect(authService.currentUser()?.email).toBe(DEMO_AUTH_ACCOUNTS[0].email);
    expect(router.url).toBe('/');
  });

  it('shows error alert on invalid credentials', async () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const emailInput = element.querySelector('#email') as HTMLInputElement;
    const passwordInput = element.querySelector(
      '#password',
    ) as HTMLInputElement;

    emailInput.value = 'admin@portal.local';
    emailInput.dispatchEvent(new Event('input'));
    passwordInput.value = 'wrong';
    passwordInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    (element.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit'),
    );
    fixture.detectChanges();
    await fixture.whenStable();

    expect(authService.isAuthenticated()).toBe(false);
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'E-mail ou senha inválidos.',
    );
  });

  it('hides demonstration profiles when authMode is http or environment is production', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([{ path: '', component: DummyHomeComponent }]),
        {
          provide: PORTAL_RUNTIME_CONFIG,
          useValue: {
            environment: {
              name: 'prod',
              label: 'Produção',
              production: true,
            },
            federationManifestUrl: '/assets/federation.manifest.json',
            apiUrl: 'https://api.corp.local',
            apiVersion: 'v1',
            rootUrl: 'https://portal.corp.local',
            systemId: 'portal',
            apiCore: 'https://api.corp.local/core',
            apiNotificationUrl: 'https://api.corp.local/notifications',
            systemExternalCode: 'PORTAL',
            authMode: 'http',
            auth: {
              clientId: 'cid',
              authority: 'https://auth.corp.local',
              redirectUri: 'https://portal.corp.local',
            },
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(
      element.querySelector('section[aria-label="Perfis de demonstração"]'),
    ).toBeNull();
  });
});
