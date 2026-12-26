import { vi } from 'vitest';
import { renderBootstrapError } from './bootstrap-error';

describe('renderBootstrapError', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('renders heading, description, escaped error message, and retry button', () => {
    const consoleSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    const root = document.createElement('app-root');
    document.body.append(root);

    renderBootstrapError(new Error('<script>alert(1)</script>'), root);

    expect(consoleSpy).toHaveBeenCalled();
    expect(root.querySelector('h1')?.textContent).toBe(
      'Não foi possível iniciar o portal',
    );
    expect(root.querySelector('p')?.textContent).toBe(
      'Ocorreu uma falha ao carregar a configuração inicial ou os módulos do sistema.',
    );
    expect(root.querySelector('small')?.textContent).toBe(
      '<script>alert(1)</script>',
    );
    expect(root.querySelector('script')).toBeNull();
    expect(root.querySelector('button')?.textContent).toBe('Tentar novamente');
  });
});
