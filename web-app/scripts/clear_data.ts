import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const pool = new Pool({
  user: 'postgres',
  password: String('rehan283'),
  host: 'localhost',
  port: 5432,
  database: 'mystery_rooms'
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Cleaning all data except admin (shikhir@mysteryrooms.in)...');

  // Delete child records first to respect foreign key constraints
  await prisma.onboardToken.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.taskItem.deleteMany();
  await prisma.jobEvent.deleteMany();
  await prisma.externalTechnician.deleteMany();

  
  // Jobs depend on Users, Outlets, JobTypes
  await prisma.job.deleteMany();
  
  // Pivot tables depending on Users, Outlets, JobTypes
  await prisma.subAdminOutlet.deleteMany();
  await prisma.userSkill.deleteMany();
  
  // Safely delete users EXCEPT the specified admin
  await prisma.user.deleteMany({
    where: {
      email: {
        not: 'shikhir@mysteryrooms.in'
      }
    }
  });

  // Now delete independent entities
  await prisma.jobType.deleteMany();
  await prisma.outlet.deleteMany();
  await prisma.apiKey.deleteMany();
  await prisma.systemSetting.deleteMany();

  console.log('Cleanup completed successfully. Database is now empty except for the admin user.');
}

main()
  .then(async () => { await prisma.$disconnect(); })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
