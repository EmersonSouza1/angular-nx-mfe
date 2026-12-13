import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { PortalModule } from '@nxseed2/contracts';
import { SidenavComponent } from './sidenav.component';

@Component({
  standalone: true,
  template: '<p>Dummy</p>',
})
class DummyComponent {}

const MODULES: PortalModule[] = [
  { id: 'home', label: 'Início', route: '/' },
  { id: 'fiscal', label: 'Fiscal', route: '/fiscal' },
];

describe('SidenavComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SidenavComponent],
      providers: [
        provideRouter([
          { path: '', component: DummyComponent },
          { path: 'fiscal', component: DummyComponent },
          { path: 'fiscal/obrigacoes', component: DummyComponent },
        ]),
      ],
    }).compileComponents();
  });

  it('renders module links and marks active route with aria-current="page"', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/fiscal');

    const fixture = TestBed.createComponent(SidenavComponent);
    fixture.componentRef.setInput('modules', MODULES);
    fixture.detectChanges();
    await fixture.whenStable();

    const links = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('a.sidenav-link'),
    );
    expect(links).toHaveLength(2);
    expect(links[0].getAttribute('aria-current')).toBeNull();
    expect(links[1].getAttribute('aria-current')).toBe('page');
  });

  it('toggles desktop collapsed state', async () => {
    const fixture = TestBed.createComponent(SidenavComponent);
    fixture.componentRef.setInput('modules', MODULES);
    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const toggleBtn = element.querySelector(
      'button[aria-label="Retrair menu"]',
    ) as HTMLButtonElement;
    toggleBtn.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.collapsed()).toBe(true);
    expect(
      element.querySelector('aside')?.classList.contains('sidenav-collapsed'),
    ).toBe(true);
  });

  it('closes mobile drawer on close button, backdrop click, nav link click, and Escape key', async () => {
    const fixture = TestBed.createComponent(SidenavComponent);
    fixture.componentRef.setInput('modules', MODULES);

    const openDrawer = async () => {
      fixture.componentInstance.mobileOpen.set(true);
      fixture.detectChanges();
      await fixture.whenStable();
    };

    const element = fixture.nativeElement as HTMLElement;

    await openDrawer();
    expect(element.querySelector('aside')?.getAttribute('role')).toBe('dialog');
    (
      element.querySelector(
        'button[aria-label="Fechar menu"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    expect(fixture.componentInstance.mobileOpen()).toBe(false);

    await openDrawer();
    (element.querySelector('.sidenav-backdrop') as HTMLElement).click();
    fixture.detectChanges();
    expect(fixture.componentInstance.mobileOpen()).toBe(false);

    await openDrawer();
    (element.querySelector('a.sidenav-link') as HTMLAnchorElement).click();
    fixture.detectChanges();
    expect(fixture.componentInstance.mobileOpen()).toBe(false);

    await openDrawer();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(fixture.componentInstance.mobileOpen()).toBe(false);
  });

  it('expands submenu groups and marks active child route with aria-current="page"', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/fiscal/obrigacoes');

    const fixture = TestBed.createComponent(SidenavComponent);
    fixture.componentRef.setInput('modules', [
      { id: 'home', label: 'Início', route: '/' },
      {
        id: 'fiscal',
        label: 'Fiscal',
        route: '/fiscal',
        children: [
          { id: 'fiscal-dashboard', label: 'Visão geral', route: '/fiscal' },
          {
            id: 'fiscal-obligations',
            label: 'Obrigações fiscais',
            route: '/fiscal/obrigacoes',
          },
        ],
      },
    ]);
    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const groupToggle = element.querySelector(
      'button.sidenav-group-toggle',
    ) as HTMLButtonElement;
    expect(groupToggle.getAttribute('aria-expanded')).toBe('false');
    expect(element.querySelectorAll('.sidenav-sublink')).toHaveLength(0);

    groupToggle.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(groupToggle.getAttribute('aria-expanded')).toBe('true');
    const sublinks = Array.from(element.querySelectorAll('.sidenav-sublink'));
    expect(sublinks).toHaveLength(2);
    expect(sublinks[0].getAttribute('aria-current')).toBeNull();
    expect(sublinks[1].getAttribute('aria-current')).toBe('page');
  });
});
