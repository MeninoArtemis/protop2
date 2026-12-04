import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

const BACKEND_API_URL = 'http://localhost:3101/api/v1';
const ADMIN_EMAIL = 'admin@factory.local';
const ADMIN_PASSWORD = 'ChangeMe123!';
const ADMIN_NAME = 'Factory Admin';

async function getAdminToken(request: APIRequestContext): Promise<string> {
  const response = await request.post(`${BACKEND_API_URL}/auth/login`, {
    data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  });
  expect(response.ok()).toBeTruthy();
  const body = (await response.json()) as { accessToken: string };
  return body.accessToken;
}

async function resetTestData(request: APIRequestContext): Promise<void> {
  const token = await getAdminToken(request);
  const response = await request.post(`${BACKEND_API_URL}/backups/reset`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { confirm: 'RESET_ALL_DATA' },
  });
  expect(response.ok()).toBeTruthy();
}

async function loginViaUi(page: Page): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(ADMIN_EMAIL);
  await page.getByLabel('Senha').fill(ADMIN_PASSWORD);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test.describe('Auth & Authenticated Shell', () => {
  test.beforeEach(async ({ request }) => {
    await resetTestData(request);
  });

  test('redirects anonymous visitor to /login and shows pt-BR error on wrong password', async ({
    page,
  }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);

    await page.getByLabel('E-mail').fill(ADMIN_EMAIL);
    await page.getByLabel('Senha').fill('WrongPassword999!');
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page.locator('.alert-card[role="alert"]')).toContainText(
      'E-mail ou senha inválidos, ou usuário inativo.',
    );
    await expect(page).toHaveURL(/\/login$/);
  });

  test('logs in with seeded admin, shows header and status pill, and renders 3 live badges', async ({
    page,
    request,
  }) => {
    const token = await getAdminToken(request);
    const authHeaders = { Authorization: `Bearer ${token}` };

    const materialRes = await request.post(`${BACKEND_API_URL}/materials`, {
      headers: authHeaders,
      data: {
        name: 'PEBD Reciclado',
        category: 'Resina',
        unit: 'kg',
        minStock: 100,
      },
    });
    expect(materialRes.ok()).toBeTruthy();

    const expenseRes = await request.post(`${BACKEND_API_URL}/expenses`, {
      headers: authHeaders,
      data: {
        date: '2026-12-01',
        kind: 'OPERATIONAL',
        category: 'Energia',
        description: 'Conta de energia elétrica',
        amount: 850,
        isPaid: false,
        dueDate: '2026-12-20',
      },
    });
    expect(expenseRes.ok()).toBeTruthy();

    const saleRes = await request.post(`${BACKEND_API_URL}/sales`, {
      headers: authHeaders,
      data: {
        date: '2026-12-01',
        productName: 'Saco de Lixo 50L',
        unit: 'pct',
        quantity: 50,
        unitPrice: 18,
        discount: 0,
        customer: 'Mercado Central',
        isPaid: false,
        dueDate: '2026-12-25',
      },
    });
    expect(saleRes.ok()).toBeTruthy();

    await loginViaUi(page);

    const header = page.locator('header.top');
    await expect(header).toContainText(ADMIN_NAME);

    const statusPill = header.locator('.status-pill');
    await expect(statusPill).toHaveAttribute('data-state', 'ok');
    await expect(statusPill).toContainText('API conectada');

    const nav = page.getByRole('navigation', { name: 'Navegação principal' });

    const materialsLink = nav.getByRole('link', { name: /Estoque materiais/ });
    await expect(materialsLink.locator('.tab-badge.warn')).toHaveText('1');

    const salesLink = nav.getByRole('link', { name: /Vendas/ });
    await expect(salesLink.locator('.tab-badge.warn')).toHaveText('1');

    const cashflowLink = nav.getByRole('link', { name: /Caixa e contas/ });
    await expect(cashflowLink.locator('.tab-badge.neg')).toHaveText('1');
  });

  test('navigates across desktop and mobile (390x844) routes and revokes session on logout', async ({
    page,
  }) => {
    await loginViaUi(page);

    const nav = page.getByRole('navigation', { name: 'Navegação principal' });

    await nav.getByRole('link', { name: /Estoque materiais/ }).click();
    await expect(page).toHaveURL(/\/materials$/);
    await expect(
      nav.getByRole('link', { name: /Estoque materiais/ }),
    ).toHaveAttribute('aria-current', 'page');
    await expect(
      page.getByRole('heading', { name: 'Cadastrar material / insumo' }),
    ).toBeVisible();

    await nav.getByRole('link', { name: /Histórico/ }).click();
    await expect(page).toHaveURL(/\/audit-logs$/);
    await expect(
      nav.getByRole('link', { name: /Histórico/ }),
    ).toHaveAttribute('aria-current', 'page');

    await page.setViewportSize({ width: 390, height: 844 });
    const navToggle = page.locator('#nav-toggle');
    await expect(navToggle).toBeVisible();
    await expect(navToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(navToggle).toContainText('Histórico');

    await navToggle.click();
    await expect(navToggle).toHaveAttribute('aria-expanded', 'true');

    await nav.getByRole('link', { name: /Vendas/ }).click();
    await expect(page).toHaveURL(/\/sales$/);
    await expect(navToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(navToggle).toContainText('Vendas');

    await page.getByRole('button', { name: 'Sair' }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('redirects invalid factory_session cookie to /login?reason=expired with session expired alert', async ({
    page,
    context,
  }) => {
    await context.addCookies([
      {
        name: 'factory_session',
        value: 'invalid-expired-session-token',
        url: 'http://localhost:3100',
        httpOnly: true,
        sameSite: 'Lax',
      },
    ]);

    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login\?reason=expired$/);
    await expect(page.locator('.alert-card[role="alert"]')).toContainText(
      'Sua sessão expirou. Entre novamente.',
    );
  });
});
