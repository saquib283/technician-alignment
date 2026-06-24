import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL!;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({ adapter });

async function main() {
  const techs = await prisma.user.findMany({
    where: { role: 'internal_technician' },
    include: {
      skills: {
        include: {
          jobType: true
        }
      }
    }
  });

  console.log("Internal Technicians:");
  console.log(JSON.stringify(techs, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
