import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { localBackend } from './local';
import { todayInRecife } from '../../src/domain/billing/cardCalendar';
const { admin, url, key } = localBackend();
const email = 'previsto-' + randomUUID() + '@example.test';
const password = randomUUID();
let userId: string;
test.beforeAll(async () => {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw Error('Falha ao criar conta fictícia local.');
  userId = data.user.id;
});
test.afterAll(async () => {
  if (userId) {
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) throw Error('Falha ao remover conta fictícia.');
  }
});
async function enter(page: import('@playwright/test').Page, path: string) {
  await page.goto(path);
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

test('cartão e calendário persistem em duas sessões', async ({
  page,
  browser,
}) => {
  await enter(page, '/cartoes');
  await expect(
    page.getByText('Cadastre seu primeiro cartão', { exact: false }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Novo cartão' }).click();
  await page.getByLabel('Nome', { exact: true }).fill('Cartão de teste');
  await page.getByLabel('Instituição financeira').fill('Banco de teste');
  await page.getByLabel('Dia do vencimento').fill('10');
  await page.getByLabel('Dias corridos', { exact: false }).fill('7');
  await page.getByLabel('Calendário conhecido desde').fill('2026-01-01');
  await page.getByRole('button', { name: 'Salvar cartão' }).click();
  const list = page.getByRole('list', { name: 'Cartões cadastrados' });
  await expect(
    list.getByRole('heading', { name: 'Cartão de teste' }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Agendar calendário para Cartão de teste' })
    .click();
  await page.getByLabel('Dia do vencimento').fill('20');
  await page
    .getByLabel('Data de vigência')
    .fill(todayInRecife(new Date(Date.now() + 86400000 * 4)));
  await page.getByRole('button', { name: 'Salvar calendário' }).click();
  await expect(page.getByText('Calendário agendado.')).toBeVisible();
  const second = await browser.newContext();
  try {
    const other = await second.newPage();
    await enter(other, '/cartoes');
    await other.getByText('Histórico de calendários').click();
    await expect(
      other.getByText('Vence dia 10', { exact: false }),
    ).toBeVisible();
    await expect(
      other.getByText('Vence dia 20', { exact: false }),
    ).toBeVisible();
  } finally {
    await second.close();
  }
  await page.getByRole('button', { name: 'Editar Cartão de teste' }).click();
  await page.getByLabel('Nome', { exact: true }).fill('Cartão atualizado');
  await page.getByRole('button', { name: 'Salvar cartão' }).click();
  await page
    .getByRole('button', { name: 'Desativar Cartão atualizado' })
    .click();
  await page.getByLabel('Situação').selectOption('active');
  await expect(
    page.getByText('Nenhum cartão corresponde aos filtros.'),
  ).toBeVisible();
  await page.getByLabel('Situação').selectOption('inactive');
  await page.getByLabel('Buscar cartões').fill('Banco de teste');
  await page.getByText('Histórico de calendários').click();
  await expect(page.getByText('Vence dia 10', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Excluir Cartão atualizado' }).click();
  await page
    .getByRole('button', { name: 'Confirmar exclusão', exact: true })
    .click();
  await expect(list.getByRole('heading')).toHaveCount(0);
});

test('cadastro público está desativado', async ({ request }) => {
  const response = await request.get(url + '/auth/v1/settings', {
    headers: { apikey: key },
  });
  expect(response.ok()).toBeTruthy();
  expect((await response.json()).disable_signup).toBe(true);
});
test('gerencia categorias e preserva as alterações entre sessões', async ({
  page,
  browser,
}) => {
  async function signIn(target: typeof page) {
    await target.goto('/configuracoes');
    await target.getByLabel('E-mail').fill(email);
    await target.getByLabel('Senha').fill(password);
    await target.getByRole('button', { name: 'Entrar' }).click();
    await expect(
      target.getByRole('heading', { name: 'Categorias', exact: true }),
    ).toBeVisible();
  }
  await signIn(page);
  const list = page.getByRole('list', { name: 'Categorias cadastradas' });
  await expect(list.getByRole('listitem')).toHaveCount(11);
  await page
    .getByLabel('Nome da categoria', { exact: true })
    .fill('Categoria de teste');
  await page.getByRole('button', { name: 'Criar categoria' }).click();
  await page.getByRole('button', { name: 'Editar Categoria de teste' }).click();
  await page.getByLabel('Novo nome da categoria').fill('Categoria editada');
  await page.getByRole('button', { name: 'Salvar categoria' }).click();
  await page
    .getByRole('button', { name: 'Desativar Categoria editada' })
    .click();
  await expect(list.getByText('Categoria editada · Inativa')).toBeVisible();
  const second = await browser.newContext();
  try {
    const otherPage = await second.newPage();
    await signIn(otherPage);
    await expect(
      otherPage.getByText('Categoria editada · Inativa'),
    ).toBeVisible();
  } finally {
    await second.close();
  }
  await page.getByRole('button', { name: 'Excluir Categoria editada' }).click();
  await page.getByRole('button', { name: 'Cancelar exclusão' }).click();
  await expect(list.getByText('Categoria editada · Inativa')).toBeVisible();
  await page.getByRole('button', { name: 'Excluir Categoria editada' }).click();
  await page
    .getByRole('button', { name: 'Confirmar exclusão', exact: true })
    .click();
  await expect(list.getByRole('listitem')).toHaveCount(11);
});
for (const mobile of [false, true]) {
  test(
    'sessão privada em ' + (mobile ? 'celular' : 'desktop'),
    async ({ page }) => {
      if (mobile) await page.setViewportSize({ width: 390, height: 844 });
      await page.goto('/cartoes');
      await expect(page).toHaveURL(/\/login$/);
      await page.getByLabel('E-mail').fill(email);
      await page.getByLabel('Senha').fill('invalid-password');
      await page.getByRole('button', { name: 'Entrar' }).click();
      await expect(page.getByRole('alert')).toBeVisible();
      await page.getByLabel('Senha').fill(password);
      await page.getByRole('button', { name: 'Entrar' }).click();
      await expect(
        page.getByRole('heading', { name: 'Cartões' }),
      ).toBeVisible();
      await page.reload();
      await expect(
        page.getByRole('heading', { name: 'Cartões' }),
      ).toBeVisible();
      for (const name of [
        'Dashboard',
        'Parceladas',
        'Assinaturas',
        'Configurações',
      ]) {
        await page.getByRole('link', { name }).click();
        await expect(page.getByRole('heading', { name })).toBeVisible();
      }
      await page.getByLabel('Escuro').check();
      await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
      await page.getByLabel('Claro').check();
      await expect(page.locator('html')).toHaveCSS('color-scheme', 'light');
      await page.getByLabel('Automático').check();
      await page.emulateMedia({ colorScheme: 'light' });
      await expect(page.locator('html')).toHaveCSS('color-scheme', 'light');
      await page.emulateMedia({ colorScheme: 'dark' });
      await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
      await page.getByRole('button', { name: 'Sair' }).click();
      await expect(page).toHaveURL(/\/login$/);
      await page.goBack();
      await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
    },
  );
}

test('recusa a sessão guardada quando o serviço rejeita o token', async ({
  page,
}) => {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('navigation')).toBeVisible();
  await page.route('**/auth/v1/user', (route) =>
    route.fulfill({ status: 401, json: { message: 'Invalid token' } }),
  );
  await page.reload();
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
  await expect(page.getByRole('navigation')).toHaveCount(0);
});
