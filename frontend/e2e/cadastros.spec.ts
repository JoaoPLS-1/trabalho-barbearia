import { test, expect, type Page } from '@playwright/test';
import { resolve } from 'node:path';

async function start(page: Page, path: string) {
  await page.route('http://localhost:3000/**', async (route) => {
    await route.continue({
      url: route
        .request()
        .url()
        .replace('http://localhost:3000', 'http://127.0.0.1:43117'),
    });
  });
  await page.goto('/');
  await page.evaluate(() => sessionStorage.setItem('barbearia.empresaId', '1'));
  await page.goto(path);
}
test('cliente: cria, busca, edita e apresenta duplicidade da API junto ao telefone', async ({
  page,
}) => {
  await start(page, '/clientes/novo');
  await page.getByLabel('Nome', { exact: false }).fill('Ana Navegador');
  await page.getByLabel('Telefone com DDD').fill('(11) 98888-4321');
  const created = page.waitForResponse(
    (r) => r.url().includes('/clientes') && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Salvar cadastro' }).click();
  expect((await created).status()).toBe(201);
  await expect(page.locator('.save-notice')).toHaveText(
    'Cadastro salvo com sucesso.',
  );
  await page.getByRole('searchbox').fill('Ana Navegador');
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Ana Navegador' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Editar Ana Navegador' }).click();
  await page.getByLabel('Nome', { exact: false }).fill('Ana Editada');
  await page.getByRole('button', { name: 'Salvar cadastro' }).click();
  await expect(
    page.getByRole('heading', { name: 'Ana Editada' }),
  ).toBeVisible();
  await page
    .getByRole('link', { name: 'Novo cliente', exact: true })
    .last()
    .click();
  await page.getByLabel('Nome', { exact: false }).fill('Outro cliente');
  await page.getByLabel('Telefone com DDD').fill('11988884321');
  await page.getByRole('button', { name: 'Salvar cadastro' }).click();
  await expect(
    page.getByText('Use o cadastro existente ou informe outro telefone.'),
  ).toBeVisible();
  await expect(page.getByLabel('Telefone com DDD')).toBeFocused();
  await expect(page.getByLabel('Nome', { exact: false })).toHaveValue(
    'Outro cliente',
  );
});
test('formulário: protege voltar e trocar de empresa; permite descartar', async ({
  page,
}) => {
  await start(page, '/clientes');
  await page
    .getByRole('link', { name: 'Novo cliente', exact: true })
    .last()
    .click();
  await page.getByLabel('Nome', { exact: false }).fill('Rascunho protegido');
  await page.goBack();
  await expect(
    page.getByRole('dialog', { name: 'Descartar alterações?' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Continuar editando' }).click();
  await expect(page.getByLabel('Nome', { exact: false })).toHaveValue(
    'Rascunho protegido',
  );
  await page
    .getByRole('button', { name: 'Alterar empresa', exact: true })
    .click();
  await page.getByRole('button', { name: 'Continuar editando' }).click();
  expect(
    await page.evaluate(() => sessionStorage.getItem('barbearia.empresaId')),
  ).toBe('1');

  await page
    .getByRole('button', { name: 'Alterar empresa', exact: true })
    .click();
  await page.getByRole('button', { name: 'Descartar e sair' }).click();
  await expect(
    page.getByRole('heading', { name: /Qual barbearia/ }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => sessionStorage.getItem('barbearia.empresaId')),
  ).toBeNull();
});
test('profissional: cadastra, desativa com aviso de reservas e filtra inativos', async ({
  page,
}) => {
  await start(page, '/profissionais/novo');
  await page.getByLabel('Nome', { exact: false }).fill('Profissional novo');
  await page.getByRole('button', { name: 'Salvar cadastro' }).click();
  await expect(
    page.getByRole('heading', { name: 'Profissional novo', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('link', { name: 'Editar Profissional API 1', exact: true })
    .click();
  await page.getByRole('checkbox').uncheck();
  await page.getByRole('button', { name: 'Salvar cadastro' }).click();
  await expect(
    page.getByText(/1 atendimento\(s\) ainda agendado/),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar desativação' }).click();
  await page
    .getByRole('combobox', { name: 'Situação', exact: true })
    .selectOption('false');
  await expect(
    page.getByRole('heading', { name: 'Profissional API 1', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Profissional novo', exact: true }),
  ).toHaveCount(0);
  await expect(page.getByText('Inativo', { exact: true })).toBeVisible();
});
test('serviço: valida duração e preço, grava centavos, edita e preserva o contratado', async ({
  page,
}) => {
  await start(page, '/servicos/novo');
  await page.getByLabel('Nome', { exact: false }).fill('Barba desenhada');
  await page.getByLabel('Preço (R$)').fill('1,001');
  await page.getByLabel('Duração (minutos)').fill('4');
  await page.getByRole('button', { name: 'Salvar cadastro' }).click();
  await expect(page.getByText(/Informe um preço entre/)).toBeVisible();
  await expect(page.getByText(/Informe uma duração inteira/)).toBeVisible();
  await page.getByLabel('Preço (R$)').fill('25,09');
  await page.getByLabel('Duração (minutos)').fill('25');
  const created = page.waitForResponse(
    (r) => r.url().includes('/servicos') && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Salvar cadastro' }).click();
  expect(await (await created).json()).toMatchObject({
    preco: '25.09',
    duracaoMin: 25,
  });
  await expect(page.getByText('R$ 25,09', { exact: true })).toBeVisible();
  await page
    .getByRole('link', { name: 'Editar Corte HTTP', exact: true })
    .click();
  await page.getByLabel('Nome', { exact: false }).fill('Corte atualizado');
  await page.getByLabel('Preço (R$)').fill('75,99');
  await page.getByRole('button', { name: 'Salvar cadastro' }).click();
  await expect(
    page.getByRole('heading', { name: 'Corte atualizado', exact: true }),
  ).toBeVisible();
  await page.goto('/clientes/21/historico');
  await expect(page.getByText('Corte HTTP', { exact: true })).toBeVisible();
  await expect(page.getByText('R$ 40,10', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Ver detalhes/ }).click();
  await expect(page.getByRole('dialog')).toContainText('Corte HTTP');
  await expect(page.getByRole('dialog')).toContainText('R$ 40,10');
});
test('histórico: filtra situação e data, mantém contexto e recusa cliente de outra empresa', async ({
  page,
}) => {
  await start(page, '/clientes/21/historico');
  await expect(
    page.getByRole('heading', { name: 'Histórico do cliente' }),
  ).toBeVisible();
  await expect(
    page.getByRole('list', { name: 'Atendimentos no histórico' }),
  ).toContainText('Cliente HTTP Centro');
  await page.getByLabel('Situação do atendimento').selectOption('CANCELADO');
  await expect(
    page.getByRole('heading', { name: 'Nenhum atendimento encontrado' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Limpar filtros' }).click();
  await page.getByLabel('Data do atendimento').fill('2030-01-07');
  await expect(
    page.getByRole('list', { name: 'Atendimentos no histórico' }),
  ).toBeVisible();
  await page.goto('/clientes/22/historico');
  await expect(
    page.getByRole('heading', { name: 'Não foi possível abrir o cliente' }),
  ).toBeVisible();
  await expect(
    page.getByText('Cliente HTTP Vila', { exact: true }),
  ).toHaveCount(0);
});
test('celular: cadastros, edição e histórico sem transbordamento horizontal', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page, '/servicos');
  await expect(
    page.getByRole('heading', { name: 'Serviços', exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: resolve('../.tmp/parte6-servicos-mobile.png'),
    fullPage: true,
  });
  for (const path of [
    '/clientes',
    '/clientes/21/editar',
    '/clientes/21/historico',
  ]) {
    await page.goto(path);
    await expect(
      page.locator('.catalog-list, .editor-card, .history-list'),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.screenshot({
    path: resolve('../.tmp/parte6-historico-mobile.png'),
    fullPage: true,
  });
});
test('cadastros: lista vazia, filtros, paginação e erro de leitura recuperável', async ({
  page,
}) => {
  await start(page, '/clientes?busca=SemResultado');
  await expect(
    page.getByRole('heading', { name: 'Nenhum resultado para estes filtros' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Limpar filtros' }).click();
  await expect(page.getByRole('list', { name: 'Clientes' })).toBeVisible();
  await page.goto('/clientes?page=2');
  await page.getByRole('button', { name: 'Voltar à primeira página' }).click();
  await expect(page.getByRole('list', { name: 'Clientes' })).toBeVisible();
  let fail = true;
  await page.route('http://localhost:3000/clientes?**', async (route) => {
    if (fail)
      await route.fulfill({
        status: 503,
        headers: {
          'access-control-allow-origin':
            'http://127.0.0.1:' + (process.env.PLAYWRIGHT_PORT ?? '5173'),
        },
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Falha temporária' }),
      });
    else
      await route.continue({
        url: route
          .request()
          .url()
          .replace('http://localhost:3000', 'http://127.0.0.1:43117'),
      });
  });
  await page.getByRole('searchbox').fill('Centro');
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
  await expect(
    page.getByRole('heading', {
      name: 'Não foi possível carregar os cadastros',
    }),
  ).toBeVisible();
  expect(await page.getByRole('searchbox').inputValue()).toBe('Centro');
  fail = false;
  await page.getByRole('button', { name: 'Tentar novamente' }).click();
  await expect(
    page.getByRole('heading', { name: 'Cliente HTTP Centro', exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: resolve('../.tmp/parte6-clientes-desktop.png'),
    fullPage: true,
  });
});

test('formulário: recarregar pede confirmação e cancelar preserva o texto', async ({
  page,
}) => {
  await start(page, '/clientes/novo');
  await page.getByLabel('Nome', { exact: false }).click();
  await page
    .getByLabel('Nome', { exact: false })
    .fill('Rascunho ao recarregar');
  const dialog = page.waitForEvent('dialog');
  const reload = page
    .reload({ timeout: 2000, waitUntil: 'commit' })
    .catch(() => null);
  const unload = await dialog;
  expect(unload.type()).toBe('beforeunload');
  await unload.dismiss();
  await reload;
  expect(await page.getByLabel('Nome', { exact: false }).inputValue()).toBe(
    'Rascunho ao recarregar',
  );
});

for (const [kind, name, extra] of [
  [
    'servicos',
    'Serviço da disponibilidade',
    { preco: '15.00', duracaoMin: 15 },
  ],
  ['profissionais', 'Profissional da disponibilidade', {}],
] as const) {
  test(
    kind +
      ': ativação remove descontinuado e desativação restaura a descrição sem renomear',
    async ({ page }) => {
      const base = 'http://127.0.0.1:43117/' + kind;
      const headers = { 'x-empresa-id': '1' };
      // Exercita também a compatibilidade com nomes antigos, sem alterar snapshots.
      const created = await page.request.post(base, {
        headers,
        data: { nome: name + ' (descontinuado)', ...extra },
      });
      expect(created.status()).toBe(201);
      const item = await created.json();
      const resource = base + '/' + item.id;
      expect(
        (
          await page.request.patch(resource, {
            headers,
            data: { ativo: false },
          })
        ).status(),
      ).toBe(200);
      await start(page, '/' + kind);
      const row = page
        .getByRole('listitem')
        .filter({ has: page.getByRole('heading', { name, exact: true }) });
      await expect(row).toContainText(
        'Descontinuado: indisponível para novos agendamentos.',
      );
      await row
        .getByRole('link', { name: 'Editar ' + name, exact: true })
        .click();
      await expect(page.getByLabel('Nome', { exact: false })).toHaveValue(name);
      const available = page.getByRole('checkbox');
      await available.check();
      await expect(
        page.getByText('Descontinuado:', { exact: false }),
      ).toHaveCount(0);
      const activated = page.waitForResponse(
        (r) =>
          r.request().method() === 'PATCH' &&
          new URL(r.url()).pathname === '/' + kind + '/' + item.id,
      );
      await page.getByRole('button', { name: 'Salvar cadastro' }).click();
      expect(await (await activated).json()).toMatchObject({
        nome: name,
        ativo: true,
      });
      await expect(row.getByText('Ativo', { exact: true })).toBeVisible();
      await expect(row).not.toContainText('Descontinuado');
      await page.reload();
      await expect(row).not.toContainText('Descontinuado');
      await row
        .getByRole('link', { name: 'Editar ' + name, exact: true })
        .click();
      await available.uncheck();
      await expect(
        page.getByText('Descontinuado:', { exact: false }),
      ).toBeVisible();
      await page.getByRole('button', { name: 'Salvar cadastro' }).click();
      const deactivated = page.waitForResponse(
        (r) =>
          r.request().method() === 'PATCH' &&
          new URL(r.url()).pathname === '/' + kind + '/' + item.id,
      );
      await page.getByRole('button', { name: 'Confirmar desativação' }).click();
      expect(await (await deactivated).json()).toMatchObject({
        nome: name,
        ativo: false,
      });
      await expect(row).toContainText(
        'Descontinuado: indisponível para novos agendamentos.',
      );
      await expect(
        row.getByRole('heading', { name, exact: true }),
      ).toBeVisible();
    },
  );
}
