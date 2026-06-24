import { prisma } from './lib/prisma';
async function run() {
  const techs = await prisma.user.findMany({ 
    where: { role: 'internal_technician' }, 
    include: { outlet: true, skills: { include: { jobType: true } } } 
  });
  console.log(JSON.stringify(techs, null, 2));
}
run();
