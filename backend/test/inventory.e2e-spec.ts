import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, resetDatabaseAndSeedAdmin } from './setup-e2e';

describe('Materials & Transactional Inventory (E2E)', () => {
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

  it('tracks weighted average cost, blocks over-consumption, and blocks deleting entries that cause negative stock', async () => {
    const matRes = await request(app.getHttpServer())
      .post('/api/v1/materials')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Recycled LDPE', category: 'Raw Material', unit: 'kg', minStock: 25 })
      .expect(201);

    const materialId = matRes.body.id;

    // Buy 100 kg @ R$ 5.00 + R$ 50.00 freight => total R$ 550.00 (avg R$ 5.50/kg)
    const entryRes = await request(app.getHttpServer())
      .post('/api/v1/material-entries')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-12-01',
        materialId,
        quantity: 100,
        unitCost: 5,
        extraCost: 50,
        supplier: 'EcoPlast',
        isPaid: false,
        dueDate: '2026-12-15',
      })
      .expect(201);

    expect(entryRes.body.totalAmount).toBe(550);
    expect(entryRes.body.isPaid).toBe(false);
    expect(entryRes.body.dueDate).toBe('2026-12-15');

    // Toggle paid -> clears dueDate
    const paidRes = await request(app.getHttpServer())
      .patch(`/api/v1/material-entries/${entryRes.body.id}/toggle-paid`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(paidRes.body.isPaid).toBe(true);
    expect(paidRes.body.dueDate).toBeNull();

    // Consume 70 kg => snapshot cost = 70 * 5.50 = 385.00; remaining stock = 30 kg
    const consRes = await request(app.getHttpServer())
      .post('/api/v1/material-consumptions')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-12-01', materialId, quantity: 70, area: 'Extrusion 01' })
      .expect(201);

    expect(consRes.body.totalCost).toBe(385);

    // Register 10 kg recyclable loss => remaining stock = 20 kg (now <= minStock 25)
    const lossRes = await request(app.getHttpServer())
      .post('/api/v1/material-losses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-12-01',
        materialId,
        quantity: 10,
        area: 'Cutting',
        kind: 'RECYCLABLE',
        reason: 'Edge trimmings',
      })
      .expect(201);

    expect(lossRes.body.totalCost).toBe(55);

    // Verify GET /material-losses summary
    const lossesList = await request(app.getHttpServer())
      .get('/api/v1/material-losses?from=2026-12-01&to=2026-12-31')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(lossesList.body.items).toHaveLength(1);
    expect(lossesList.body.summary).toEqual({
      recyclableCost: 55,
      definitiveCost: 0,
      totalCost: 55,
    });

    // Attempt to consume 25 kg when only 20 kg remain -> 422 INSUFFICIENT_MATERIAL_STOCK
    const overConsume = await request(app.getHttpServer())
      .post('/api/v1/material-consumptions')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-12-01', materialId, quantity: 25, area: 'Extrusion 01' })
      .expect(422);
    expect(overConsume.body.code).toBe('INSUFFICIENT_MATERIAL_STOCK');

    // Attempt to edit the 100 kg entry down to 75 kg while 80 kg are used/lost -> 422 NEGATIVE_STOCK_NOT_ALLOWED
    const badEdit = await request(app.getHttpServer())
      .patch(`/api/v1/material-entries/${entryRes.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ quantity: 75 })
      .expect(422);
    expect(badEdit.body.code).toBe('NEGATIVE_STOCK_NOT_ALLOWED');

    // Attempt to delete the 100 kg purchase entry while 80 kg are used/lost -> 422 NEGATIVE_STOCK_NOT_ALLOWED
    const badDelete = await request(app.getHttpServer())
      .delete(`/api/v1/material-entries/${entryRes.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(422);
    expect(badDelete.body.code).toBe('NEGATIVE_STOCK_NOT_ALLOWED');

    // Attempt to delete material with movements -> 409 MATERIAL_HAS_MOVEMENTS
    const matDelete = await request(app.getHttpServer())
      .delete(`/api/v1/materials/${materialId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(409);
    expect(matDelete.body.code).toBe('MATERIAL_HAS_MOVEMENTS');

    // Verify GET /materials returns enriched low-stock status
    const listRes = await request(app.getHttpServer())
      .get('/api/v1/materials')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(listRes.body[0].stock).toBe(20);
    expect(listRes.body[0].averageCost).toBe(5.5);
    expect(listRes.body[0].stockValue).toBe(110);
    expect(listRes.body[0].isLowStock).toBe(true);
  });

  it('preserves frozen totalCost when updating non-quantity fields and recalculates when quantity changes', async () => {
    const matRes = await request(app.getHttpServer())
      .post('/api/v1/materials')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'HDPE Pellet', unit: 'kg' })
      .expect(201);
    const materialId = matRes.body.id;

    // First purchase: 50 kg @ R$ 4.00 => avg R$ 4.00/kg
    await request(app.getHttpServer())
      .post('/api/v1/material-entries')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-12-01', materialId, quantity: 50, unitCost: 4, isPaid: true })
      .expect(201);

    // Consume 20 kg => frozen totalCost = 80.00
    const consRes = await request(app.getHttpServer())
      .post('/api/v1/material-consumptions')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-12-01', materialId, quantity: 20, area: 'Extrusion 01' })
      .expect(201);
    expect(consRes.body.totalCost).toBe(80);

    // Second purchase: 50 kg @ R$ 6.00 => new weighted avg = (200 + 300) / 100 = R$ 5.00/kg
    await request(app.getHttpServer())
      .post('/api/v1/material-entries')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-12-02', materialId, quantity: 50, unitCost: 6, isPaid: true })
      .expect(201);

    // Edit only area -> totalCost must stay 80.00
    const areaUpdate = await request(app.getHttpServer())
      .patch(`/api/v1/material-consumptions/${consRes.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ area: 'Extrusion 02' })
      .expect(200);
    expect(areaUpdate.body.totalCost).toBe(80);

    // Edit quantity to 30 kg -> totalCost recalculates with new avg (30 * 5.00 = 150.00)
    const qtyUpdate = await request(app.getHttpServer())
      .patch(`/api/v1/material-consumptions/${consRes.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ quantity: 30 })
      .expect(200);
    expect(qtyUpdate.body.totalCost).toBe(150);
  });
});
