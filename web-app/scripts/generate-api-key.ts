import { prisma } from '../lib/prisma';

async function main() {
  const key = await prisma.apiKey.create({
    data: {
      key: 'test_admin_key_123',
      name: 'External CRM',
      role: 'admin',
      active: true,
    }
  });
  console.log('Key created:', key);
}

main().catch(console.error).finally(() => prisma.$disconnect());
