import { config } from 'dotenv';
config();
import { prisma } from './lib/prisma';

async function main() {
  console.log('Wiping master data (Outlets, Job Types, Settings)...');
  
  await prisma.outlet.deleteMany().catch(() => {});
  await prisma.jobType.deleteMany().catch(() => {});
  await prisma.systemSetting.deleteMany().catch(() => {});
  await prisma.vendor.deleteMany().catch(() => {});
  await prisma.aMCContract.deleteMany().catch(() => {});

  console.log('Master data wiped!');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
