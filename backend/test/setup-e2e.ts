import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.bootstrap';
import { PrismaService } from '../src/prisma/prisma.service';

export async function createTestApp(): Promise<{ app: INestApplication; prisma: PrismaService }> {
  process.env.DATABASE_URL =
    process.env.TEST_DATABASE_URL ||
    'postgresql://factory:factory_test_password@localhost:5433/factory_mvp_test?schema=public';
  process.env.JWT_SECRET = 'test-jwt-secret-key-32-characters-minimum';
  process.env.SESSION_TTL_SECONDS = '3600';

  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();

  const prisma = app.get(PrismaService);
  return { app, prisma };
}

export async function resetDatabaseAndSeedAdmin(prisma: PrismaService) {
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.materialConsumption.deleteMany(),
    prisma.materialLoss.deleteMany(),
    prisma.materialEntry.deleteMany(),
    prisma.material.deleteMany(),
    prisma.sale.deleteMany(),
    prisma.production.deleteMany(),
    prisma.product.deleteMany(),
    prisma.expense.deleteMany(),
    prisma.partnerCredit.deleteMany(),
    prisma.userSession.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  const passwordHash = await bcrypt.hash('AdminPass123!', 10);
  return prisma.user.create({
    data: {
      name: 'Test Admin',
      email: 'admin@test.local',
      passwordHash,
      isActive: true,
    },
  });
}
