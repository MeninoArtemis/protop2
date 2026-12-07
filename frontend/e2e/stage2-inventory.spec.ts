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

test.describe('Stage 2: Raw Materials & Transactional Inventory', () => {
  test.beforeEach(async ({ request }) => {
    await resetTestData(request);
  });

  test('runs full inventory lifecycle: guard -> material -> entry -> consumption -> stock block -> loss KPIs -> delete block', async ({
    page,
  }) => {
    await loginViaUi(page);

    const nav = page.getByRole('navigation', { name: 'Navegação principal' });

    // 1. Open /material-entries with no materials -> see EmptyMaterialsGuard -> navigate to /materials
    await nav.getByRole('link', { name: /Compras \/ Entradas/ }).click();
    await expect(page).toHaveURL(/\/material-entries$/);
    await expect(page.locator('.card.empty')).toContainText(
      'Cadastre um material primeiro na aba',
    );
    await page.getByRole('link', { name: 'Ir para Estoque materiais' }).click();
    await expect(page).toHaveURL(/\/materials$/);

    // 2. Navigate to /materials/new and register PEBD (minStock: 50)
    await page.getByRole('link', { name: /Novo material/ }).click();
    await expect(page).toHaveURL(/\/materials\/new$/);

    await page.getByLabel('Nome do material', { exact: true }).fill('PEBD');
    await page.getByLabel('Categoria', { exact: true }).fill('Resina');
    await page.getByLabel('Estoque mínimo', { exact: true }).fill('50');
    await page.getByLabel('Fornecedor principal', { exact: true }).fill('Braskem');
    await page.getByRole('button', { name: 'Salvar material' }).click();

    await expect(page.getByText('Material cadastrado com sucesso!')).toBeVisible();

    const materialsLink = nav.getByRole('link', { name: /Estoque materiais/ });
    const cashflowLink = nav.getByRole('link', { name: /Caixa e contas/ });
    await materialsLink.click();
    await expect(page).toHaveURL(/\/materials$/);

    const pebdRow = page.locator('tbody tr', { hasText: 'PEBD' });
    await expect(pebdRow).toBeVisible();
    await expect(pebdRow).toContainText('Baixo');
    await expect(materialsLink.locator('.tab-badge.warn')).toHaveText('1');

    // 3. Register entry of 100 kg @ R$ 4,50 + R$ 20,00 extra cost, unpaid (A pagar)
    await nav.getByRole('link', { name: /Compras \/ Entradas/ }).click();
    await expect(page).toHaveURL(/\/material-entries$/);

    await page.getByLabel('Quantidade', { exact: true }).fill('100');
    await page.getByLabel('Valor unitário (R$)', { exact: true }).fill('4.5');
    await page.getByLabel('Frete / extras (R$)', { exact: true }).fill('20');
    await page.getByLabel('Pago?', { exact: true }).selectOption('0');

    const entryPreview = page.getByRole('status');
    await expect(entryPreview).toContainText('R$ 470,00');
    await expect(entryPreview).toContainText('R$ 4,70/kg');

    await page.getByRole('button', { name: 'Registrar entrada' }).click();

    const entryRow = page.locator('tbody tr', { hasText: 'PEBD' });
    await expect(entryRow).toBeVisible();
    await expect(entryRow).toContainText('100');
    await expect(entryRow).toContainText('R$ 470,00');
    await expect(entryRow).toContainText('A pagar');

    // Verify payables badge = 1 and low-stock badge cleared
    await expect(cashflowLink.locator('.tab-badge.neg')).toHaveText('1');
    await expect(materialsLink.locator('.tab-badge')).toHaveCount(0);

    // Verify average cost R$ 4,70 on /materials
    await materialsLink.click();
    await expect(page).toHaveURL(/\/materials$/);
    await expect(pebdRow).toContainText('100 kg');
    await expect(pebdRow).toContainText('R$ 4,70');
    await expect(pebdRow).toContainText('OK');

    // 4. Consume 60 kg in /material-consumptions -> stock drops to 40 kg (< 50), triggering badge 1
    await nav.getByRole('link', { name: 'Consumo', exact: true }).click();
    await expect(page).toHaveURL(/\/material-consumptions$/);

    await page.getByLabel('Quantidade consumida', { exact: true }).fill('60');
    await page.getByLabel('Setor / Linha', { exact: true }).fill('Extrusão 01');

    const consumptionPreview = page.getByRole('status');
    await expect(consumptionPreview).toContainText('R$ 4,70/kg');
    await expect(consumptionPreview).toContainText('R$ 282,00');
    await expect(consumptionPreview).toContainText('40 kg');

    await page.getByRole('button', { name: 'Registrar consumo' }).click();

    const consumptionRow = page.locator('tbody tr', { hasText: 'PEBD' });
    await expect(consumptionRow).toBeVisible();
    await expect(consumptionRow).toContainText('Extrusão 01');
    await expect(consumptionRow).toContainText('60');
    await expect(consumptionRow).toContainText('R$ 282,00');

    await expect(materialsLink.locator('.tab-badge.warn')).toHaveText('1');

    // 5. Try to consume 50 kg (> 40 available) and verify insufficient stock block
    await page.getByLabel('Quantidade consumida', { exact: true }).fill('50');
    await expect(consumptionPreview).toContainText('-10 kg');
    await expect(consumptionPreview.locator('strong.neg')).toBeVisible();

    await page.getByRole('button', { name: 'Registrar consumo' }).click();
    await expect(page.locator('.msg[role="alert"]')).toContainText(
      'Saldo insuficiente no estoque (disponível: 40).',
    );

    // 6. Register 5 kg recyclable loss in /material-losses and verify KPI cards
    await nav.getByRole('link', { name: /Aparas e perdas/ }).click();
    await expect(page).toHaveURL(/\/material-losses$/);

    await page.getByLabel('Quantidade', { exact: true }).fill('5');
    await page.getByLabel('Setor / Linha', { exact: true }).fill('Extrusão 01');
    await page.getByLabel('Motivo', { exact: true }).fill('Apara de partida');

    const lossPreview = page.getByRole('status');
    await expect(lossPreview).toContainText('Valor em apara reaproveitável');
    await expect(lossPreview).toContainText('R$ 23,50');

    await page.getByRole('button', { name: 'Registrar perda' }).click();

    const lossRow = page.locator('tbody tr', { hasText: 'PEBD' });
    await expect(lossRow).toBeVisible();
    await expect(lossRow).toContainText('Reaproveitável');
    await expect(lossRow).toContainText('R$ 23,50');
    await expect(lossRow).toContainText('Apara de partida');

    const kpiCards = page.locator('.kpi-grid .kpi');
    await expect(kpiCards).toHaveCount(3);
    await expect(kpiCards.nth(0)).toContainText('Total aparas e perdas (período)');
    await expect(kpiCards.nth(0)).toContainText('R$ 23,50');
    await expect(kpiCards.nth(0)).toContainText('1 registro');
    await expect(kpiCards.nth(1)).toContainText('Aparas reaproveitáveis');
    await expect(kpiCards.nth(1)).toContainText('R$ 23,50');
    await expect(kpiCards.nth(1)).toContainText('5 kg/un para reprocessamento');
    await expect(kpiCards.nth(2)).toContainText('Perda definitiva');
    await expect(kpiCards.nth(2)).toContainText('R$ 0,00');

    // 7. Try to delete PEBD in /materials -> verify movement-lock error message
    await materialsLink.click();
    await expect(page).toHaveURL(/\/materials$/);
    await expect(pebdRow).toContainText('35 kg');

    await pebdRow.getByRole('button', { name: 'Excluir' }).click();

    const deleteDialog = page.getByRole('dialog');
    await expect(deleteDialog).toBeVisible();
    await deleteDialog.getByRole('button', { name: 'Excluir' }).click();

    await expect(deleteDialog.getByRole('alert')).toContainText(
      'Não é possível excluir este material pois já existem movimentações vinculadas.',
    );
    await deleteDialog.getByRole('button', { name: 'Cancelar' }).click();
    await expect(deleteDialog).toBeHidden();
    await expect(pebdRow).toBeVisible();
  });
});
