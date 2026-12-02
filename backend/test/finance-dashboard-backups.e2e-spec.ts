import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, resetDatabaseAndSeedAdmin } from './setup-e2e';

describe('Finance, Payables, Lookups, Dashboard & Backups (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;

  beforeAll(async () => {
    const setup = await createTestApp();
    app = setup.app;
    prisma = setup.prisma;
  });

  beforeEach(async () => {
    await resetDatabaseAndSeedAdmin(prisma);
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@test.local', password: 'AdminPass123!' });
    token = login.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  it('manages expenses (clearing dueDate when paid), partner credits, and lookups', async () => {
    // Creating a paid expense forces dueDate = null
    const paidExpense = await request(app.getHttpServer())
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-12-01',
        kind: 'OPERATIONAL',
        category: 'Energy',
        description: 'Factory power bill',
        amount: 350,
        isPaid: true,
        dueDate: '2026-12-15',
      })
      .expect(201);
    expect(paidExpense.body.dueDate).toBeNull();

    // Creating an unpaid expense keeps dueDate, and toggle-paid clears it
    const unpaidExpense = await request(app.getHttpServer())
      .post('/api/v1/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-12-01',
        kind: 'INVESTMENT',
        category: 'Machinery',
        description: 'Extruder motor',
        amount: 1200,
        isPaid: false,
        dueDate: '2026-12-20',
      })
      .expect(201);
    expect(unpaidExpense.body.dueDate).toBe('2026-12-20');

    const toggled = await request(app.getHttpServer())
      .patch(`/api/v1/expenses/${unpaidExpense.body.id}/toggle-paid`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(toggled.body.isPaid).toBe(true);
    expect(toggled.body.dueDate).toBeNull();

    // Partner credits with periodTotal vs allTimeTotal
    await request(app.getHttpServer())
      .post('/api/v1/partner-credits')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-11-15',
        partnerName: 'Partner A',
        description: 'November capital',
        amount: 2000,
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/partner-credits')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-12-05',
        partnerName: 'Partner B',
        description: 'December capital',
        amount: 3000,
      })
      .expect(201);

    const creditsDec = await request(app.getHttpServer())
      .get('/api/v1/partner-credits?from=2026-12-01&to=2026-12-31')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(creditsDec.body.items).toHaveLength(1);
    expect(creditsDec.body.periodTotal).toBe(3000);
    expect(creditsDec.body.allTimeTotal).toBe(5000);

    // Lookups returns default + custom values
    const lookups = await request(app.getHttpServer())
      .get('/api/v1/lookups')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(lookups.body.partners).toEqual(['Partner A', 'Partner B']);
    expect(lookups.body.productionLines).toContain('Line 1');
    expect(lookups.body.productionLines).toContain('Line 2');
    expect(lookups.body.expenseCategories).toContain('Energy');
  });

  it('imports legacy v1 JSON, computes dashboard summary & payables, exports CSV/JSON, and resets operational data without logging out user', async () => {
    const legacyPayload = {
      materials: [
        {
          id: 'm1',
          name: 'PEBD',
          cat: 'Matéria-prima',
          unit: 'kg',
          min: 80,
          supplier: 'Fornecedor A',
        },
      ],
      entries: [
        {
          id: 'e1',
          date: '2026-11-30',
          mid: 'm1',
          qty: 100,
          unit: 4.5,
          extra: 20,
          supplier: 'Fornecedor A',
          paid: false,
          due: '2026-12-10',
        },
      ],
      consumptions: [
        {
          id: 'c1',
          date: '2026-11-30',
          mid: 'm1',
          qty: 20,
          area: 'Extrusão 01',
          cost: 94,
        },
      ],
      losses: [
        {
          id: 'l1',
          date: '2026-11-30',
          mid: 'm1',
          qty: 5,
          area: 'Corte',
          kind: 'reaproveitavel',
          reason: 'Aparas',
          cost: 23.5,
        },
      ],
      products: [{ id: 'p1', name: 'Sacola 40x50', unit: 'pct', goal: 150 }],
      productions: [
        {
          id: 'pr1',
          date: '2026-11-30',
          line: 'Linha 1',
          product: 'Sacola 40x50',
          unit: 'pct',
          area: 'Corte',
          qty: 160,
          goal: 150,
          note: 'OK',
        },
      ],
      sales: [
        {
          id: 's1',
          date: '2026-11-30',
          product: 'Sacola 40x50',
          unit: 'pct',
          qty: 80,
          unitPrice: 15,
          discount: 0,
          customer: 'Mercado X',
          paid: true,
          due: '',
        },
      ],
      expenses: [
        {
          id: 'x1',
          date: '2026-11-30',
          kind: 'operacional',
          cat: 'Energia',
          desc: 'Conta de luz',
          val: 200,
          paid: false,
          due: '2026-12-05',
        },
        {
          id: 'x2',
          date: '2026-11-30',
          kind: 'investimento',
          cat: 'Máquinas',
          desc: 'Troca de motor',
          val: 1200,
          paid: true,
          due: '',
        },
      ],
      partnerCredits: [
        {
          id: 'cr1',
          date: '2026-11-30',
          partner: 'Sócio 1',
          desc: 'Aporte inicial',
          val: 5000,
        },
      ],
    };

    // 1. Import legacy v1 JSON
    const importRes = await request(app.getHttpServer())
      .post('/api/v1/backups/import-json')
      .set('Authorization', `Bearer ${token}`)
      .send(legacyPayload)
      .expect(200);

    expect(importRes.body.imported).toBe(true);
    expect(importRes.body.counts.materials).toBe(1);
    expect(importRes.body.counts.expenses).toBe(2);

    // 2. Verify dashboard summary calculations
    // revenue = 80 * 15 = 1200
    // materialPurchasesSpend = 100 * 4.5 + 20 = 470
    // materialConsumptionCost = 94
    // materialLossCost = 23.5 (recyclable = 23.5, definitive = 0)
    // operationalExpenses = 200, investments = 1200
    // factorySpend = 94 + 23.5 + 200 = 317.5
    // operationalResult = 1200 - 317.5 = 882.5
    // partnerCreditsPeriod = 5000
    // netCashWithPartnerAndInvestments = 882.5 + 5000 - 1200 = 4682.5
    // payablesTotal = 470 (unpaid entry) + 200 (unpaid expense) = 670
    // stock = 100 - 20 - 5 = 75 <= minStock (80) -> triggers lowStockAlert
    const summaryRes = await request(app.getHttpServer())
      .get('/api/v1/dashboard/summary?from=2026-11-01&to=2026-11-30')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(summaryRes.body.revenue).toBe(1200);
    expect(summaryRes.body.materialPurchasesSpend).toBe(470);
    expect(summaryRes.body.materialConsumptionCost).toBe(94);
    expect(summaryRes.body.materialLossCost).toBe(23.5);
    expect(summaryRes.body.recyclableLossCost).toBe(23.5);
    expect(summaryRes.body.definitiveLossCost).toBe(0);
    expect(summaryRes.body.operationalExpenses).toBe(200);
    expect(summaryRes.body.investments).toBe(1200);
    expect(summaryRes.body.factorySpend).toBe(317.5);
    expect(summaryRes.body.operationalResult).toBe(882.5);
    expect(summaryRes.body.partnerCreditsPeriod).toBe(5000);
    expect(summaryRes.body.netCashWithPartnerAndInvestments).toBe(4682.5);
    expect(summaryRes.body.payablesTotal).toBe(670);
    expect(summaryRes.body.receivablesTotal).toBe(0);
    expect(summaryRes.body.lowStockAlerts).toHaveLength(1);
    expect(summaryRes.body.lowStockAlerts[0].stock).toBe(75);
    expect(summaryRes.body.charts.productionByLine).toEqual([{ label: 'Linha 1', value: 160 }]);
    expect(summaryRes.body.charts.salesByCustomer).toEqual([{ label: 'Mercado X', value: 1200 }]);

    // 3. Verify unified payables (ordered by dueDate ASC: 2026-12-05 expense, then 2026-12-10 entry)
    const payablesRes = await request(app.getHttpServer())
      .get('/api/v1/payables')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(payablesRes.body.totalPayable).toBe(670);
    expect(payablesRes.body.items).toHaveLength(2);
    expect(payablesRes.body.items[0]).toEqual(
      expect.objectContaining({
        sourceType: 'EXPENSE',
        dueDate: '2026-12-05',
        amount: 200,
      }),
    );
    expect(payablesRes.body.items[1]).toEqual(
      expect.objectContaining({
        sourceType: 'MATERIAL_ENTRY',
        dueDate: '2026-12-10',
        amount: 470,
      }),
    );

    // 4. Export CSV (BOM UTF-8 + semicolon separator) and Export JSON (v2)
    const csvRes = await request(app.getHttpServer())
      .get('/api/v1/backups/export-csv')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text.startsWith('\ufeffSection;Date;')).toBe(true);
    expect(csvRes.text).toContain('MATERIAL_ENTRY;2026-11-30;PEBD');
    expect(csvRes.text).toContain('PARTNER_CREDIT;2026-11-30;Sócio 1');

    const jsonRes = await request(app.getHttpServer())
      .get('/api/v1/backups/export-json')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(jsonRes.body.version).toBe('2.0');
    expect(jsonRes.body.materials).toHaveLength(1);
    expect(jsonRes.body.expenses).toHaveLength(2);

    // Reject import that would result in negative stock
    const badImport = await request(app.getHttpServer())
      .post('/api/v1/backups/import-json')
      .set('Authorization', `Bearer ${token}`)
      .send({
        materials: [{ id: 'm1', name: 'PEBD', unit: 'kg' }],
        entries: [{ date: '2026-12-01', mid: 'm1', qty: 10, unit: 5 }],
        consumptions: [{ date: '2026-12-01', mid: 'm1', qty: 25, area: 'Cut', cost: 125 }],
      })
      .expect(422);
    expect(badImport.body.code).toBe('NEGATIVE_STOCK_NOT_ALLOWED');

    // 5. Reject reset with invalid confirmation
    const badReset = await request(app.getHttpServer())
      .post('/api/v1/backups/reset')
      .set('Authorization', `Bearer ${token}`)
      .send({ confirm: 'WRONG' })
      .expect(400);
    expect(badReset.body.code).toBe('INVALID_CONFIRMATION');

    // Execute valid reset and verify operational tables are empty while admin session remains active
    await request(app.getHttpServer())
      .post('/api/v1/backups/reset')
      .set('Authorization', `Bearer ${token}`)
      .send({ confirm: 'RESET_ALL_DATA' })
      .expect(200);

    const meRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(meRes.body.user.email).toBe('admin@test.local');

    const emptySummary = await request(app.getHttpServer())
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(emptySummary.body.revenue).toBe(0);
    expect(emptySummary.body.payablesTotal).toBe(0);
    expect(emptySummary.body.inventoryCostValue).toBe(0);
  });
});
