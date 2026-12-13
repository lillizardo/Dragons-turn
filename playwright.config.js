import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './smoke',
  testMatch: '**/*.smoke.pw.js',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: 'line',
  outputDir: 'test-results/playwright',
  use: {
    baseURL: process.env.SMOKE_TEST_BASE_URL || 'https://lillizardo.github.io/Dragons-turn/',
    browserName: 'chromium',
    headless: true,
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
});
