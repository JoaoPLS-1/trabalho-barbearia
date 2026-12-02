import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/common/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Rotas de empresas com MySQL real', () => {
  let app: INestApplication;
  let db: PrismaService;
  const owned = new Set<string>();
  const nextCnpj = () => {
    const cnpj =
      randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase() + '00';
    owned.add(cnpj);
    return cnpj;
  };
  async function create(extra: Record<string, unknown> = {}) {
    const response = await request(app.getHttpServer())
      .post('/empresas')
      .send({ nome: 'Auditoria ' + randomUUID(), cnpj: nextCnpj(), ...extra })
      .expect(201);
    return response.body as {
      id: number;
      nome: string;
      cnpj: string;
      ativa: boolean;
    };
  }
  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    configureApp(app, ['http://localhost:5173']);
    await app.init();
    db = app.get(PrismaService);
  });
  afterEach(async () => {
    // Apenas CNPJs aleatórios produzidos por esta execução no banco _test.
    if (db && owned.size) {
      const companies = await db.empresa.findMany({
        where: { cnpj: { in: [...owned] } },
        select: { id: true },
      });
      await db.empresa.deleteMany({
        where: { id: { in: companies.map((c) => c.id) } },
      });
    }
    owned.clear();
  });
  afterAll(async () => {
    await app?.close();
  });

  it('POST cria empresa persistida com os padrões documentados', async () => {
    const item = await create();
    expect(
      await db.empresa.findUnique({ where: { id: item.id } }),
    ).toMatchObject({
      nome: item.nome,
      cnpj: item.cnpj,
      ativa: true,
      fusoHorario: 'America/Sao_Paulo',
      aberturaMin: 540,
      fechamentoMin: 1140,
      diasFuncionamento: [1, 2, 3, 4, 5, 6],
    });
  });
  it('POST normaliza nome e CNPJ formatado sem exigir header de empresa', async () => {
    const cnpj = nextCnpj();
    const formatted =
      `${cnpj.slice(0, 2)}.${cnpj.slice(2, 5)}.${cnpj.slice(5, 8)}/${cnpj.slice(8, 12)}-${cnpj.slice(12)}`.toLowerCase();
    const item = await create({
      nome: '  Unidade formatada  ',
      cnpj: formatted,
    });
    expect(item).toMatchObject({ nome: 'Unidade formatada', cnpj });
  });
  it('POST aceita expediente explícito e fuso válido', async () => {
    const item = await create({
      fusoHorario: 'America/Manaus',
      aberturaMin: 600,
      fechamentoMin: 1080,
      diasFuncionamento: [2, 4, 6],
    });
    expect(
      await db.empresa.findUnique({ where: { id: item.id } }),
    ).toMatchObject({
      fusoHorario: 'America/Manaus',
      aberturaMin: 600,
      fechamentoMin: 1080,
      diasFuncionamento: [2, 4, 6],
    });
  });
  it('POST recusa CNPJ já existente sem inserir outro registro', async () => {
    const item = await create();
    const response = await request(app.getHttpServer())
      .post('/empresas')
      .send({ nome: 'Duplicada', cnpj: item.cnpj })
      .expect(409);
    expect(response.body.message).toContain('CNPJ');
    expect(await db.empresa.count({ where: { cnpj: item.cnpj } })).toBe(1);
  });
  it('POST concorrente com o mesmo CNPJ produz uma criação e um conflito', async () => {
    const cnpj = nextCnpj();
    const responses = await Promise.all(
      [1, 2].map((i) =>
        request(app.getHttpServer())
          .post('/empresas')
          .send({ nome: 'Concorrente ' + i, cnpj }),
      ),
    );
    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await db.empresa.count({ where: { cnpj } })).toBe(1);
    expect(responses.find((r) => r.status === 409)?.body.message).not.toMatch(
      /Prisma|mysql|SELECT|INSERT/,
    );
  });
  it.each([
    ['nome vazio', { nome: '   ' }],
    ['nome nulo', { nome: null }],
    ['CNPJ inválido', { cnpj: '123' }],
    ['CNPJ nulo', { cnpj: null }],
    ['telefone numérico', { telefone: 123 }],
    ['campo extra', { empresaId: 1 }],
    ['fuso inexistente', { fusoHorario: 'Fuso/Inexistente' }],
    ['abertura fora da grade', { aberturaMin: 541 }],
    ['abertura nula', { aberturaMin: null }],
    ['fechamento antes da abertura', { fechamentoMin: 525 }],
    ['dias vazios', { diasFuncionamento: [] }],
    ['dias repetidos', { diasFuncionamento: [1, 1] }],
    ['dia fora do intervalo', { diasFuncionamento: [8] }],
  ])('POST recusa %s sem persistir', async (_name, invalid) => {
    const cnpj = nextCnpj();
    await request(app.getHttpServer())
      .post('/empresas')
      .send({ nome: 'Inválida', cnpj, ...invalid })
      .expect(400);
    expect(await db.empresa.count({ where: { cnpj } })).toBe(0);
  });
  it('GET lista e filtra empresas ativas e inativas corretamente', async () => {
    const active = await create(),
      inactive = await create();
    await request(app.getHttpServer())
      .patch('/empresas/' + inactive.id)
      .send({ ativa: false })
      .expect(200);
    const all = await request(app.getHttpServer()).get('/empresas').expect(200);
    expect(all.body.map((c: { id: number }) => c.id)).toEqual(
      expect.arrayContaining([active.id, inactive.id]),
    );
    for (const [filter, included, excluded] of [
      ['true', active.id, inactive.id],
      ['false', inactive.id, active.id],
    ] as const) {
      const response = await request(app.getHttpServer())
        .get('/empresas?ativa=' + filter)
        .expect(200);
      const ids = response.body.map((c: { id: number }) => c.id);
      expect(ids).toContain(included);
      expect(ids).not.toContain(excluded);
    }
  });
  it('GET :id devolve a empresa e suas configurações persistidas', async () => {
    const item = await create({ telefone: '11988887777' });
    const response = await request(app.getHttpServer())
      .get('/empresas/' + item.id)
      .expect(200);
    expect(response.body).toMatchObject({ ...item, telefone: '11988887777' });
  });
  it('GET e PATCH de empresa inexistente respondem 404', async () => {
    const item = await create();
    await db.empresa.delete({ where: { id: item.id } });
    await request(app.getHttpServer())
      .get('/empresas/' + item.id)
      .expect(404);
    await request(app.getHttpServer())
      .patch('/empresas/' + item.id)
      .send({ nome: 'Não existe' })
      .expect(404);
  });
  it.each(['0', '-1', 'abc', '1.5', '9007199254740992'])(
    'GET e PATCH recusam identificador fora do contrato: %s',
    async (id) => {
      await request(app.getHttpServer())
        .get('/empresas/' + id)
        .expect(400);
      await request(app.getHttpServer())
        .patch('/empresas/' + id)
        .send({ nome: 'Não gravar' })
        .expect(400);
    },
  );
  it('GET e PATCH de id positivo sem registro respondem 404 sem erro interno', async () => {
    await request(app.getHttpServer()).get('/empresas/2147483648').expect(404);
    await request(app.getHttpServer())
      .patch('/empresas/2147483648')
      .send({ nome: 'Não existe' })
      .expect(404);
  });

  it('PATCH atualiza dados e expediente preservando os campos omitidos', async () => {
    const item = await create(),
      cnpj = nextCnpj();
    const change = {
      nome: '  Nova unidade  ',
      cnpj,
      telefone: '11955556666',
      fusoHorario: 'America/Manaus',
      aberturaMin: 600,
      fechamentoMin: 1110,
      diasFuncionamento: [1, 3, 5],
    };
    await request(app.getHttpServer())
      .patch('/empresas/' + item.id)
      .send(change)
      .expect(200);
    expect(
      await db.empresa.findUnique({ where: { id: item.id } }),
    ).toMatchObject({ ...change, nome: 'Nova unidade', ativa: true });
  });
  it('PATCH de CNPJ duplicado retorna conflito e preserva o cadastro anterior', async () => {
    const first = await create(),
      second = await create();
    await request(app.getHttpServer())
      .patch('/empresas/' + second.id)
      .send({ cnpj: first.cnpj })
      .expect(409);
    expect(
      await db.empresa.findUnique({ where: { id: second.id } }),
    ).toMatchObject({ cnpj: second.cnpj, nome: second.nome });
  });
  it('PATCH pode desativar e reativar uma empresa', async () => {
    const item = await create();
    for (const ativa of [false, true]) {
      const response = await request(app.getHttpServer())
        .patch('/empresas/' + item.id)
        .send({ ativa })
        .expect(200);
      expect(response.body.ativa).toBe(ativa);
      expect(
        (await db.empresa.findUniqueOrThrow({ where: { id: item.id } })).ativa,
      ).toBe(ativa);
    }
  });
  it.each([
    ['nome nulo', { nome: null }],
    ['CNPJ nulo', { cnpj: null }],
    ['CNPJ inválido', { cnpj: '123' }],
    ['ativa nula', { ativa: null }],
    ['ativa textual', { ativa: 'false' }],
    ['campo extra', { empresaId: 7 }],
    ['fuso inexistente', { fusoHorario: 'Fuso/Inexistente' }],
    ['fuso nulo', { fusoHorario: null }],
    ['abertura nula', { aberturaMin: null }],
    ['abertura fora da grade', { aberturaMin: 541 }],
    ['fechamento fora do expediente', { fechamentoMin: 525 }],
    ['dias nulos', { diasFuncionamento: null }],
    ['dias vazios', { diasFuncionamento: [] }],
    ['dias repetidos', { diasFuncionamento: [2, 2] }],
    ['dia inexistente', { diasFuncionamento: [0] }],
  ])('PATCH recusa %s sem alterar o registro', async (_name, invalid) => {
    const item = await create();
    const before = await db.empresa.findUniqueOrThrow({
      where: { id: item.id },
    });
    await request(app.getHttpServer())
      .patch('/empresas/' + item.id)
      .send(invalid)
      .expect(400);
    expect(
      await db.empresa.findUniqueOrThrow({ where: { id: item.id } }),
    ).toEqual(before);
  });
  it.each(['ativa=talvez', 'ativa=1', 'empresaId=1'])(
    'GET recusa filtro fora do contrato: %s',
    async (query) => {
      await request(app.getHttpServer())
        .get('/empresas?' + query)
        .expect(400);
    },
  );
});
