import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '@nxseed2/auth';
import { PORTAL_EVENT_BUS } from '@nxseed2/contracts';
import { App } from './app';
import { PortalEventBusService } from './core/portal-event-bus.service';
import { PORTAL_RUNTIME_CONFIG } from './core/runtime-config';

@Component({
  standalone: true,
  template: '<p>Login</p>',
})
class DummyLoginComponent {}

describe('App', () => {
  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([{ path: 'login', component: DummyLoginComponent }]),
        {
          provide: PORTAL_EVENT_BUS,
          useExisting: PortalEventBusService,
        },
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
            modules: [
              {
                id: 'fiscal',
                label: 'Fiscal',
                route: '/fiscal',
                requiredPermission: 'fiscal:read',
              },
            ],
          },
        },
      ],
    }).compileComponents();
  });

  it('hides the shell when unauthenticated', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.sidenav-brand')).toBeNull();
  });

  it('renders shell, filters modules by permissions, and logs out to /login', async () => {
    const authService = TestBed.inject(AuthService);
    const router = TestBed.inject(Router);
    authService.setUser({ id: '1', name: 'Carlos', permissions: [] });

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.sidenav-brand')?.textContent).toContain(
      'Portal Corporativo',
    );
    expect(compiled.querySelector('.current-user')?.textContent).toContain(
      'Carlos',
    );
    expect(compiled.querySelector('.environment')?.textContent).toContain(
      'Ambiente de teste',
    );
    expect(compiled.textContent).toContain('Início');
    expect(compiled.textContent).not.toContain('Fiscal');

    authService.setUser({
      id: '1',
      name: 'Ana',
      permissions: ['fiscal:read'],
    });
    fixture.detectChanges();
    await fixture.whenStable();

    expect(compiled.textContent).toContain('Fiscal');

    const logoutButton = Array.from(compiled.querySelectorAll('button')).find(
      (btn) => btn.textContent?.trim() === 'Sair',
    ) as HTMLButtonElement;
    logoutButton.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(authService.isAuthenticated()).toBe(false);
    expect(router.url).toBe('/login');
  });

  it('updates document title when navigation:title events are emitted on PORTAL_EVENT_BUS', async () => {
    const eventBus = TestBed.inject(PORTAL_EVENT_BUS);
    const titleService = TestBed.inject(Title);

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(titleService.getTitle()).toBe('Portal Corporativo');

    eventBus.emit({ type: 'navigation:title', title: 'Obrigações fiscais' });
    expect(titleService.getTitle()).toBe(
      'Obrigações fiscais — Portal Corporativo',
    );
  });
});
