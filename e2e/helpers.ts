import { APIRequestContext, Page, expect, request } from '@playwright/test';

export const API = process.env['E2E_API_URL'] ?? 'http://localhost:8080';
export const PASSWORD = process.env['E2E_PASSWORD'] ?? 'demo12345';

export async function loginUi(page: Page, login: string, password = PASSWORD, esperarEntrar = true) {
  await page.goto('/login');
  await page.locator('#username').fill(login);
  await page.locator('#password input').fill(password);
  await page.getByRole('button', { name: 'Login' }).click();
  // espera sair da tela de login, senão o próximo goto corre antes do token ser salvo
  if (esperarEntrar) await page.waitForURL(url => !url.pathname.startsWith('/login'));
}

export async function apiAs(login: string): Promise<APIRequestContext> {
  const anon = await request.newContext({ baseURL: API });
  const res = await anon.post('/auth/login', { data: { login, password: PASSWORD } });
  expect(res.ok()).toBeTruthy();
  const { token } = await res.json();
  return request.newContext({ baseURL: API, extraHTTPHeaders: { Authorization: `Bearer ${token}` } });
}

/** CNPJ válido aleatório, pra cada execução criar um cliente novo. */
export function randomCnpj(): string {
  const base = Array.from({ length: 8 }, () => Math.floor(Math.random() * 10)).concat([0, 0, 0, 1]);
  const dv = (nums: number[], weights: number[]) => {
    const r = nums.reduce((s, n, i) => s + n * weights[i], 0) % 11;
    return r < 2 ? 0 : 11 - r;
  };
  const d1 = dv(base, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = dv([...base, d1], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return [...base, d1, d2].join('');
}

export function lastMonth(): { month: string; day: (d: number) => string } {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const month = `${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, '0')}`;
  return { month, day: d => `${month}-${String(d).padStart(2, '0')}` };
}
