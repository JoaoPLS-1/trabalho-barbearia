import { defineConfig } from '@playwright/test';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import base from './playwright.config';
const require = createRequire(import.meta.url);
const vite = resolve(
  dirname(require.resolve('vite/package.json')),
  'bin/vite.js',
);
export default defineConfig({
  ...base,
  testDir: './acceptance',
  timeout: 90000,
  outputDir: './test-results/mysql',
  reporter: process.env.CI
    ? [
        ['list'],
        ['html', { outputFolder: 'playwright-report/mysql', open: 'never' }],
      ]
    : 'list',
  use: { ...base.use, baseURL: 'http://127.0.0.1:5174' },
  webServer: [
    {
      command: `"${process.execPath}" "${vite}" --host 127.0.0.1 --port 5174 --strictPort`,
      url: 'http://127.0.0.1:5174',
      reuseExistingServer: false,
      env: { VITE_API_URL: 'http://127.0.0.1:43118' },
    },
    {
      command: `"${process.execPath}" acceptance/api-mysql.mjs`,
      url: 'http://127.0.0.1:43118',
      reuseExistingServer: false,
      env: { NODE_ENV: 'test' },
    },
  ],
});
