import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, resetDatabaseAndSeedAdmin } from './setup-e2e';

describe('Auth & Users (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const setup = await createTestApp();
    app = setup.app;
    prisma = setup.prisma;
  });

  beforeEach(async () => {
    await resetDatabaseAndSeedAdmin(prisma);
  });

  afterAll(async () => {
    await app.close();
  });

  it('allows public healthcheck and blocks protected routes without token', async () => {
    await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    const res = await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
    expect(res.body.code).toBe('MISSING_TOKEN');
  });

  it('logs in with 1h expiration, validates /auth/me, and invalidates on logout', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@test.local', password: 'AdminPass123!' })
      .expect(200);

    expect(loginRes.body.accessToken).toBeDefined();
    expect(loginRes.body.expiresAt).toBeDefined();

    const token = loginRes.body.accessToken;

    const meRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(meRes.body.user.email).toBe('admin@test.local');

    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const afterLogout = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
    expect(afterLogout.body.code).toBe('SESSION_EXPIRED');
  });

  it('rejects requests as soon as the 1-hour session expires in DB', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@test.local', password: 'AdminPass123!' })
      .expect(200);

    const token = loginRes.body.accessToken;

    await prisma.userSession.updateMany({
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    const expiredRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
    expect(expiredRes.body.code).toBe('SESSION_EXPIRED');
  });

  it('creates a team user and immediately revokes their session if deactivated', async () => {
    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@test.local', password: 'AdminPass123!' })
      .expect(200);
    const adminToken = adminLogin.body.accessToken;

    const created = await request(app.getHttpServer())
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Partner Two', email: 'partner2@test.local', password: 'PartnerPassword1!' })
      .expect(201);

    const partnerLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'partner2@test.local', password: 'PartnerPassword1!' })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/v1/users/${created.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false })
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${partnerLogin.body.accessToken}`)
      .expect(401);
  });
});
