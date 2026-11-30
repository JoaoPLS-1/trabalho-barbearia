import assert from 'node:assert/strict';
import { Temporal } from '@js-temporal/polyfill';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../../dist/generated/prisma/client.js';
import { seedDemo } from '../../dist/demo/seed.js';
import { DEMO_COMPANIES, seedPlan } from '../../dist/demo/seed-data.js';
import { testDatabaseUrl } from '../../scripts/test-database.mjs';
let db;
let claimed = false;
const ids = DEMO_COMPANIES.map((c) => c.id);
export async function prepareAcceptance() {
  if (process.env.NODE_ENV !== 'test')
    throw new Error('Aceite exige ambiente de testes.');
  db = new PrismaClient({ adapter: new PrismaMariaDb(testDatabaseUrl()) });
  await db.$connect();
  try {
    assert.equal(
      await db.empresa.count({ where: { id: { in: ids } } }),
      0,
      'O namespace de demonstração já está ocupado no banco de testes.',
    );
    for (const table of [db.cliente, db.profissional, db.servico])
      assert.equal(
        await table.count({ where: { id: { gte: 10001, lte: 10104 } } }),
        0,
        'Os IDs de demonstração já estão ocupados.',
      );
    claimed = true;
    await seedDemo(db);
    const group = seedPlan(new Date())[0];
    const late = await db.agendamento.findFirstOrThrow({
      where: { empresaId: 10001, status: 'AGENDADO', fim: { lt: new Date() } },
    });
    return {
      day: Temporal.PlainDate.from(group.day).add({ days: 2 }).toString(),
      lateId: late.id,
    };
  } catch (error) {
    await cleanupAcceptance();
    throw error;
  }
}
export async function cleanupAcceptance() {
  try {
    if (db && claimed) {
      const companies = await db.empresa.findMany({
        where: { id: { in: ids } },
      });
      assert.ok(
        companies.every((c) =>
          DEMO_COMPANIES.some(
            (original) => original.id === c.id && original.cnpj === c.cnpj,
          ),
        ),
        'A identificação das empresas mudou; limpeza recusada.',
      );
      const where = { empresaId: { in: ids } };
      await db.agendamentoServico.deleteMany({ where });
      await db.agendamento.deleteMany({ where });
      await db.servico.deleteMany({ where });
      await db.profissional.deleteMany({ where });
      await db.cliente.deleteMany({ where });
      await db.empresa.deleteMany({ where: { id: { in: ids } } });
    }
  } finally {
    claimed = false;
    await db?.$disconnect();
    db = undefined;
  }
}
