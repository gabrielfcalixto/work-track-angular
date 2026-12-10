import { defineConfig, devices } from '@playwright/test';

/**
 * E2E contra a stack inteira rodando (front + API + MySQL + Kafka + Redis).
 * Local: suba a API com o docker compose do work-track-api e rode `npm start` aqui.
 * No CI o workflow sobe tudo antes.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env['E2E_BASE_URL'] ?? 'http://localhost:4200',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'pt-BR'
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
});
