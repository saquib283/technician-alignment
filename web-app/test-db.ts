import { prisma } from './lib/prisma';
async function run() {
  try {
    const types = await prisma.jobType.findMany();
    console.log("Found:", types.length);
    console.log(types);
  } catch (e) {
    console.error(e);
  }
}
run();
