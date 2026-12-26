import { expect, test } from '@playwright/test';

test.describe('Portal Corporativo E2E', () => {
  test('authenticates Ana Silva, expands Fiscal submenu, loads Obrigações fiscais and Visão geral with hidden URL, preserves session on reload, and logs out', async ({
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

    const sidenav = page.getByRole('navigation', { name: 'Módulos do portal' });
    await sidenav.getByRole('button', { name: /Fiscal/i }).click();
    await sidenav.getByRole('link', { name: 'Obrigações fiscais' }).click();

    await expect(
      page.getByRole('heading', { name: 'Obrigações fiscais' }),
    ).toBeVisible();
    await expect(page.getByText('ICMS 06/2026')).toBeVisible();
    await expect(page).toHaveTitle('Obrigações fiscais — Portal Corporativo');
    expect(page.url()).toBe('http://localhost:4200/');

    await sidenav.getByRole('link', { name: 'Visão geral' }).click();
    await expect(
      page.getByRole('heading', { name: 'Módulo Fiscal' }),
    ).toBeVisible();
    await expect(page.getByText('Obrigações abertas')).toBeVisible();
    await expect(page).toHaveTitle('Módulo Fiscal — Portal Corporativo');
    expect(page.url()).toBe('http://localhost:4200/');

    await page.reload();
    await expect(
      page.getByRole('heading', { name: 'Módulo Fiscal' }),
    ).toBeVisible();
    await expect(page.getByText('Ana Silva')).toBeVisible();
    expect(page.url()).toBe('http://localhost:4200/');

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

    const sidenav = page.getByRole('navigation', { name: 'Módulos do portal' });
    await expect(sidenav.getByRole('button', { name: /Fiscal/i })).toHaveCount(
      0,
    );
    await expect(sidenav.getByRole('link', { name: /Fiscal/i })).toHaveCount(0);
  });
});
