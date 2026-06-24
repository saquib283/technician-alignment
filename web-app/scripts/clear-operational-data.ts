import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { config } from 'dotenv';

config();

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL is not set in environment variables.');
  process.exit(1);
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🧹 Clearing operational data from the database, preserving users and technicians...');
 
  // Delete dependent tables first to avoid FK constraint errors
  
  console.log('- Clearing OnboardTokens...');
  const onboardTokens = await prisma.onboardToken.deleteMany();
  console.log(`  Deleted ${onboardTokens.count} onboard tokens.`);

  console.log('- Clearing MediaAssets...');
  const mediaAssets = await prisma.mediaAsset.deleteMany();
  console.log(`  Deleted ${mediaAssets.count} media assets.`);

  console.log('- Clearing TaskItems...');
  const taskItems = await prisma.taskItem.deleteMany();
  console.log(`  Deleted ${taskItems.count} task items.`);

  console.log('- Clearing ExternalTechnicians...');
  const extTechs = await prisma.externalTechnician.deleteMany();
  console.log(`  Deleted ${extTechs.count} external technician records.`);

  console.log('- Clearing JobEvents...');
  const jobEvents = await prisma.jobEvent.deleteMany();
  console.log(`  Deleted ${jobEvents.count} job events.`);

  console.log('- Clearing Jobs...');
  const jobs = await prisma.job.deleteMany();
  console.log(`  Deleted ${jobs.count} jobs.`);



  console.log('- Clearing LocationPings...');
  const locationPings = await prisma.locationPing.deleteMany();
  console.log(`  Deleted ${locationPings.count} location pings.`);

  console.log('- Clearing Punches (attendance records)...');
  const punches = await prisma.punch.deleteMany();
  console.log(`  Deleted ${punches.count} punches.`);

  console.log('- Clearing Notifications...');
  const notifications = await prisma.notification.deleteMany();
  console.log(`  Deleted ${notifications.count} notifications.`);

  console.log('- Clearing AuditLogs...');
  const auditLogs = await prisma.auditLog.deleteMany();
  console.log(`  Deleted ${auditLogs.count} audit logs.`);

  // Verify preserved tables count
  const usersCount = await prisma.user.count();
  const skillsCount = await prisma.userSkill.count();
  const outletsCount = await prisma.outlet.count();
  const jobTypesCount = await prisma.jobType.count();
  
  console.log('\n✨ Database cleanup completed successfully!');
  console.log('Preserved entities count:');
  console.log(`- Users (and Technicians): ${usersCount}`);
  console.log(`- Technician Skills: ${skillsCount}`);
  console.log(`- Outlets: ${outletsCount}`);
  console.log(`- Job Types: ${jobTypesCount}`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
    await pool.end();
  })
  .catch(async (e) => {
    console.error('Error clearing database:', e);
    await prisma.$disconnect();
    await pool.end();
    process.exit(1);
  });
