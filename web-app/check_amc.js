const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const job = await prisma.job.findUnique({
    where: { id: 'cmqanrc7r0001bguu55l112rz' }
  });
  console.log('Job:', job?.vendorId, job?.outletId);
  const amcs = await prisma.aMCContract.findMany({
    where: { vendorId: job?.vendorId }
  });
  console.log('AMCs:', amcs);
}
main().then(() => prisma.$disconnect());
