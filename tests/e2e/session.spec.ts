import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { localBackend } from './local';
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
test('cadastro público está desativado', async ({ request }) => {
  const response = await request.get(url + '/auth/v1/settings', {
    headers: { apikey: key },
  });
  expect(response.ok()).toBeTruthy();
  expect((await response.json()).disable_signup).toBe(true);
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
