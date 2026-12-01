import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.INITIAL_ADMIN_EMAIL || 'admin@factory.local').trim().toLowerCase();
  const name = (process.env.INITIAL_ADMIN_NAME || 'Factory Admin').trim();
  const password = process.env.INITIAL_ADMIN_PASSWORD || 'ChangeMe123!';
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
