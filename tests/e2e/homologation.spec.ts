import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { localBackend } from './local';
import {
  shiftMonth,
  todayInRecife,
} from '../../src/domain/billing/cardCalendar';

const { admin } = localBackend();
type Account = { id: string; email: string; password: string };
const accounts: Account[] = [];

async function newAccount() {
  const email = 'previsto-homologation-' + randomUUID() + '@example.test';
  const password = randomUUID();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw new Error('Falha ao criar conta fictícia.');
  const account = { id: data.user.id, email, password };
  accounts.push(account);
  return account;
}

async function signIn(page: Page, account: Account, path = '/login') {
  await page.goto(path);
  await page.getByLabel('E-mail').fill(account.email);
  await page.getByLabel('Senha').fill(account.password);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

test.afterEach(async () => {
  for (const account of accounts.splice(0)) {
    const commitments = await admin
      .from('purchases')
      .delete()
      .eq('user_id', account.id);
    if (commitments.error)
      throw new Error('Falha ao remover compras fictícias.');
    const removed = await admin.auth.admin.deleteUser(account.id);
    if (removed.error) throw new Error('Falha ao remover conta fictícia.');
  }
});

test('primeiro compromisso, vigência e isolamento em duas sessões', async ({
  page,
  browser,
}) => {
  const first = await newAccount();
  const other = await newAccount();
  const now = todayInRecife().slice(0, 7);
  const past = shiftMonth(now, -1);
  const future = shiftMonth(now, 1);
  const completed = shiftMonth(now, -3);
  const asDate = (month: string, day: string) =>
    day + '/' + month.split('-').reverse().join('/');
  await signIn(page, first, '/cartoes');
  await expect(
    page.getByText('Cadastre seu primeiro cartão', { exact: false }),
  ).toBeVisible();
  const addCard = page.getByRole('button', { name: 'Novo cartão' });
  await addCard.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Nome', { exact: true })).toBeFocused();
  await page.getByLabel('Nome', { exact: true }).fill('Cartão da homologação');
  await page.getByLabel('Instituição financeira').fill('Banco fictício');
  await page.getByLabel('Dia do vencimento').fill('10');
  await page.getByLabel('Dias corridos', { exact: false }).fill('7');
  await page.getByLabel('Calendário conhecido desde').fill(completed + '-01');
  await page.getByRole('button', { name: 'Salvar cartão' }).click();
  await expect(page.getByText('Cartão salvo.')).toBeVisible();

  await page.getByRole('link', { name: 'Assinaturas' }).click();
  await expect(page.getByText('Nenhuma assinatura cadastrada.')).toBeVisible();
  await page.getByRole('link', { name: 'Configurações' }).click();
  await expect(
    page
      .getByRole('list', { name: 'Categorias cadastradas' })
      .getByRole('listitem'),
  ).toHaveCount(11);
  await page.getByRole('link', { name: 'Parceladas' }).click();
  await expect(page.getByText('Nenhuma compra cadastrada.')).toBeVisible();
  const addPurchase = page.getByRole('button', { name: 'Nova compra' });
  await addPurchase.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Descrição', { exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Cancelar', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(addPurchase).toBeFocused();
  await page.keyboard.press('Enter');
  await page
    .getByLabel('Descrição', { exact: true })
    .fill('Primeira compra fictícia');
  await page
    .getByLabel('Cartão', { exact: true })
    .selectOption({ label: 'Cartão da homologação' });
  await page.getByLabel('Quantidade de parcelas').fill('4');
  await page.getByLabel('Valor total (R$)', { exact: true }).fill('400');
  await page.getByLabel('Data da compra', { exact: true }).fill(past + '-01');
  await page
    .getByLabel('Mês de pagamento previsto da primeira parcela')
    .fill(past);
  await page.getByRole('button', { name: 'Salvar compra' }).click();
  const category = page.getByLabel('Categoria', { exact: true });
  await expect(category).toBeFocused();
  expect(
    await category.evaluate(
      (field: HTMLSelectElement) =>
        field.validity.valueMissing && field.validationMessage.length > 0,
    ),
  ).toBe(true);
  await category.selectOption({ label: 'Outros' });
  await page.getByRole('button', { name: 'Salvar compra' }).click();
  await expect(page.getByText('Compra salva.')).toBeVisible();
  const remove = page.getByRole('button', {
    name: 'Excluir Primeira compra fictícia',
  });
  await remove.focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('button', { name: 'Cancelar exclusão' }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(remove).toBeFocused();

  await addPurchase.click();
  await page
    .getByLabel('Descrição', { exact: true })
    .fill('Compra concluída fictícia');
  await page
    .getByLabel('Cartão', { exact: true })
    .selectOption({ label: 'Cartão da homologação' });
  await page
    .getByLabel('Categoria', { exact: true })
    .selectOption({ label: 'Outros' });
  await page.getByLabel('Valor total (R$)', { exact: true }).fill('100');
  await page
    .getByLabel('Data da compra', { exact: true })
    .fill(completed + '-01');
  await page.getByRole('button', { name: 'Salvar compra' }).click();
  const list = page.getByRole('list', { name: 'Compras cadastradas' });
  await expect(list.getByRole('heading')).toHaveCount(2);
  await page.getByLabel('Ordenar compras').selectOption('name');
  await expect(list.getByRole('heading').first()).toHaveText(
    'Compra concluída fictícia',
  );
  await page.getByLabel('Status', { exact: false }).selectOption('completed');
  await expect(list.getByRole('heading')).toHaveCount(1);
  await page.getByText('Cronograma de Compra concluída fictícia').click();
  await expect(
    page.getByText(asDate(completed, '10'), { exact: false }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/parceladas$/);

  const second = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  try {
    const device = await second.newPage();
    await signIn(device, first, '/parceladas');
    await device.getByRole('button', { name: 'Nova compra' }).click();
    await expect(device.getByLabel('Descrição', { exact: true })).toBeFocused();
    expect(
      await device.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await device.getByRole('button', { name: 'Cancelar', exact: true }).click();
    await device.getByText('Cronograma de Primeira compra fictícia').click();
    await expect(
      device.getByText(asDate(future, '10'), { exact: false }),
    ).toBeVisible();

    await page.getByRole('link', { name: 'Cartões' }).click();
    await page
      .getByRole('button', {
        name: 'Agendar calendário para Cartão da homologação',
      })
      .click();
    await page.getByLabel('Dia do vencimento').fill('20');
    await page.getByLabel('Data de vigência').fill(future + '-01');
    await page.getByRole('button', { name: 'Salvar calendário' }).click();
    await expect(page.getByText('Calendário agendado.')).toBeVisible();

    await device.reload();
    await device.getByText('Cronograma de Primeira compra fictícia').click();
    await expect(
      device.getByText(asDate(past, '10'), { exact: false }),
    ).toBeVisible();
    await expect(
      device.getByText(asDate(now, '10'), { exact: false }),
    ).toBeVisible();
    await expect(
      device.getByText(asDate(future, '20'), { exact: false }),
    ).toBeVisible();
    await expect(
      device.getByText(asDate(future, '10'), { exact: false }),
    ).toHaveCount(0);
    await device.getByRole('link', { name: 'Dashboard' }).click();
    await device.getByLabel('Mês de referência').fill(future);
    await expect(
      device.getByText('Vencimento em ' + asDate(future, '20')),
    ).toBeVisible();
    expect(
      await device.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  } finally {
    await second.close();
  }

  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await signIn(page, other, '/parceladas');
  await expect(page.getByText('Nenhuma compra cadastrada.')).toBeVisible();
  await expect(page.getByText('Primeira compra fictícia')).toHaveCount(0);
  await page.getByRole('link', { name: 'Cartões' }).click();
  await expect(page.getByText('Cartão da homologação')).toHaveCount(0);
  await expect(
    page.getByText('Cadastre seu primeiro cartão', { exact: false }),
  ).toBeVisible();
});

test('exibe carregamento e recupera dashboard após erro de consulta', async ({
  page,
}) => {
  const account = await newAccount();
  const path = /\/rest\/v1\/purchases(?:\?|$)/;
  let release: (() => void) | undefined;
  const pause = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(path, async (route) => {
    await pause;
    await route.fulfill({
      status: 400,
      json: { message: 'Indisponibilidade simulada' },
    });
  });
  await signIn(page, account, '/dashboard');
  await expect(page.getByText('Carregando projeções…')).toBeVisible();
  release?.();
  await expect(page.getByRole('alert')).toContainText(
    'Não foi possível carregar o dashboard.',
    { timeout: 15000 },
  );
  await page.unroute(path);
  await page.getByRole('button', { name: 'Tentar novamente' }).click();
  await expect(
    page.getByRole('table', { name: 'Projeção mensal' }),
  ).toBeVisible();
});
