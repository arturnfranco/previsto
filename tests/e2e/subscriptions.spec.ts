import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { expect, test } from '@playwright/test';
import { todayInRecife } from '../../src/domain/billing/cardCalendar';
import { localBackend } from './local';

let cleanup: (() => Promise<void>) | undefined;

test.afterEach(async () => {
  await cleanup?.();
  cleanup = undefined;
});

test('cadastra assinatura mensal, preserva versões e encerra sem apagar cobranças anteriores', async ({
  page,
}) => {
  const { admin, url, key } = localBackend();
  const email = 'previsto-subscription-' + randomUUID() + '@example.test';
  const password = randomUUID();
  const account = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (account.error) throw new Error('Falha ao criar conta de teste.');
  cleanup = async () => {
    const { error } = await admin.auth.admin.deleteUser(account.data.user.id);
    if (error) throw new Error('Falha ao remover conta de teste.');
  };
  const owner = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await owner.auth.signInWithPassword({ email, password });
  if (error) throw new Error('Falha ao autenticar a conta de teste.');
  for (const name of ['Cartão inicial', 'Cartão novo']) {
    const card = await owner.rpc('create_card', {
      card_name: name,
      institution_name: 'Banco fictício',
      card_color: '#176547',
      known_since: '2020-01-01',
      day_of_month: 10,
      lead_days: 7,
    });
    if (card.error) throw new Error('Falha ao criar cartão de teste.');
  }

  await page.goto('/assinaturas');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.getByRole('button', { name: 'Nova assinatura' }).click();
  await page.getByLabel('Nome da assinatura').fill('Música de teste');
  await page.getByLabel('Data da primeira cobrança').fill('2020-01-25');
  await page
    .getByLabel('Cartão da assinatura', { exact: true })
    .selectOption({ label: 'Cartão inicial' });
  await page.getByLabel('Valor por cobrança (R$)').fill('60,00');
  await page
    .getByRole('button', { name: 'Nova categoria', exact: true })
    .click();
  await page.getByLabel('Nome da nova categoria').fill('Música');
  await page
    .getByRole('button', { name: 'Criar e selecionar categoria' })
    .click();
  await expect(
    page
      .getByLabel('Categoria da assinatura', { exact: true })
      .locator('option:checked'),
  ).toHaveText('Música');
  await page.getByRole('button', { name: 'Salvar assinatura' }).click();
  await expect(
    page.getByRole('heading', { name: 'Música de teste' }),
  ).toBeVisible();
  await page
    .getByRole('button', {
      name: 'Alterar valor ou cartão de Música de teste',
    })
    .click();
  await page
    .getByLabel('Data de vigência')
    .fill(todayInRecife(new Date(Date.now() + 86400000)));
  await page
    .getByLabel('Cartão da assinatura', { exact: true })
    .selectOption({ label: 'Cartão novo' });
  await page.getByLabel('Valor por cobrança (R$)').fill('70,00');
  await page.getByRole('button', { name: 'Salvar alteração' }).click();
  await expect(page.getByText('Alteração registrada.')).toBeVisible();
  await page.getByText('Histórico de valor e cartão').click();
  await expect(
    page.getByText(/60,00 · Cartão inicial$/, { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByText(/70,00 · Cartão novo$/, { exact: false }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Encerrar Música de teste' }).click();
  await page.getByLabel('Primeiro dia sem cobrança').fill('2020-01-26');
  await page.getByRole('button', { name: 'Confirmar encerramento' }).click();
  await expect(page.getByText('Música · Encerrada')).toBeVisible();
  await page.getByText('Cobranças previstas de', { exact: false }).click();
  await expect(
    page.getByText(
      /25\/01\/2020 · .*60,00 · Cartão inicial · Vencimento em 10\/02\/2020/,
    ),
  ).toBeVisible();
  await expect(page.getByText(/25\/02\/2020 ·/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Excluir Música de teste' }).click();
  await page.getByRole('button', { name: 'Confirmar exclusão' }).click();
  await expect(
    page.getByRole('heading', { name: 'Música de teste' }),
  ).toHaveCount(0);
});
