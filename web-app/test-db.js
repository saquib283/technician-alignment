const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    where: { role: { in: ['internal_technician', 'external_technician'] } }
  });
  console.log('Technicians count:', users.length);
  console.log(users.map(u => u.name));
}

main().finally(() => prisma.$disconnect());
