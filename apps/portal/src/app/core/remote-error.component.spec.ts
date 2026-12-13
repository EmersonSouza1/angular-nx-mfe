import 'zone.js';
import 'zone.js/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { RemoteErrorComponent } from './remote-error.component';

describe('RemoteErrorComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RemoteErrorComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: { remoteName: 'Fiscal' },
            },
          },
        },
      ],
    }).compileComponents();
  });

  it('renders the unavailable message with the remote name and link to home', () => {
    const fixture = TestBed.createComponent(RemoteErrorComponent);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain(
      'Módulo temporariamente indisponível',
    );
    expect(compiled.textContent).toContain('módulo Fiscal');
    expect(compiled.querySelector('a[href="/"]')?.textContent).toContain(
      'Voltar ao início',
    );
  });
});
