import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function run() {
  const vendors = await prisma.vendor.findMany();
  console.dir(vendors, { depth: null });
  process.exit(0);
}
run();
