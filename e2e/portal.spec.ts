import { expect, test } from '@playwright/test';

test.describe('Portal Corporativo E2E', () => {
  test('authenticates Ana Silva, loads mfe-fiscal with hidden URL, preserves session on reload, and logs out', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
    await page.getByRole('button', { name: /Ana Silva/i }).click();
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(
      page.getByRole('heading', { name: 'Central de módulos corporativos' }),
    ).toBeVisible();
    await expect(page.getByText('Ana Silva')).toBeVisible();

    await page
      .getByRole('navigation', { name: 'Módulos do portal' })
      .getByRole('link', { name: /Fiscal/i })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Módulo Fiscal' }),
    ).toBeVisible();
    await expect(page.getByText('Obrigações abertas')).toBeVisible();
    expect(page.url()).toBe('http://localhost:4200/');

    await page.reload();
    await expect(
      page.getByRole('heading', { name: 'Central de módulos corporativos' }),
    ).toBeVisible();
    await expect(page.getByText('Ana Silva')).toBeVisible();

    await page.getByRole('button', { name: 'Sair' }).click();
    await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
  });

  test('hides Fiscal module for user without fiscal:read permission', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByRole('button', { name: /Carlos Lima/i }).click();
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(
      page.getByRole('heading', { name: 'Central de módulos corporativos' }),
    ).toBeVisible();
    await expect(page.getByText('Carlos Lima')).toBeVisible();
    await expect(
      page
        .getByRole('navigation', { name: 'Módulos do portal' })
        .getByRole('link', { name: /Fiscal/i }),
    ).toHaveCount(0);
  });
});
