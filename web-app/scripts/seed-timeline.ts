import { JobState, JobPriority, MediaType, Role } from '@prisma/client';
import { hash } from 'bcryptjs';
import * as dotenv from 'dotenv';
dotenv.config();
import { prisma } from '../lib/prisma';
async function main() {
  console.log('Seeding Timeline and assigning jobs for Outlet user...');

  // 1. Get the current outlet user Ginni
  const outletUser = await prisma.user.findFirst({
    where: { role: Role.outlet },
  });

  if (!outletUser || !outletUser.outletId) {
    console.error('No outlet user found with an outletId');
    return;
  }

  // 2. Get an internal technician
  const technician = await prisma.user.findFirst({
    where: { role: Role.internal_technician },
  });

  if (!technician) {
    console.error('No technician found');
    return;
  }

  // 3. Create a job for the outlet user's outlet assigned to the technician
  const jobType = await prisma.jobType.findFirst();
  
  if (!jobType) {
    console.error('No job type found');
    return;
  }

  const job = await prisma.job.create({
    data: {
      outletId: outletUser.outletId,
      jobTypeId: jobType.id,
      priority: JobPriority.High,
      scheduledStart: new Date(),
      scheduledEnd: new Date(Date.now() + 3 * 3600000),
      description: 'Emergency repair requested by Outlet Manager',
      state: JobState.EnRoute,
      isExternal: false,
      technicianId: technician.id,
      createdBy: outletUser.id,
      tasks: {
        create: [
          { title: 'Check equipment', isMandatory: true, requiredMedia: MediaType.none, sortOrder: 1 },
        ],
      },
      events: {
        create: [
          { actorId: outletUser.id, eventType: 'Created', details: { message: 'Job created via Timeline Seed' } },
          { actorId: outletUser.id, eventType: 'StateChanged', details: { from: 'Created', to: 'Assigned' } },
          { actorId: technician.id, eventType: 'StateChanged', details: { from: 'Assigned', to: 'EnRoute' } },
        ],
      },
    },
  });

  console.log(`Created Job ID: ${job.id} for Outlet ${outletUser.outletId}`);

  // 4. Generate fake LocationPings simulating a route in Delhi (Connaught Place area)
  // Tech's homebase or near CP: 28.6315, 77.2167
  const startLat = 28.6200;
  const startLng = 77.2100;
  
  // Create 15 pings moving towards CP
  const pings = [];
  let currentLat = startLat;
  let currentLng = startLng;
  const now = new Date();
  
  for (let i = 0; i < 15; i++) {
    const pingTime = new Date(now.getTime() - (15 - i) * 60000); // 1 minute intervals, ending now
    
    // move towards 28.6315, 77.2167
    currentLat += (28.6315 - startLat) / 15 + (Math.random() * 0.0002 - 0.0001);
    currentLng += (77.2167 - startLng) / 15 + (Math.random() * 0.0002 - 0.0001);

    pings.push({
      userId: technician.id,
      jobId: job.id,
      lat: currentLat,
      long: currentLng,
      accuracy: 10 + Math.random() * 10,
      recordedAt: pingTime,
    });
  }

  await prisma.locationPing.createMany({
    data: pings
  });

  // Update technician's last known location
  await prisma.user.update({
    where: { id: technician.id },
    data: {
      lastLocationLat: currentLat,
      lastLocationLng: currentLng,
      updatedAt: new Date(),
    }
  });

  console.log(`Created 15 LocationPing records for Technician ${technician.name}`);
  console.log('Seed completed!');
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
