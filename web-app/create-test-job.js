const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  const outlet = await prisma.outlet.findFirst();
  const jobType = await prisma.jobType.findFirst();
  const vendor = await prisma.vendor.findFirst();
  const user = await prisma.user.findFirst({ where: { role: 'admin' } });
  
  if (!outlet || !jobType || !vendor || !user) {
    console.log('Missing required data');
    return;
  }
  
  const job = await prisma.job.create({
    data: {
      outletId: outlet.id,
      jobTypeId: jobType.id,
      priority: 'Medium',
      description: 'Test job for vendor portal',
      isExternal: true,
      vendorId: vendor.id,
      createdBy: user.id,
      state: 'QRIssued'
    }
  });
  
  const token = await prisma.onboardToken.create({
    data: {
      jobId: job.id,
      expiresAt: new Date(Date.now() + 24 * 3600000)
    }
  });
  
  console.log('NEW_LINK: http://localhost:3000/en/vendor-portal/' + token.token);
}

run().catch(console.error).finally(() => prisma.$disconnect());
