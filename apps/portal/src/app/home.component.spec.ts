import 'zone.js';
import 'zone.js/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders header title, eyebrow, and link to /fiscal', async () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Visão geral');
    expect(element.querySelector('h1')?.textContent).toContain(
      'Central de módulos corporativos',
    );
    const link = element.querySelector('a[href="/fiscal"]');
    expect(link?.textContent).toContain('Abrir módulo Fiscal');
  });
});
