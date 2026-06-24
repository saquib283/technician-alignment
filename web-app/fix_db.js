const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  await prisma.aMCServiceConsumption.updateMany({
    where: { jobId: 'cmqanrc7r0001bguu55l112rz' },
    data: { remarks: 'Service charged successfully' }
  });
  console.log('Done');
}
main().then(() => prisma.$disconnect());
