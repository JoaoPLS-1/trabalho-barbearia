import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';
import { testDatabaseUrl } from './test-database.mjs';
config({ path: '.env', quiet: true });
config({ path: '.env.test.local', quiet: true });
let url;
try {
  url = testDatabaseUrl();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
const root = fileURLToPath(new URL('../', import.meta.url));
const env = { ...process.env, NODE_ENV: 'test', DATABASE_TEST_URL: url };
for (const [path, args, cwd, migrate] of [
  [
    '../node_modules/prisma/build/index.js',
    ['generate', '--config', 'prisma7.config.ts'],
    root,
    false,
  ],
  [
    '../node_modules/prisma/build/index.js',
    ['migrate', 'deploy', '--config', 'prisma7.config.ts'],
    root,
    true,
  ],
  ['../node_modules/@nestjs/cli/bin/nest.js', ['build'], root, false],
  [
    '../node_modules/@playwright/test/cli.js',
    ['test', '--config', 'playwright.mysql.config.ts'],
    fileURLToPath(new URL('../frontend/', import.meta.url)),
    false,
  ],
]) {
  const result = spawnSync(
    process.execPath,
    [fileURLToPath(new URL(path, import.meta.url)), ...args],
    {
      cwd,
      env: migrate ? { ...env, DATABASE_URL: url } : env,
      stdio: 'inherit',
      shell: false,
    },
  );
  if (result.error) {
    console.error(
      'Não foi possível iniciar a verificação. Confira a instalação.',
    );
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}
