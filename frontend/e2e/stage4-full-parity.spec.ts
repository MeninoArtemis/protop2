import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

const BACKEND_API_URL = 'http://localhost:3101/api/v1';
const ADMIN_EMAIL = 'admin@factory.local';
const ADMIN_PASSWORD = 'ChangeMe123!';

function getTodayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildParitySnapshot(today: string) {
  return {
    version: '2.0',
    materials: [
      {
        id: '11111111-1111-4111-8111-111111111111',
        name: 'PP Virgem',
        category: 'Resina',
        unit: 'kg',
        minStock: 100,
        supplier: 'Braskem',
      },
    ],
    entries: [
      {
        id: '22222222-2222-4222-8222-222222222221',
        date: today,
        materialId: '11111111-1111-4111-8111-111111111111',
        quantity: 100,
        unitCost: 10,
        extraCost: 0,
        supplier: 'Braskem',
        isPaid: true,
        dueDate: null,
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        date: today,
        materialId: '11111111-1111-4111-8111-111111111111',
        quantity: 50,
        unitCost: 10,
        extraCost: 0,
        supplier: 'Braskem',
        isPaid: false,
        dueDate: '2025-01-10',
      },
    ],
    consumptions: [
      {
        id: '33333333-3333-4333-8333-333333333331',
        date: today,
        materialId: '11111111-1111-4111-8111-111111111111',
        quantity: 60,
        area: 'Extrusão',
        totalCost: 600,
      },
    ],
    losses: [
      {
        id: '44444444-4444-4444-8444-444444444441',
        date: today,
        materialId: '11111111-1111-4111-8111-111111111111',
        quantity: 10,
        area: 'Extrusão',
        kind: 'RECYCLABLE',
        reason: 'Setup',
        totalCost: 100,
      },
      {
        id: '44444444-4444-4444-8444-444444444442',
        date: today,
        materialId: '11111111-1111-4111-8111-111111111111',
        quantity: 20,
        area: 'Extrusão',
        kind: 'DEFINITIVE',
        reason: 'Queima',
        totalCost: 200,
      },
    ],
    products: [
      {
        id: '55555555-5555-4555-8555-555555555551',
        name: 'Bobina 30cm',
        unit: 'kg',
        defaultGoal: 100,
      },
    ],
    productions: [
      {
        id: '66666666-6666-4666-8666-666666666661',
        date: today,
        line: 'Linha 1',
        productId: '55555555-5555-4555-8555-555555555551',
        productName: 'Bobina 30cm',
        unit: 'kg',
        area: 'Extrusão',
        quantity: 120,
        goal: 100,
        notes: 'Turno manhã',
      },
    ],
    sales: [
      {
        id: '77777777-7777-4777-8777-777777777771',
        date: today,
        productId: '55555555-5555-4555-8555-555555555551',
        productName: 'Bobina 30cm',
        unit: 'kg',
        quantity: 80,
        unitPrice: 50,
        discount: 0,
        customer: 'Cliente Alpha',
        isPaid: true,
        dueDate: null,
        notes: null,
      },
      {
        id: '77777777-7777-4777-8777-777777777772',
        date: today,
        productId: '55555555-5555-4555-8555-555555555551',
        productName: 'Bobina 30cm',
        unit: 'kg',
        quantity: 20,
        unitPrice: 50,
        discount: 100,
        customer: 'Cliente Beta',
        isPaid: false,
        dueDate: '2025-01-10',
        notes: null,
      },
    ],
    expenses: [
      {
        id: '88888888-8888-4888-8888-888888888881',
        date: today,
        kind: 'OPERATIONAL',
        category: 'Energia (Fábrica)',
        description: 'Conta de luz',
        amount: 500,
        isPaid: true,
        dueDate: null,
      },
      {
        id: '88888888-8888-4888-8888-888888888882',
        date: today,
        kind: 'OPERATIONAL',
        category: 'Manutenção',
        description: 'Reparo motor',
        amount: 300,
        isPaid: false,
        dueDate: '2025-01-10',
      },
      {
        id: '88888888-8888-4888-8888-888888888883',
        date: today,
        kind: 'INVESTMENT',
        category: 'Equipamentos / Máquinas',
        description: 'Nova extrusora',
        amount: 1000,
        isPaid: true,
        dueDate: null,
      },
    ],
    partnerCredits: [
      {
        id: '99999999-9999-4999-8999-999999999991',
        date: today,
        partnerName: 'Sócio A',
        description: 'Aporte capital',
        amount: 2000,
      },
    ],
  };
}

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

