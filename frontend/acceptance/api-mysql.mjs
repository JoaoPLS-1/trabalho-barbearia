import 'reflect-metadata';
import { testDatabaseUrl } from '../../scripts/test-database.mjs';
if (process.env.NODE_ENV !== 'test')
  throw new Error('Servidor exclusivo para aceite com banco de testes.');
process.env.DATABASE_URL = testDatabaseUrl();
const { NestFactory } = await import('@nestjs/core');
const { AppModule } = await import('../../dist/app.module.js');
const { configureApp } = await import('../../dist/common/configure-app.js');
const app = await NestFactory.create(AppModule, { logger: false });
configureApp(app, ['http://127.0.0.1:5174']);
await app.listen(43118, '127.0.0.1');
for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () => {
    void app.close().then(() => process.exit(0));
  });
