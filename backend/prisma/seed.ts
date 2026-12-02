import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const isProduction = process.env.NODE_ENV === 'production';
  const configuredEmail = process.env.INITIAL_ADMIN_EMAIL;
  const configuredPassword = process.env.INITIAL_ADMIN_PASSWORD;

  if (isProduction && (!configuredEmail || !configuredPassword)) {
    throw new Error(
      'INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD must be set before seeding in production.',
    );
  }

  const email = (configuredEmail || 'admin@factory.local').trim().toLowerCase();
  const name = (process.env.INITIAL_ADMIN_NAME || 'Factory Admin').trim();
  const password = configuredPassword || 'ChangeMe123!';

  if (isProduction && password.length < 12) {
    throw new Error('INITIAL_ADMIN_PASSWORD must contain at least 12 characters in production.');
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.upsert({
    where: { email },
    update: { name, isActive: true },
    create: { name, email, passwordHash, isActive: true },
  });

  console.log(`Seeded initial admin user: ${email}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
