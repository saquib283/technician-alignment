import { JobState, JobPriority, MediaType, Role } from '@prisma/client';
import * as dotenv from 'dotenv';
dotenv.config();
import { prisma } from '../lib/prisma';

async function main() {
  const args = process.argv.slice(2);
  let techId = args[0];

  console.log('--- Technician Full Day Movement Simulator ---');

  let technician;
  if (techId) {
    technician = await prisma.user.findUnique({ where: { id: techId } });
  } else {
    technician = await prisma.user.findFirst({
      where: { role: Role.internal_technician },
    });
    if (technician) {
      techId = technician.id;
    }
  }

  if (!technician) {
    console.error('No technician found.');
    return;
  }

  console.log(`Simulating movement for Technician: ${technician.name} (${technician.id})`);

  // Clear existing pings for today to avoid overlap
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  await prisma.locationPing.deleteMany({
    where: {
      userId: technician.id,
      recordedAt: { gte: startOfDay, lte: endOfDay }
    }
  });

  // We will force Delhi/Noida coordinates for a beautiful local route replay, 
  // ignoring database outlet coordinates which might be on the other side of the world.
  const dest1 = { lat: 28.6315, lng: 77.2167, name: 'Connaught Place' };
  const dest2 = { lat: 28.5700, lng: 77.3200, name: 'Noida Sector 18' };

  let dest1Outlet = await prisma.outlet.findFirst({ where: { name: 'Sim Outlet 1' } });
  if (!dest1Outlet) dest1Outlet = await prisma.outlet.create({ data: { name: 'Sim Outlet 1', lat: dest1.lat, long: dest1.lng, address: 'Delhi', code: 'SIM1', city: 'Delhi', state: 'Delhi', pincode: '110001', contactPerson: 'John', primaryPhone: '1234567890', email: 'test1@test.com', operatingHours: {} }});

  let dest2Outlet = await prisma.outlet.findFirst({ where: { name: 'Sim Outlet 2' } });
  if (!dest2Outlet) dest2Outlet = await prisma.outlet.create({ data: { name: 'Sim Outlet 2', lat: dest2.lat, long: dest2.lng, address: 'Noida', code: 'SIM2', city: 'Noida', state: 'UP', pincode: '201301', contactPerson: 'Jane', primaryPhone: '0987654321', email: 'test2@test.com', operatingHours: {} }});

  const jobType = await prisma.jobType.findFirst();
  if (!jobType) {
    console.error('No job type found.');
    return;
  }

  const adminUser = await prisma.user.findFirst({ where: { role: Role.admin } });

  // Time management (Simulate from 9:00 AM today to 5:00 PM)
  let currentTime = new Date();
  currentTime.setHours(9, 0, 0, 0);

  let currentLat = technician.homeBaseLat || 28.5355;
  let currentLng = technician.homeBaseLong || 77.3910; // Start at some default location (Noida)

  const pings: any[] = [];
  const events: any[] = [];

  const addPing = (lat: number, lng: number, time: Date, speed: number, isIdle: boolean = false) => {
    pings.push({
      userId: technician.id,
      lat: lat + (Math.random() * 0.0002 - 0.0001), // Add tiny GPS jitter
      long: lng + (Math.random() * 0.0002 - 0.0001),
      accuracy: 10 + Math.random() * 15,
      speed: isIdle ? 0 : speed + (Math.random() * 5),
      activityType: isIdle ? 'Stationary' : (speed > 5 ? 'Driving' : 'Walking'),
      batteryLevel: Math.max(0.1, 1.0 - ((time.getHours() - 9) * 0.1)), // Battery drops 10% per hour
      recordedAt: new Date(time.getTime())
    });
  };

  const simulateTravel = (destLat: number, destLng: number, durationMins: number) => {
    const steps = durationMins; // 1 ping per minute
    const latStep = (destLat - currentLat) / steps;
    const lngStep = (destLng - currentLng) / steps;

    for (let i = 0; i < steps; i++) {
      currentLat += latStep;
      currentLng += lngStep;
      currentTime = new Date(currentTime.getTime() + 60000); // add 1 min
      addPing(currentLat, currentLng, currentTime, 40); // 40 km/h driving
    }
  };

  const simulateIdle = (durationMins: number) => {
    for (let i = 0; i < durationMins; i++) {
      currentTime = new Date(currentTime.getTime() + 60000);
      addPing(currentLat, currentLng, currentTime, 0, true);
    }
  };

  // JOB 1
  console.log(`Creating Job 1 at: ${dest1.name}`);
  const job1 = await prisma.job.create({
    data: {
      outletId: dest1Outlet.id,
      jobTypeId: jobType.id,
      priority: JobPriority.High,
      description: 'Morning maintenance',
      state: JobState.Completed,
      actualDuration: 45, // 45 mins worked
      technicianId: technician.id,
      createdBy: adminUser?.id || technician.id,
      events: {
        create: [
          { actorId: adminUser?.id || technician.id, eventType: 'Created' },
          { actorId: technician.id, eventType: 'StateChanged', details: { from: 'Created', to: 'EnRoute' }, timestamp: new Date(currentTime) },
        ]
      }
    }
  });

  // Travel to Job 1 (30 mins)
  simulateTravel(dest1.lat, dest1.lng, 30);
  
  // Arrive and work (45 mins idle)
  events.push({ jobId: job1.id, actorId: technician.id, eventType: 'StateChanged', details: { from: 'EnRoute', to: 'OnSite' }, timestamp: new Date(currentTime) });
  simulateIdle(45);
  events.push({ jobId: job1.id, actorId: technician.id, eventType: 'StateChanged', details: { from: 'OnSite', to: 'Completed' }, timestamp: new Date(currentTime) });

  // Travel to lunch spot (15 mins)
  simulateTravel(dest1.lat + 0.05, dest1.lng + 0.05, 15);

  // Lunch break (45 mins idle)
  simulateIdle(45);

  // JOB 2
  console.log(`Creating Job 2 at: ${dest2.name}`);
  const job2 = await prisma.job.create({
    data: {
      outletId: dest2Outlet.id,
      jobTypeId: jobType.id,
      priority: JobPriority.Medium,
      description: 'Afternoon inspection',
      state: JobState.Completed,
      actualDuration: 60, // 60 mins worked
      technicianId: technician.id,
      createdBy: adminUser?.id || technician.id,
      events: {
        create: [
          { actorId: adminUser?.id || technician.id, eventType: 'Created' },
          { actorId: technician.id, eventType: 'StateChanged', details: { from: 'Created', to: 'EnRoute' }, timestamp: new Date(currentTime) },
        ]
      }
    }
  });

  // Travel to Job 2 (40 mins)
  simulateTravel(dest2.lat, dest2.lng, 40);

  // Arrive and work (60 mins idle)
  events.push({ jobId: job2.id, actorId: technician.id, eventType: 'StateChanged', details: { from: 'EnRoute', to: 'OnSite' }, timestamp: new Date(currentTime) });
  simulateIdle(60);
  events.push({ jobId: job2.id, actorId: technician.id, eventType: 'StateChanged', details: { from: 'OnSite', to: 'Completed' }, timestamp: new Date(currentTime) });

  // Travel back to home base (35 mins)
  simulateTravel(technician.homeBaseLat || 28.5355, technician.homeBaseLong || 77.3910, 35);


  console.log(`Inserting ${pings.length} location pings into the database...`);
  await prisma.locationPing.createMany({ data: pings });

  console.log(`Inserting job events into the database...`);
  for (const evt of events) {
    await prisma.jobEvent.create({ data: evt });
  }

  // Update technician's last location
  await prisma.user.update({
    where: { id: technician.id },
    data: { lastLocationLat: currentLat, lastLocationLng: currentLng, updatedAt: new Date() }
  });

  console.log('Simulation complete! Go to the tracking page to view the timeline.');
  console.log(`URL: http://localhost:3000/en/tracking/${technician.id}`);
}

main()
  .then(async () => { await prisma.$disconnect(); })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
