import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
dotenv.config();

const prisma = new PrismaClient();

async function main() {
  // Find Outlet
  const outlet = await prisma.outlet.findFirst();
  if (!outlet) throw new Error("No outlet found");

  // Find Job Type
  const jobType = await prisma.jobType.findFirst();
  if (!jobType) throw new Error("No job type found");

  // Find Batman
  const batman = await prisma.user.findFirst({
    where: { name: { contains: 'Batman' } }
  });
  if (!batman) throw new Error("Batman not found");

  // Find Google LLC
  const google = await prisma.vendor.findFirst({
    where: { name: { contains: 'Google' } }
  });
  if (!google) throw new Error("Google LLC not found");

  // We need someone who created the job
  const admin = await prisma.user.findFirst({
    where: { role: 'admin' }
  });
  if (!admin) throw new Error("No admin found to set as createdBy");

  console.log("Found entities:", {
    outlet: outlet.name,
    jobType: jobType.name,
    batman: batman.name,
    google: google.name
  });

  // Create 2 jobs for Batman
  for (let i = 1; i <= 2; i++) {
    const job = await prisma.job.create({
      data: {
        outletId: outlet.id,
        jobTypeId: jobType.id,
        priority: i === 1 ? 'Urgent' : 'High',
        description: `Fix the bat-signal (Internal Job ${i})`,
        isExternal: false,
        technicianId: batman.id,
        createdBy: admin.id,
        state: 'Assigned', // or Pending
        scheduledStart: new Date(),
      }
    });
    console.log(`Created internal job for Batman: ${job.id}`);
  }

  // Create 2 jobs for External Technician
  for (let i = 1; i <= 2; i++) {
    const job = await prisma.job.create({
      data: {
        outletId: outlet.id,
        jobTypeId: jobType.id,
        priority: i === 1 ? 'Medium' : 'Low',
        description: `General external maintenance (External Job ${i})`,
        isExternal: true,
        createdBy: admin.id,
        state: 'Created', // pending until external tech claims/onboards
      }
    });
    console.log(`Created external job (TBD): ${job.id}`);
  }

  // Create 2 jobs for Vendor (Google LLC)
  for (let i = 1; i <= 2; i++) {
    const job = await prisma.job.create({
      data: {
        outletId: outlet.id,
        jobTypeId: jobType.id,
        priority: i === 1 ? 'Urgent' : 'Medium',
        description: `Server rack inspection by Google (Vendor Job ${i})`,
        isExternal: false, // vendor assignment
        vendorId: google.id,
        createdBy: admin.id,
        state: 'Created',
      }
    });
    console.log(`Created vendor job for Google: ${job.id}`);
  }
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
