import { expect, test } from '@playwright/test';
import { loginUi } from './helpers';

test('admin entra e cai no dashboard', async ({ page }) => {
  await loginUi(page, 'admin');
  await expect(page).toHaveURL(/dashboard/);
});

test('senha errada mostra erro e não entra', async ({ page }) => {
  await loginUi(page, 'admin', 'senha-errada', false);
  await expect(page.getByText(/Credenciais inválidas/)).toBeVisible();
  await expect(page).toHaveURL(/login/);
});

test('usuário comum não acessa faturamento nem painel admin', async ({ page }) => {
  await loginUi(page, 'dev');
  await expect(page).toHaveURL(/dashboard/);
  await page.goto('/invoices');
  await expect(page).toHaveURL(/dashboard/);
  await page.goto('/admin');
  await expect(page).toHaveURL(/dashboard/);
});

test('sessão continua depois que o access token vence (refresh token)', async ({ page }) => {
  await loginUi(page, 'gestor');
  await expect(page).toHaveURL(/dashboard/);
  // simula o access token vencido: troca por um inválido e navega
  await page.evaluate(() => localStorage.setItem('token', 'eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJnZXN0b3IiLCJpZCI6Miwicm9sZSI6Ik1BTkFHRVIifQ.invalida'));
  await page.goto('/clients');
  await expect(page.getByRole('heading', { name: 'Clientes' })).toBeVisible();
  await expect(page.getByRole('cell').first()).toBeVisible();
  const token = await page.evaluate(() => localStorage.getItem('token'));
  expect(token).not.toContain('invalida');
});
