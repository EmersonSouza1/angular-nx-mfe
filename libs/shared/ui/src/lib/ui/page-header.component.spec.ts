import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PageHeaderComponent } from './page-header.component';

@Component({
  standalone: true,
  imports: [PageHeaderComponent],
  template: `
    <lib-page-header
      [eyebrow]="eyebrow"
      [title]="title"
      [description]="description"
    >
      <button type="button" class="test-action">Ação</button>
    </lib-page-header>
  `,
})
class HostComponent {
  eyebrow = 'Seção';
  title = 'Título principal';
  description = 'Descrição detalhada';
}

describe('PageHeaderComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PageHeaderComponent, HostComponent],
    }).compileComponents();
  });

  it('renders title, optional eyebrow/description, and projected actions', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toContain(
      'Título principal',
    );
    expect(element.textContent).toContain('Seção');
    expect(element.textContent).toContain('Descrição detalhada');
    expect(element.querySelector('.test-action')?.textContent).toContain(
      'Ação',
    );
  });

  it('omits eyebrow and description when not provided', async () => {
    const fixture = TestBed.createComponent(PageHeaderComponent);
    fixture.componentRef.setInput('title', 'Somente título');
    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toContain(
      'Somente título',
    );
    expect(element.querySelectorAll('p')).toHaveLength(0);
  });
});
