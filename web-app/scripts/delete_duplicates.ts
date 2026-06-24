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
  console.log('Finding duplicate job types...');
  
  const allJobTypes = await prisma.jobType.findMany({
    orderBy: { createdAt: 'asc' }
  });

  const seen = new Set<string>();
  const toDelete: string[] = [];

  for (const jt of allJobTypes) {
    if (seen.has(jt.name)) {
      toDelete.push(jt.id);
    } else {
      seen.add(jt.name);
    }
  }

  if (toDelete.length > 0) {
    await prisma.jobType.deleteMany({
      where: {
        id: { in: toDelete }
      }
    });
    console.log(`Deleted ${toDelete.length} duplicate job types.`);
  } else {
    console.log('No duplicates found.');
  }
}

main()
  .then(async () => { await prisma.$disconnect(); })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
