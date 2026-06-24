import { Role } from '@prisma/client';
import { hash } from 'bcryptjs';
import { config } from 'dotenv';

config();
import { prisma } from '../lib/prisma';

async function main() {
  const passwordHash = await hash('SHERlocked99!', 12);
  
  await prisma.user.upsert({
    where: { email: 'shikhir@mysteryrooms.in' },
    update: {
      passwordHash,
      role: 'admin',
    },
    create: {
      name: 'Shikhir',
      email: 'shikhir@mysteryrooms.in',
      phone: '0000000000', // Default placeholder phone
      passwordHash,
      role: 'admin',
    },
  });
  console.log('Admin user shikhir@mysteryrooms.in created successfully');
}

main()
  .then(async () => { await prisma.$disconnect(); })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
