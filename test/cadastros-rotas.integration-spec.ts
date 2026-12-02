import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/common/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('CRUD e contexto das rotas de cadastro com MySQL real', () => {
  let app: INestApplication;
  let db: PrismaService;
  const owned: number[] = [];
  const cases = [
    [
      'clientes',
      { nome: 'Cliente da auditoria', telefone: '11988887777' },
      { nome: 'Cliente editado', telefone: '11988887778' },
    ],
    [
      'profissionais',
      { nome: 'Profissional da auditoria' },
      { nome: 'Profissional editado', ativo: false },
    ],
    [
      'servicos',
      { nome: 'Serviço da auditoria', preco: '40.10', duracaoMin: 30 },
      { nome: 'Serviço editado', preco: '45.90', duracaoMin: 45, ativo: false },
    ],
  ] as const;
  async function company() {
    const item = await db.empresa.create({
      data: {
        nome: 'Auditoria ' + randomUUID(),
        cnpj:
          randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase() + '00',
      },
    });
    owned.push(item.id);
    return item.id;
  }
  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
    db = app.get(PrismaService);
  });
  afterEach(async () => {
    if (db && owned.length) {
      const where = { empresaId: { in: owned } };
      await db.$transaction(async (tx) => {
        await tx.agendamentoServico.deleteMany({ where });
        await tx.agendamento.deleteMany({ where });
        await tx.servico.deleteMany({ where });
        await tx.profissional.deleteMany({ where });
        await tx.cliente.deleteMany({ where });
        await tx.empresa.deleteMany({ where: { id: { in: owned } } });
      });
    }
    owned.length = 0;
  });
  afterAll(async () => {
    await app?.close();
  });

  it.each(cases)(
    '%s: POST, GET lista/detalhe, PATCH e DELETE sem histórico persistem o contrato',
    async (resource, body, change) => {
      const empresaId = await company();
      const created = await request(app.getHttpServer())
        .post('/' + resource)
        .set('x-empresa-id', String(empresaId))
        .send(body)
        .expect(201);
      expect(created.body).toMatchObject({ ...body, empresaId });
      const path = '/' + resource + '/' + created.body.id;
      const listed = await request(app.getHttpServer())
        .get('/' + resource + '?busca=auditoria&page=1&pageSize=10')
        .set('x-empresa-id', String(empresaId))
        .expect(200);
      expect(listed.body).toMatchObject({ total: 1, page: 1, pageSize: 10 });
      expect(listed.body.items[0].id).toBe(created.body.id);
      const detail = await request(app.getHttpServer())
        .get(path)
        .set('x-empresa-id', String(empresaId))
        .expect(200);
      expect(detail.body).toMatchObject({ ...body, empresaId });
      const updated = await request(app.getHttpServer())
        .patch(path)
        .set('x-empresa-id', String(empresaId))
        .send(change)
        .expect(200);
      expect(updated.body).toMatchObject(change);
      expect(
        (
          await request(app.getHttpServer())
            .get(path)
            .set('x-empresa-id', String(empresaId))
            .expect(200)
        ).body,
      ).toMatchObject(change);
      await request(app.getHttpServer())
        .delete(path)
        .set('x-empresa-id', String(empresaId))
        .expect(200);
      await request(app.getHttpServer())
        .get(path)
        .set('x-empresa-id', String(empresaId))
        .expect(404);
    },
  );
  it.each(cases)(
    '%s: contexto estrangeiro não lê, altera ou exclui o registro',
    async (resource, body, change) => {
      const owner = await company(),
        other = await company();
      const created = await request(app.getHttpServer())
        .post('/' + resource)
        .set('x-empresa-id', String(owner))
        .send(body)
        .expect(201);
      const path = '/' + resource + '/' + created.body.id;
      await request(app.getHttpServer())
        .get(path)
        .set('x-empresa-id', String(other))
        .expect(404);
      await request(app.getHttpServer())
        .patch(path)
        .set('x-empresa-id', String(other))
        .send(change)
        .expect(404);
      await request(app.getHttpServer())
        .delete(path)
        .set('x-empresa-id', String(other))
        .expect(404);
      const list = await request(app.getHttpServer())
        .get('/' + resource)
        .set('x-empresa-id', String(other))
        .expect(200);
      expect(list.body.total).toBe(0);
      expect(
        (
          await request(app.getHttpServer())
            .get(path)
            .set('x-empresa-id', String(owner))
            .expect(200)
        ).body,
      ).toMatchObject(body);
    },
  );
  it.each(cases)(
    '%s: empresa inativa bloqueia as cinco operações sem apagar o cadastro',
    async (resource, body, change) => {
      const empresaId = await company();
      const created = await request(app.getHttpServer())
        .post('/' + resource)
        .set('x-empresa-id', String(empresaId))
        .send(body)
        .expect(201);
      const path = '/' + resource + '/' + created.body.id;
      await request(app.getHttpServer())
        .patch('/empresas/' + empresaId)
        .send({ ativa: false })
        .expect(200);
      await request(app.getHttpServer())
        .get('/' + resource)
        .set('x-empresa-id', String(empresaId))
        .expect(400);
      await request(app.getHttpServer())
        .get(path)
        .set('x-empresa-id', String(empresaId))
        .expect(400);
      await request(app.getHttpServer())
        .post('/' + resource)
        .set('x-empresa-id', String(empresaId))
        .send(body)
        .expect(400);
      await request(app.getHttpServer())
        .patch(path)
        .set('x-empresa-id', String(empresaId))
        .send(change)
        .expect(400);
      await request(app.getHttpServer())
        .delete(path)
        .set('x-empresa-id', String(empresaId))
        .expect(400);
      await request(app.getHttpServer())
        .patch('/empresas/' + empresaId)
        .send({ ativa: true })
        .expect(200);
      expect(
        (
          await request(app.getHttpServer())
            .get(path)
            .set('x-empresa-id', String(empresaId))
            .expect(200)
        ).body,
      ).toMatchObject(body);
    },
  );
});
