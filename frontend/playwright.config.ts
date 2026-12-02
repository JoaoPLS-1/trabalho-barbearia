import { defineConfig, devices } from '@playwright/test';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const vite = resolve(
  dirname(require.resolve('vite/package.json')),
  'bin/vite.js',
);
const webPort = Number(process.env.PLAYWRIGHT_PORT ?? 5173);
if (!Number.isInteger(webPort) || webPort < 1 || webPort > 65535) {
  throw new Error('PLAYWRIGHT_PORT deve ser uma porta entre 1 e 65535.');
}
const webOrigin = 'http://127.0.0.1:' + webPort;
export default defineConfig({
  testDir: './e2e',
  timeout: 30000,
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  outputDir: './test-results',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: webOrigin,
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: `"${process.execPath}" "${vite}" --host 127.0.0.1 --port ${webPort} --strictPort`,
      url: webOrigin,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `"${process.execPath}" e2e/api-fixture.mjs`,
      url: 'http://127.0.0.1:43117',
      reuseExistingServer: false,
      env: { NODE_ENV: 'test', PLAYWRIGHT_TEST_ORIGIN: webOrigin },
    },
  ],
});
