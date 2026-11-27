import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { expect, test, type Page } from '@playwright/test';
import { localBackend } from './local';

let cleanup: (() => Promise<void>) | undefined;
test.afterEach(async () => {
  await cleanup?.();
  cleanup = undefined;
});

async function selectNovember(page: Page) {
  await page.getByLabel('Mês de referência').fill('2026-11');
}

test('dashboard concilia calendário, filtros e alterações de compra', async ({
  page,
}) => {
  const { admin, url, key } = localBackend();
  const email = 'previsto-dashboard-' + randomUUID() + '@example.test';
  const password = randomUUID();
  const account = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (account.error) throw new Error('Falha ao criar conta de teste.');
  cleanup = async () => {
    const id = account.data.user.id;
    for (const table of ['purchases', 'subscriptions'] as const) {
      const { error } = await admin.from(table).delete().eq('user_id', id);
      if (error) throw new Error('Falha ao remover compromissos de teste.');
    }
    const result = await admin.auth.admin.deleteUser(account.data.user.id);
    if (result.error) throw new Error('Falha ao remover conta de teste.');
  };
  const owner = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  if ((await owner.auth.signInWithPassword({ email, password })).error)
    throw new Error('Falha ao autenticar a conta de teste.');
  async function makeCard(name: string) {
    const { data, error } = await owner.rpc('create_card', {
      card_name: name,
      institution_name: 'Banco fictício',
      card_color: '#176547',
      known_since: '2026-01-01',
      day_of_month: 10,
      lead_days: 7,
    });
    if (error) throw new Error('Falha ao criar cartão de teste.');
    return data;
  }
  const purchaseCard = await makeCard('Cartão de compras');
  const subscriptionCard = await makeCard('Cartão de assinaturas');
  const categories = await owner
    .from('categories')
    .select('id, name')
    .in('name', ['Outros', 'Lazer e entretenimento']);
  const purchaseCategory = categories.data?.find(
    ({ name }) => name === 'Outros',
  )?.id;
  const subscriptionCategory = categories.data?.find(
    ({ name }) => name === 'Lazer e entretenimento',
  )?.id;
  if (!purchaseCategory || !subscriptionCategory)
    throw new Error('Falha ao buscar as categorias.');
  const seeded = await owner.from('purchases').insert([
    {
      description: 'Compra de novembro',
      card_id: purchaseCard,
      category_id: purchaseCategory,
      installment_count: 2,
      total_amount_cents: 24000,
      purchase_date: '2026-11-01',
      first_invoice_month: '2026-11-01',
    },
    {
      description: 'Compra além da projeção',
      card_id: purchaseCard,
      category_id: purchaseCategory,
      installment_count: 2,
      total_amount_cents: 4000,
      first_invoice_month: '2027-11-01',
    },
  ]);
  if (seeded.error) throw new Error('Falha ao criar compras.');
  const subscription = await owner.rpc('create_subscription', {
    subscription_name: 'Assinatura de outubro',
    target_category: subscriptionCategory,
    first_charge: '2026-10-28',
    target_card: subscriptionCard,
    charge_cents: 6000,
    subscription_notes: '',
  });
  if (subscription.error) throw new Error('Falha ao criar assinatura.');
  if (
    (
      await owner.rpc('cancel_subscription', {
        target_subscription: subscription.data,
        ends_on: '2026-11-01',
      })
    ).error
  ) {
    throw new Error('Falha ao encerrar assinatura de teste.');
  }

  await page.goto('/dashboard');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await selectNovember(page);
  const table = page.getByRole('table', { name: 'Projeção mensal' });
  const november = table.getByRole('row').filter({ hasText: /nov.*2026/i });
  await expect(table.getByRole('row')).toHaveCount(13);
  await expect(table.getByRole('row').last()).toContainText(/out.*2027/i);
  await expect(november).toContainText(/180,00/);
  await expect(
    page.getByText('Saldo de parcelas futuras').locator('..'),
  ).toContainText(/160,00/);
  await expect(
    page.getByText('Assinatura de outubro', { exact: true }),
  ).toBeVisible();
  await expect(
    page.locator('.recharts-bar-rectangle path').first(),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(table).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page
    .getByLabel('Filtrar dashboard por cartão')
    .selectOption({ label: 'Cartão de assinaturas' });
  await page
    .getByLabel('Filtrar dashboard por categoria')
    .selectOption({ label: 'Lazer e entretenimento' });
  await expect(november).toContainText(/60,00/);
  await expect(november).not.toContainText(/120,00|180,00/);
  await expect(
    page
      .getByRole('table', { name: 'Comparação mensal' })
      .getByRole('row')
      .last(),
  ).toContainText('—');
  await expect(
    page.getByText('Compra de novembro', { exact: true }),
  ).toHaveCount(0);

  await page.getByRole('link', { name: 'Parceladas' }).click();
  await page.getByRole('button', { name: 'Editar Compra de novembro' }).click();
  await page.getByLabel('Valor total (R$)', { exact: true }).fill('200');
  await page.getByRole('button', { name: 'Salvar compra' }).click();
  await expect(page.getByText('Compra salva.')).toBeVisible();
  await page.getByRole('link', { name: 'Dashboard' }).click();
  await selectNovember(page);
  await expect(november).toContainText(/160,00/);
  await page.getByRole('link', { name: 'Parceladas' }).click();
  await page
    .getByRole('button', { name: 'Excluir Compra de novembro' })
    .click();
  await page.getByRole('button', { name: 'Confirmar exclusão' }).click();
  await expect(page.getByText('Compra excluída.')).toBeVisible();
  await page.getByRole('link', { name: 'Dashboard' }).click();
  await selectNovember(page);
  await expect(november).toContainText(/60,00/);
  await expect(november).not.toContainText(/160,00/);
});