test.describe('Stage 4: Full Parity (Backups, Dashboard, Finance, Cashflow & Audit)', () => {
  test.beforeEach(async ({ request }) => {
    await resetTestData(request);
  });

  test('imports snapshot, validates 12 KPIs + alerts + rankings, settles cashflow, checks audit logs, exports CSV/JSON, and resets data', async ({
    page,
  }) => {
    await loginViaUi(page);

    const nav = page.getByRole('navigation', { name: 'Navegação principal' });
    const dashboardLink = nav.getByRole('link', { name: 'Painel', exact: true });
    const salesLink = nav.getByRole('link', { name: /Vendas/ });
    const cashflowLink = nav.getByRole('link', { name: /Caixa e contas/ });
    const backupsLink = nav.getByRole('link', {
      name: 'Planilha e backup',
      exact: true,
    });
    const auditLink = nav.getByRole('link', { name: 'Histórico', exact: true });

    // Accept confirm/alert dialogs automatically throughout the parity flow
    page.on('dialog', async (dialog) => {
      await dialog.accept();
    });

    // 1. Import complete operational snapshot via /backups
    await backupsLink.click();
    await expect(page).toHaveURL(/\/backups$/);

    const snapshot = buildParitySnapshot(getTodayIso());
    await page.locator('#imp-json').setInputFiles({
      name: 'banco-fabrica.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(snapshot), 'utf-8'),
    });

    await expect(page.locator('#import-status')).toContainText(
      'Backup importado com sucesso.',
    );

    // 2. Navigate to /dashboard and verify all 12 KPIs, 2 alerts, and 8 rankings
    await dashboardLink.click();
    await expect(page).toHaveURL(/\/dashboard$/);

    const kpis = page.locator('.kpi-grid .kpi');
    await expect(kpis).toHaveCount(12);
    await expect(kpis.nth(0)).toContainText('R$ 4.900,00'); // Faturamento
    await expect(kpis.nth(1)).toContainText('R$ 1.700,00'); // Gasto da fábrica
    await expect(kpis.nth(2)).toContainText('R$ 3.200,00'); // Resultado operacional
    await expect(kpis.nth(3)).toContainText('R$ 2.000,00'); // Crédito de sócio
    await expect(kpis.nth(4)).toContainText('R$ 900,00'); // Contas a receber
    await expect(kpis.nth(5)).toContainText('R$ 600,00'); // Consumo de material
    await expect(kpis.nth(6)).toContainText('R$ 300,00'); // Aparas e perdas
    await expect(kpis.nth(7)).toContainText('R$ 800,00'); // Gastos operacionais
    await expect(kpis.nth(8)).toContainText('R$ 1.000,00'); // Investimentos
    await expect(kpis.nth(9)).toContainText('R$ 1.500,00'); // Compras de material
    await expect(kpis.nth(10)).toContainText('R$ 600,00'); // Saldo em estoque
    await expect(kpis.nth(11)).toContainText('R$ 800,00'); // Contas a pagar

    // Alerts
    await expect(page.getByText('Material abaixo do mínimo')).toBeVisible();
    await expect(page.getByText('PP Virgem')).toBeVisible();
    await expect(
      page.getByText('Há cobranças ou pagamentos vencidos'),
    ).toBeVisible();

    // 8 Rankings including goal attainment
    const rankingCards = page.locator('.cols .card');
    await expect(rankingCards).toHaveCount(8);
    await expect(rankingCards.nth(7)).toContainText(
      'Atingimento de metas por produto',
    );
    await expect(rankingCards.nth(7)).toContainText('Bobina 30cm (kg)');
    await expect(rankingCards.nth(7)).toContainText('120%');

    // 3. Open /cashflow via alert CTA, check badges, and settle a payable + receivable
    await expect(salesLink.locator('.tab-badge.warn')).toHaveText('1');
    await expect(cashflowLink.locator('.tab-badge.neg')).toHaveText('2');

    await page.getByRole('link', { name: 'Abrir fluxo de caixa' }).click();
    await expect(page).toHaveURL(/\/cashflow$/);

    // Select "Tudo" period so overdue 2025-01-10 items are visible in the period filter
    await page.getByRole('button', { name: 'Tudo', exact: true }).first().click();

    const expenseRow = page.locator('tbody tr', { hasText: 'Reparo motor' });
    await expect(expenseRow).toBeVisible();
    await expenseRow.getByRole('button', { name: 'Marcar pago' }).click();
    await expect(expenseRow).toHaveCount(0);
    await expect(cashflowLink.locator('.tab-badge.neg')).toHaveText('1');

    const saleRow = page.locator('tbody tr', { hasText: 'Cliente Beta' });
    await expect(saleRow).toBeVisible();
    await saleRow.getByRole('button', { name: 'Marcar recebido' }).click();
    await expect(saleRow).toHaveCount(0);
    await expect(salesLink.locator('.tab-badge.warn')).toHaveCount(0);

    // 4. Verify /audit-logs recorded the backup import and payment settlements
    await auditLink.click();
    await expect(page).toHaveURL(/\/audit-logs$/);
    await expect(
      page.locator('.audit-row', { hasText: 'Pagamento atualizado' }).first(),
    ).toBeVisible();
    await expect(
      page.locator('.audit-row', { hasText: 'Importação de backup' }).first(),
    ).toBeVisible();

    // 5. Return to /backups, test CSV/JSON downloads and full data reset
    await backupsLink.click();
    await expect(page).toHaveURL(/\/backups$/);

    const [csvDownload] = await Promise.all([
      page.waitForEvent('download'),
      page
        .getByRole('button', { name: /Exportar planilha \(CSV \/ Excel\)/ })
        .click(),
    ]);
    expect(csvDownload.suggestedFilename()).toMatch(
      /^gastos-fabrica-\d{4}-\d{2}-\d{2}\.csv$/,
    );

    const [jsonDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Exportar backup (JSON)' }).click(),
    ]);
    expect(jsonDownload.suggestedFilename()).toMatch(
      /^backup-fabrica-\d{4}-\d{2}-\d{2}\.json$/,
    );

    // Reset all operational data (double confirm accepted by dialog listener)
    await page.getByRole('button', { name: 'Apagar todos os dados' }).click();
    await expect(page.locator('#import-status')).toContainText(
      'Todos os dados operacionais foram apagados.',
    );

    // Confirm KPIs are zeroed and user remains authenticated on /dashboard
    await dashboardLink.click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(kpis.nth(0)).toContainText('R$ 0,00');
    await expect(kpis.nth(1)).toContainText('R$ 0,00');
    await expect(kpis.nth(10)).toContainText('R$ 0,00');
    await expect(kpis.nth(11)).toContainText('R$ 0,00');
  });
});
