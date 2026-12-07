import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

const BACKEND_API_URL = 'http://localhost:3101/api/v1';
const ADMIN_EMAIL = 'admin@factory.local';
const ADMIN_PASSWORD = 'ChangeMe123!';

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

test.describe('Stage 3: Production, Product Catalog & Sales', () => {
  test.beforeEach(async ({ request }) => {
    await resetTestData(request);
  });

  test('runs full commercial lifecycle: catalog -> production -> finished stock -> sale -> toggle paid -> rename cascade', async ({
    page,
  }) => {
    await loginViaUi(page);

    const nav = page.getByRole('navigation', { name: 'Navegação principal' });
    const productionsLink = nav.getByRole('link', { name: 'Produção', exact: true });
    const salesLink = nav.getByRole('link', { name: /Vendas/ });

    // 1. Navigate to /productions and register product "Sacola 40x50" (pct, goal 150)
    await productionsLink.click();
    await expect(page).toHaveURL(/\/productions$/);

    const productForm = page.locator('form', { hasText: 'Cadastrar produto' });
    await productForm.getByLabel('Nome do produto', { exact: true }).fill('Sacola 40x50');
    await productForm.getByLabel('Unidade', { exact: true }).fill('pct');
    await productForm.getByLabel('Meta padrão (opcional)', { exact: true }).fill('150');
    await productForm.getByRole('button', { name: 'Salvar produto' }).click();

    const catalogRow = page.locator('tbody tr', { hasText: 'Sacola 40x50' }).last();
    await expect(catalogRow).toBeVisible();
    await expect(catalogRow).toContainText('pct');
    await expect(catalogRow).toContainText('150');

    // 2. Register production batch of 160 pct on Linha 1 (verify auto-filled goal 150 and 107% attainment)
    const productionForm = page.locator('form', { hasText: 'Registrar produção' });
    await productionForm.getByLabel('Produto', { exact: true }).fill('Sacola 40x50');
    await expect(
      productionForm.getByLabel('Meta (opcional)', { exact: true }),
    ).toHaveValue('150');

    await productionForm.getByLabel('Setor / Máquina', { exact: true }).fill('Extrusão 01');
    await productionForm.getByLabel('Quantidade produzida', { exact: true }).fill('160');

    const prodPreview = productionForm.getByRole('status');
    await expect(prodPreview).toContainText('107%');
    await expect(prodPreview).toContainText('+10 pct');

    await productionForm.getByRole('button', { name: 'Registrar produção' }).click();

    const kpiCards = page.locator('.kpi-grid .kpi');
    await expect(kpiCards.nth(0)).toContainText('160 pct');
    await expect(kpiCards.nth(1)).toContainText('160 pct');
    await expect(kpiCards.nth(5)).toContainText('107%');

    // 3. Verify Finished Stock table: 160 pct (Disponível)
    const finishedStockRegion = page.getByRole('region', {
      name: 'Saldo de produto acabado',
    });
    const finishedRow = finishedStockRegion.locator('tbody tr', {
      hasText: 'Sacola 40x50',
    });
    await expect(finishedRow).toBeVisible();
    await expect(finishedRow).toContainText('160 pct');
    await expect(finishedRow).toContainText('Disponível');

    // 4. Navigate to /sales and register 60 pct @ R$ 15,00 - R$ 50,00 discount (A receber)
    await salesLink.click();
    await expect(page).toHaveURL(/\/sales$/);

    const saleForm = page.locator('form', { hasText: 'Registrar venda' });
    await saleForm.getByLabel('Produto', { exact: true }).fill('Sacola 40x50');
    await saleForm.getByLabel('Quantidade', { exact: true }).fill('60');
    await saleForm.getByLabel('Preço unitário (R$)', { exact: true }).fill('15');
    await saleForm.getByLabel('Desconto (R$)', { exact: true }).fill('50');
    await saleForm.getByLabel('Cliente', { exact: true }).fill('Mercado Central');
    await saleForm.getByLabel('Situação', { exact: true }).selectOption('0');

    const salePreview = saleForm.getByRole('status');
    await expect(salePreview).toContainText('R$ 850,00');
    await expect(salePreview).toContainText('160 pct');

    await saleForm.getByRole('button', { name: 'Registrar venda' }).click();

    const saleRow = page.locator('tbody tr', { hasText: 'Sacola 40x50' });
    await expect(saleRow).toBeVisible();
    await expect(saleRow).toContainText('R$ 850,00');
    await expect(saleRow).toContainText('A receber');

    // Verify Sales nav badge = 1
    await expect(salesLink.locator('.tab-badge.warn')).toHaveText('1');

    // Verify Finished Stock dropped to 100 pct
    await productionsLink.click();
    await expect(page).toHaveURL(/\/productions$/);
    await expect(
      page
        .getByRole('region', { name: 'Saldo de produto acabado' })
        .locator('tbody tr', { hasText: 'Sacola 40x50' }),
    ).toContainText('100 pct');

    // 5. Return to /sales and click "Receber" -> badge clears and status becomes "Recebido"
    await salesLink.click();
    await expect(page).toHaveURL(/\/sales$/);
    await page
      .locator('tbody tr', { hasText: 'Sacola 40x50' })
      .getByRole('button', { name: 'Receber' })
      .click();

    await expect(
      page.locator('tbody tr', { hasText: 'Sacola 40x50' }),
    ).toContainText('Recebido');
    await expect(salesLink.locator('.tab-badge')).toHaveCount(0);

    // 6. Rename product to "Sacola 40x50 Reforçada" and verify cascade in productions & sales
    await productionsLink.click();
    await expect(page).toHaveURL(/\/productions$/);

    const catalogTable = page.locator('.card.tw.tw-cards').last();
    await catalogTable
      .locator('tbody tr', { hasText: 'Sacola 40x50' })
      .getByRole('button', { name: 'Editar' })
      .click();

    const editProductForm = page.locator('form', { hasText: 'Editar produto' });
    await editProductForm
      .getByLabel('Nome do produto', { exact: true })
      .fill('Sacola 40x50 Reforçada');
    await editProductForm.getByRole('button', { name: 'Salvar alterações' }).click();

    // Confirm cascade on /productions table and finished stock
    await expect(
      page.locator('.card.tw.tw-cards').first().locator('tbody tr', {
        hasText: 'Sacola 40x50 Reforçada',
      }),
    ).toBeVisible();
    await expect(
      page
        .getByRole('region', { name: 'Saldo de produto acabado' })
        .locator('tbody tr', { hasText: 'Sacola 40x50 Reforçada' }),
    ).toBeVisible();

    // Confirm cascade on /sales table
    await salesLink.click();
    await expect(page).toHaveURL(/\/sales$/);
    await expect(
      page.locator('tbody tr', { hasText: 'Sacola 40x50 Reforçada' }),
    ).toBeVisible();
  });
});
