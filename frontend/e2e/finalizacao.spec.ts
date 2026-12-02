import { test, expect, type Page } from '@playwright/test';
import { empresas, agendamento, painel } from '../test/fixtures';
async function setup(
  page: Page,
  options: {
    future?: boolean;
    uncertain?: boolean;
    now?: string;
    path?: string;
    rejectCancellation?: boolean;
  } = {},
) {
  await page.clock.install({
    time: new Date(
      options.now ??
        (options.future ? '2029-01-01T10:00:00Z' : '2031-01-01T10:00:00Z'),
    ),
  });
  let item = { ...agendamento },
    count = 0;
  const headers = {
    'access-control-allow-origin':
      'http://127.0.0.1:' + (process.env.PLAYWRIGHT_PORT ?? '5173'),
    'access-control-allow-headers': 'content-type,x-empresa-id',
    'access-control-allow-methods': 'GET,PATCH,OPTIONS',
  };
  await page.route('http://localhost:3000/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const method = route.request().method();
    if (method === 'OPTIONS') {
      await route.fulfill({ status: 204, headers });
      return;
    }
    if (path === '/agendamentos/41/status') {
      count++;
      if (
        options.rejectCancellation &&
        route.request().postDataJSON().status === 'CANCELADO'
      ) {
        await route.fulfill({
          status: 409,
          headers,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 'PRAZO_CANCELAMENTO_ENCERRADO',
            message:
              'Não é possível cancelar após o horário final do agendamento. Marque como concluído ou falta.',
          }),
        });
        return;
      }
      item = { ...item, status: route.request().postDataJSON().status };
      if (options.uncertain && count === 1) {
        await route.abort('failed');
        return;
      }
    }
    let body: unknown;
    if (path === '/empresas') body = empresas;
    else if (path === '/empresas/1') body = empresas[0];
    else if (path === '/profissionais')
      body = { items: [], total: 0, page: 1, pageSize: 100 };
    else if (path === '/agendamentos/pendentes')
      body =
        item.status === 'AGENDADO'
          ? painel()
          : {
              ...painel(),
              items: [],
              total: 0,
              resumo: { pendentes: 0, hoje: 0, atrasados: 0 },
            };
    else if (path === '/agendamentos')
      body = { items: [item], total: 1, page: 1, pageSize: 10 };
    else if (path === '/clientes/11') body = { ...item.cliente, empresaId: 1 };
    else body = item;
    await route.fulfill({
      headers,
      contentType: 'application/json',
      body: JSON.stringify(body),
    });
  });
  await page.goto('/');
  await page.evaluate(() => sessionStorage.setItem('barbearia.empresaId', '1'));
  await page.goto(options.path ?? '/painel');
  await page
    .getByRole('button', { name: /Ver detalhes/ })
    .first()
    .click();
  return () => count;
}
for (const [label, result, future] of [
  ['Concluir atendimento', 'Concluído', false],
  ['Marcar falta', 'Faltou', false],
  ['Cancelar agendamento', 'Cancelado', true],
] as const) {
  test(
    'finalização: ' + label + ' confirma e retira a pendência',
    async ({ page }) => {
      const count = await setup(page, { future });
      await page.getByRole('button', { name: label, exact: true }).click();
      const modal = page.getByRole('dialog', {
        name: label + '?',
        exact: true,
      });
      await expect(modal).toBeVisible();
      await expect(modal).toContainText('Esta decisão não pode ser desfeita');
      expect(count()).toBe(0);
      await modal.getByRole('button', { name: 'Voltar aos detalhes' }).click();
      await expect(modal).toHaveCount(0);
      expect(count()).toBe(0);
      await page.getByRole('button', { name: label, exact: true }).click();
      await page
        .getByRole('button', { name: 'Confirmar ação', exact: true })
        .click();
      await expect(
        page.getByRole('dialog', {
          name: 'Detalhes do atendimento',
          exact: true,
        }),
      ).toContainText(result);
      await page
        .getByRole('button', { name: 'Fechar detalhes do atendimento' })
        .click();
      await expect(page.getByLabel('Indicadores de atendimento')).toContainText(
        '0',
      );
    },
  );
}
test('finalização incerta: consulta encontra o estado final sem enviar outra alteração', async ({
  page,
}) => {
  const count = await setup(page, { uncertain: true });
  await page
    .getByRole('button', { name: 'Concluir atendimento', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Confirmar ação', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Repetir a mesma ação' }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Consultar situação' }).click();
  await expect(
    page.getByRole('dialog', { name: 'Detalhes do atendimento', exact: true }),
  ).toContainText('Concluído');
  expect(count()).toBe(1);
});
test('início futuro: permite cancelar e bloqueia conclusão e falta', async ({
  page,
}) => {
  await setup(page, { future: true });
  await expect(
    page.getByRole('button', { name: 'Concluir atendimento', exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Marcar falta', exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Cancelar agendamento', exact: true }),
  ).toBeEnabled();
});

for (const path of [
  '/painel',
  '/agendamentos',
  '/agendamentos/historico',
  '/clientes/11/historico',
]) {
  test('prazo encerrado bloqueia cancelamento em ' + path, async ({ page }) => {
    const count = await setup(page, { path });
    const cancel = page.getByRole('button', {
      name: 'Cancelar agendamento',
      exact: true,
    });
    await expect(cancel).toBeDisabled();
    await expect(
      page.getByText('Não é possível cancelar após o horário final', {
        exact: false,
      }),
    ).toBeVisible();
    // O botão aria-disabled permite somente explicar o bloqueio, sem alterar o atendimento.
    await cancel.click({ force: true });
    const notice = page.getByRole('dialog', {
      name: 'Cancelamento indisponível',
      exact: true,
    });
    await expect(notice).toBeVisible();
    await expect(notice).toContainText('Marque como concluído ou falta');
    await notice.getByRole('button', { name: 'Entendi' }).click();
    expect(count()).toBe(0);
    await page
      .getByRole('button', { name: 'Concluir atendimento', exact: true })
      .click();
    await expect(
      page.getByRole('dialog', { name: 'Concluir atendimento?', exact: true }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    expect(count()).toBe(0);
    await expect(
      page.getByRole('dialog', {
        name: 'Detalhes do atendimento',
        exact: true,
      }),
    ).toBeVisible();
  });
}

test('prazo vence com confirmação aberta e impede o envio sem recarregar', async ({
  page,
}) => {
  const count = await setup(page, { now: '2030-01-07T12:29:59.000Z' });
  await page
    .getByRole('button', { name: 'Cancelar agendamento', exact: true })
    .click();
  const modal = page.getByRole('dialog', {
    name: 'Cancelar agendamento?',
    exact: true,
  });
  await expect(
    modal.getByRole('button', { name: 'Confirmar ação' }),
  ).toBeEnabled();
  await page.clock.fastForward(2000);
  await expect(
    modal.getByRole('button', { name: 'Confirmar ação' }),
  ).toBeDisabled();
  await expect(modal.getByRole('alert')).toContainText(
    'Não é possível cancelar após o horário final',
  );
  await modal.getByRole('button', { name: 'Voltar aos detalhes' }).click();
  await expect(
    page.getByRole('button', { name: 'Cancelar agendamento', exact: true }),
  ).toBeDisabled();
  expect(count()).toBe(0);
});

test('API recusa cancelamento com relógio do navegador atrasado e mostra a mensagem no modal', async ({
  page,
}) => {
  const count = await setup(page, { future: true, rejectCancellation: true });
  await page
    .getByRole('button', { name: 'Cancelar agendamento', exact: true })
    .click();
  const modal = page.getByRole('dialog', {
    name: 'Cancelar agendamento?',
    exact: true,
  });
  await modal.getByRole('button', { name: 'Confirmar ação' }).click();
  await expect(modal.getByRole('status')).toContainText(
    'Não é possível cancelar após o horário final',
  );
  await expect(
    modal.getByRole('button', { name: 'Voltar aos detalhes' }),
  ).toBeEnabled();
  expect(count()).toBe(1);
});

test('cancelamento com resposta perdida é recuperado mesmo após o prazo, sem novo envio', async ({
  page,
}) => {
  const count = await setup(page, {
    uncertain: true,
    now: '2030-01-07T12:29:59.000Z',
  });
  await page
    .getByRole('button', { name: 'Cancelar agendamento', exact: true })
    .click();
  const modal = page.getByRole('dialog', {
    name: 'Cancelar agendamento?',
    exact: true,
  });
  await modal.getByRole('button', { name: 'Confirmar ação' }).click();
  await expect(
    modal.getByRole('button', { name: 'Consultar situação' }),
  ).toBeVisible();
  await page.clock.fastForward(2000);
  await modal.getByRole('button', { name: 'Consultar situação' }).click();
  await expect(modal).toHaveCount(0);
  await expect(
    page.getByRole('dialog', { name: 'Detalhes do atendimento', exact: true }),
  ).toContainText('Cancelado');
  expect(count()).toBe(1);
});
