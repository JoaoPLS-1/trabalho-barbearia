import { test, expect, type Page } from '@playwright/test';
import { prepareAcceptance, cleanupAcceptance } from './database.mjs';
let data: Awaited<ReturnType<typeof prepareAcceptance>>;
const centro = 'Barbearia Aurora — Centro (demo)',
  vila = 'Barbearia Aurora — Vila (demo)';
test.beforeAll(async () => {
  data = await prepareAcceptance();
});
test.afterAll(async () => {
  await cleanupAcceptance();
});
async function nav(page: Page, group: string, link: string) {
  const details = page
    .locator('.sidebar details')
    .filter({ has: page.locator('summary').filter({ hasText: group }) });
  if (!(await details.evaluate((el) => (el as HTMLDetailsElement).open)))
    await details.locator('summary').click();
  await page.getByRole('link', { name: link, exact: true }).click();
}
test('recepção real: pendência, cadastro rápido, reserva, cancelamento, snapshot e isolamento', async ({
  page,
}, info) => {
  await page.goto('/');
  await page
    .getByRole('button', { name: 'Entrar na empresa ' + centro })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Painel da recepção' }),
  ).toBeVisible();
  await expect(page.getByLabel('Indicadores de atendimento')).toContainText(
    '3',
  );
  await page.screenshot({
    path: info.outputPath('painel-real.png'),
    fullPage: true,
  });
  await page
    .getByRole('button', {
      name: 'Ver detalhes do atendimento de Rafael Oliveira',
      exact: true,
    })
    .click();
  await page
    .getByRole('button', { name: 'Concluir atendimento', exact: true })
    .click();
  await page.getByRole('button', { name: 'Confirmar ação' }).click();
  await expect(
    page.getByRole('dialog', { name: 'Detalhes do atendimento', exact: true }),
  ).toContainText('Concluído');
  await page
    .getByRole('button', { name: 'Fechar detalhes do atendimento' })
    .click();
  await expect(page.getByLabel('Indicadores de atendimento')).toContainText(
    '2',
  );
  await nav(page, 'Agendamento', 'Novo agendamento');
  await page.getByRole('button', { name: 'Cadastrar cliente aqui' }).click();
  await page.getByLabel('Nome do novo cliente').fill('Cliente do ensaio final');
  await page.getByLabel('Telefone do novo cliente').fill('11988887777');
  await page
    .getByRole('button', { name: 'Salvar e selecionar cliente' })
    .click();
  await expect(
    page.getByText('Cliente selecionado: Cliente do ensaio final'),
  ).toBeVisible();
  await page.getByRole('checkbox', { name: /Corte tradicional/ }).check();
  await page.getByRole('checkbox', { name: /^Barba/ }).check();
  await page
    .getByRole('combobox', { name: 'Profissional', exact: true })
    .selectOption('10001');
  await page.getByLabel('Data da reserva').fill(data.day);
  await page
    .getByRole('group', { name: 'Horários disponíveis' })
    .getByRole('button')
    .first()
    .click();
  await page.screenshot({
    path: info.outputPath('reserva-real.png'),
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Revisar reserva' }).click();
  const created = page.waitForResponse(
    (r) =>
      new URL(r.url()).pathname === '/agendamentos' &&
      r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Confirmar agendamento' }).click();
  const response = await created;
  expect(response.status()).toBe(201);
  const booking = await response.json();
  expect(booking.total).toBe('65.10');
  expect(booking.servicos).toHaveLength(2);
  expect(
    new Date(booking.fim).getTime() - new Date(booking.inicio).getTime(),
  ).toBe(50 * 60000);
  await expect(
    page.getByRole('heading', { name: 'Reserva confirmada' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Ver agenda', exact: true }).click();
  await page.getByLabel('Data do atendimento').fill(data.day);
  await page
    .getByRole('button', { name: new RegExp('Ver detalhes.*' + booking.id) })
    .click();
  await page
    .getByRole('button', { name: 'Cancelar agendamento', exact: true })
    .click();
  await page.getByRole('button', { name: 'Confirmar ação' }).click();
  await expect(
    page.getByRole('dialog', { name: 'Detalhes do atendimento', exact: true }),
  ).toContainText('Cancelado');
  await page
    .getByRole('button', { name: 'Fechar detalhes do atendimento' })
    .click();
  await nav(page, 'Serviço', 'Listar serviços');
  await page
    .getByRole('link', { name: 'Editar Corte tradicional', exact: true })
    .click();
  await page.getByLabel('Preço (R$)').fill('45,90');
  await page.getByRole('button', { name: 'Salvar cadastro' }).click();
  await expect(page.getByText('R$ 45,90', { exact: true })).toBeVisible();
  await nav(page, 'Cliente', 'Listar clientes');
  await page
    .getByRole('link', {
      name: 'Histórico de Cliente do ensaio final',
      exact: true,
    })
    .click();
  await expect(
    page.getByRole('list', { name: 'Atendimentos no histórico' }),
  ).toContainText('Cancelado');
  await expect(page.getByText('R$ 65,10', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Ver detalhes/ }).click();
  await expect(page.getByRole('dialog')).toContainText('R$ 40,10');
  await page
    .getByRole('button', { name: 'Fechar detalhes do atendimento' })
    .click();
  await nav(page, 'Profissional', 'Listar profissionais');
  await page
    .getByRole('link', { name: 'Editar Bruno Almeida', exact: true })
    .click();
  await page.getByRole('checkbox').uncheck();
  await page.getByRole('button', { name: 'Salvar cadastro' }).click();
  await expect(page.getByRole('dialog')).toContainText(
    '1 atendimento(s) ainda agendado(s)',
  );
  await page.getByRole('button', { name: 'Confirmar desativação' }).click();
  await expect(
    page.getByRole('heading', { name: 'Profissionais', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Alterar empresa', exact: true })
    .click();
  await page.getByRole('button', { name: 'Entrar na empresa ' + vila }).click();
  await expect(page.getByLabel('Indicadores de atendimento')).toContainText(
    '3',
  );
  await nav(page, 'Cliente', 'Listar clientes');
  await page.getByRole('searchbox').fill('11988887777');
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Nenhum resultado para estes filtros' }),
  ).toBeVisible();
  await page.goto('/clientes/' + booking.cliente.id + '/historico');
  await expect(
    page.getByRole('heading', { name: 'Não foi possível abrir o cliente' }),
  ).toBeVisible();
});
test('celular real: empresa visível, menu, histórico e ausência de transbordamento', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Entrar na empresa ' + vila }).click();
  await expect(
    page.getByRole('heading', { name: 'Painel da recepção' }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const companyName = page.locator('.topbar-company strong');
  await expect(companyName).toHaveText(vila);
  expect(
    await companyName.evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await page.screenshot({
    path: info.outputPath('mobile-real.png'),
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Abrir menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Menu da recepção' });
  await expect(menu).toContainText(vila);
  await menu.getByText('Agendamento', { exact: true }).click();
  await menu.getByRole('link', { name: 'Histórico', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Histórico de atendimentos' }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
