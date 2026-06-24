import { config } from 'dotenv';
config({ path: '.env.local' });
config({ path: '.env' });
import { prisma } from './lib/prisma';

async function main() {
  const amcs = await prisma.aMCContract.findMany();
  console.log('AMCs:', amcs.map(a => ({ id: a.id, vendorId: a.vendorId, isAccepted: a.isAccepted })));
  
  const vendors = await prisma.vendor.findMany();
  console.log('Vendors:', vendors.map(v => ({ id: v.id, name: v.name })));
}

main().catch(console.error).finally(() => prisma.$disconnect());
