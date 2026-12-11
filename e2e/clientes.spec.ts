import { expect, test } from '@playwright/test';
import { loginUi, randomCnpj } from './helpers';

test('gestor cadastra cliente e CNPJ inválido é recusado', async ({ page }) => {
  const nome = `Mercado ${Date.now()}`;
  await loginUi(page, 'gestor');
  await page.goto('/clients');

  await page.getByTestId('novo-cliente').click();
  // o p-dialog joga o foco no primeiro campo quando termina de abrir; se preencher antes,
  // o texto vai parar no campo errado (aconteceu, por isso essa espera)
  await expect(page.locator('#c-name')).toBeFocused();
  await page.locator('#c-name').fill(nome);
  await page.locator('#c-cnpj').fill('11.111.111/1111-11');
  await page.locator('#c-email').fill('mercado@cliente.local');
  await page.locator('#c-phone').fill('4133334444');
  await page.getByTestId('salvar-cliente').click();
  await expect(page.getByText('CNPJ inválido.')).toBeVisible();

  await page.locator('#c-cnpj').fill(randomCnpj());
  await page.getByTestId('salvar-cliente').click();
  await expect(page.getByText('Cliente salvo')).toBeVisible();
  await page.getByTestId('busca-cliente').fill(nome);
  await expect(page.getByRole('cell', { name: nome })).toBeVisible();
});
