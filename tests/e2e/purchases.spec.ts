import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { expect, test } from '@playwright/test';
import { localBackend } from './local';

const { admin, url, key } = localBackend();
const email = 'previsto-purchases-' + randomUUID() + '@example.test';
const password = randomUUID();
let userId: string;

test.beforeAll(async () => {
  const account = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (account.error) throw new Error('Falha ao criar conta de teste.');
  userId = account.data.user.id;
  const owner = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await owner.auth.signInWithPassword({ email, password });
  if (error) throw new Error('Falha ao autenticar a conta de teste.');
  const card = await owner.rpc('create_card', {
    card_name: 'Cartão de compras',
    institution_name: 'Banco fictício',
    card_color: '#176547',
    known_since: '2026-07-01',
    day_of_month: 10,
    lead_days: 7,
  });
  if (card.error) throw new Error('Falha ao criar cartão de teste.');
});

test.afterAll(async () => {
  if (userId) {
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) throw new Error('Falha ao remover a conta de teste.');
  }
});

test.beforeEach(async ({ page }) => {
  await page.goto('/parceladas');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.getByRole('button', { name: 'Nova compra' }).click();
  await page
    .getByLabel('Cartão', { exact: true })
    .selectOption({ label: 'Cartão de compras' });
});

test('confirma um mês manual e recalcula a compra após mudar a data', async ({
  page,
}) => {
  await page.getByLabel('Descrição', { exact: true }).fill('Fone de teste');
  await page
    .getByRole('button', { name: 'Nova categoria', exact: true })
    .click();
  await page.getByLabel('Nome da nova categoria').fill('Áudio de teste');
  await page
    .getByRole('button', { name: 'Criar e selecionar categoria' })
    .click();
  await expect(
    page.getByLabel('Categoria', { exact: true }).locator('option:checked'),
  ).toHaveText('Áudio de teste');
  await page.getByLabel('Quantidade de parcelas').fill('3');
  await page.getByLabel('Valor total (R$)', { exact: true }).fill('100,00');
  await page.getByLabel('Data da compra', { exact: true }).fill('2026-11-20');
  const paymentMonth = page.getByLabel(
    'Mês de pagamento previsto da primeira parcela',
  );
  await expect(paymentMonth).toHaveValue('2026-12');
  await paymentMonth.fill('2026-11');
  await page.getByRole('button', { name: 'Salvar compra' }).click();
  await page.getByText('Cronograma de Fone de teste').click();
  await expect(page.getByText(/1\/3 · 10\/11\/2026 · .*33,34/)).toBeVisible();
  await page.getByRole('button', { name: 'Editar Fone de teste' }).click();
  await expect(paymentMonth).toHaveValue('2026-11');
  await page.getByLabel('Data da compra', { exact: true }).fill('2026-12-05');
  await expect(paymentMonth).toHaveValue('2027-01');
  await page.getByLabel('Quantidade de parcelas').fill('2');
  await page.getByRole('button', { name: 'Salvar compra' }).click();
  await expect(page.getByText(/1\/2 · 10\/01\/2027 · .*50,00/)).toBeVisible();
  await expect(page.getByText(/10\/11\/2026 · .*33,34/)).toHaveCount(0);
});

test('reconstitui uma compra antiga e deixa o dia desconhecido explícito', async ({
  page,
}) => {
  await page
    .getByLabel('Descrição', { exact: true })
    .fill('Compra antiga de teste');
  await page
    .getByLabel('Categoria', { exact: true })
    .selectOption({ label: 'Outros' });
  await page.getByLabel('Quantidade de parcelas').fill('10');
  await page.getByLabel('Forma de informar o valor').selectOption('individual');
  await page
    .getByLabel('Valor de cada parcela (R$)', { exact: true })
    .fill('200');
  await page.getByLabel('Como informar o calendário').selectOption('reference');
  await page.getByLabel('Número da parcela de referência').fill('6');
  await page
    .getByLabel('Mês de pagamento da parcela de referência')
    .fill('2026-11');
  await page.getByRole('button', { name: 'Salvar compra' }).click();
  await page.getByText('Cronograma de Compra antiga de teste').click();
  await expect(
    page.getByText(/1\/10 · 06\/2026 · .*200,00.*sem histórico/),
  ).toBeVisible();
  await expect(
    page.getByText(/10\/10 · 10\/03\/2027 · .*200,00/),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Editar Compra antiga de teste' })
    .click();
  await expect(page.getByLabel('Data da compra (opcional)')).toHaveValue('');
  await expect(
    page.getByLabel('Mês de pagamento da parcela de referência'),
  ).toHaveValue('2026-06');
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await page
    .getByRole('button', { name: 'Excluir Compra antiga de teste' })
    .click();
  await page.getByRole('button', { name: 'Cancelar exclusão' }).click();
  await expect(
    page.getByRole('heading', { name: 'Compra antiga de teste' }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Excluir Compra antiga de teste' })
    .click();
  await page.getByRole('button', { name: 'Confirmar exclusão' }).click();
  await expect(
    page.getByRole('heading', { name: 'Compra antiga de teste' }),
  ).toHaveCount(0);
});
