import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, resetDatabaseAndSeedAdmin } from './setup-e2e';

describe('Products, Production & Sales (E2E)', () => {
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

  it('tracks finished stock, cascades product rename, computes unit costs, and validates sale discounts', async () => {
    const prodRes = await request(app.getHttpServer())
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Trash Bag 50L', unit: 'pct', defaultGoal: 200 })
      .expect(201);

    // Reject duplicate product name (case-insensitive)
    const dupProd = await request(app.getHttpServer())
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'trash bag 50l', unit: 'pct' })
      .expect(409);
    expect(dupProd.body.code).toBe('PRODUCT_ALREADY_EXISTS');

    // Buy raw material and consume R$ 500 in Cutting 01 to test unit-costs
    const matRes = await request(app.getHttpServer())
      .post('/api/v1/materials')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'LDPE Film', unit: 'kg' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/material-entries')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-12-01', materialId: matRes.body.id, quantity: 100, unitCost: 5, isPaid: true })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/material-consumptions')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-12-01', materialId: matRes.body.id, quantity: 100, area: 'cutting 01' })
      .expect(201);

    const productionRes = await request(app.getHttpServer())
      .post('/api/v1/productions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-12-01',
        line: 'Line 1',
        productName: 'Trash Bag 50L',
        unit: 'pct',
        area: 'Cutting 01',
        quantity: 250,
        goal: 200,
      })
      .expect(201);

    expect(productionRes.body.productId).toBe(prodRes.body.id);
    expect(productionRes.body.goalAttainmentPct).toBe(125);

    // Verify GET /productions/unit-costs (500 / 250 = 2.00 per pct)
    const unitCostsRes = await request(app.getHttpServer())
      .get('/api/v1/productions/unit-costs?from=2026-12-01&to=2026-12-31')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(unitCostsRes.body).toEqual([
      expect.objectContaining({
        area: 'Cutting 01',
        producedQuantity: 250,
        unit: 'pct',
        materialCost: 500,
        costPerUnit: 2,
      }),
    ]);

    // Reject discount greater than gross sale total
    const badSale = await request(app.getHttpServer())
      .post('/api/v1/sales')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-12-01',
        productName: 'Trash Bag 50L',
        unit: 'pct',
        quantity: 10,
        unitPrice: 20,
        discount: 250,
        isPaid: true,
      })
      .expect(422);
    expect(badSale.body.code).toBe('DISCOUNT_EXCEEDS_GROSS_TOTAL');

    // Valid unpaid sale of 100 pct
    const saleRes = await request(app.getHttpServer())
      .post('/api/v1/sales')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-12-01',
        productName: 'Trash Bag 50L',
        unit: 'pct',
        quantity: 100,
        unitPrice: 20,
        discount: 50,
        customer: 'Supermarket ABC',
        isPaid: false,
        dueDate: '2026-12-20',
      })
      .expect(201);

    expect(saleRes.body.totalAmount).toBe(1950);
    expect(saleRes.body.productId).toBe(prodRes.body.id);

    // Rename product in catalog and verify cascade on finished-stock and sales
    await request(app.getHttpServer())
      .patch(`/api/v1/products/${prodRes.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Reinforced Trash Bag 50L' })
      .expect(200);

    const stockRes = await request(app.getHttpServer())
      .get('/api/v1/productions/finished-stock')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(stockRes.body).toEqual([
      expect.objectContaining({
        productName: 'Reinforced Trash Bag 50L',
        producedQuantity: 250,
        soldQuantity: 100,
        stockQuantity: 150,
        status: 'AVAILABLE',
      }),
    ]);

    const salesList = await request(app.getHttpServer())
      .get('/api/v1/sales')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(salesList.body[0].productName).toBe('Reinforced Trash Bag 50L');

    // Toggle sale to paid -> dueDate becomes null
    const paidRes = await request(app.getHttpServer())
      .patch(`/api/v1/sales/${saleRes.body.id}/toggle-paid`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(paidRes.body.isPaid).toBe(true);
    expect(paidRes.body.dueDate).toBeNull();

    // Delete product from catalog -> historical production & sale remain intact
    await request(app.getHttpServer())
      .delete(`/api/v1/products/${prodRes.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const stockAfterDelete = await request(app.getHttpServer())
      .get('/api/v1/productions/finished-stock')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(stockAfterDelete.body[0].stockQuantity).toBe(150);
  });
});
