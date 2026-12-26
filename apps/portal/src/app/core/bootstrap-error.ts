export function renderBootstrapError(
  err: unknown,
  rootElement: Element | null = document.querySelector('app-root'),
): void {
  console.error('Falha ao iniciar o portal', err);

  if (!rootElement) {
    return;
  }

  rootElement.replaceChildren();

  const container = document.createElement('main');
  container.className = 'container py-5';

  const card = document.createElement('div');
  card.className = 'card border-danger shadow-sm mx-auto';
  card.style.maxWidth = '36rem';

  const cardBody = document.createElement('div');
  cardBody.className = 'card-body p-4';
  cardBody.setAttribute('role', 'alert');

  const heading = document.createElement('h1');
  heading.className = 'h4 text-danger mb-2';
  heading.textContent = 'Não foi possível iniciar o portal';

  const description = document.createElement('p');
  description.className = 'text-body-secondary mb-0';
  description.textContent =
    'Ocorreu uma falha ao carregar a configuração inicial ou os módulos do sistema.';

  cardBody.append(heading, description);

  if (err instanceof Error && err.message) {
    const detail = document.createElement('small');
    detail.className = 'text-body-secondary d-block mt-2';
    detail.textContent = err.message;
    cardBody.append(detail);
  }

  const retryButton = document.createElement('button');
  retryButton.type = 'button';
  retryButton.className = 'btn btn-primary mt-3';
  retryButton.textContent = 'Tentar novamente';
  retryButton.addEventListener('click', () => {
    window.location.reload();
  });

  cardBody.append(retryButton);
  card.append(cardBody);
  container.append(card);
  rootElement.append(container);
}
