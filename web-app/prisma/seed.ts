import { PrismaClient, Role, JobPriority, JobState, MediaType } from '@prisma/client';
import { hash } from 'bcryptjs';

import { config } from 'dotenv';
config();
import { prisma } from '../lib/prisma';

async function main() {
  console.log('🌱 Seeding database...');

  // ── System Settings ──────────────────────────────────────
  const settings = [
    { key: 'otpExpiry', value: '5', label: 'OTP Expiry (minutes)' },
    { key: 'otpCooldown', value: '30', label: 'OTP Resend Cooldown (seconds)' },
    { key: 'geoFenceRadius', value: '100', label: 'Default Geo-fence Radius (meters)' },
    { key: 'lowRatingThreshold', value: '2', label: 'Low-Rating Alert Threshold' },
  ];
  for (const s of settings) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: { value: s.value, label: s.label },
      create: s,
    });
  }
  console.log('  ✅ System settings');

  // ── Outlets ──────────────────────────────────────────────
  const defaultHours = {
    monday:    { start: '09:00', end: '21:00', closed: false },
    tuesday:   { start: '09:00', end: '21:00', closed: false },
    wednesday: { start: '09:00', end: '21:00', closed: false },
    thursday:  { start: '09:00', end: '21:00', closed: false },
    friday:    { start: '09:00', end: '22:00', closed: false },
    saturday:  { start: '10:00', end: '22:00', closed: false },
    sunday:    { start: '10:00', end: '20:00', closed: false },
  };

  const outlet1 = await prisma.outlet.upsert({
    where: { code: 'DEL-CP-01' },
    update: {},
    create: {
      name: 'Connaught Place',
      code: 'DEL-CP-01',
      address: 'N-14, Block N, Connaught Place',
      city: 'New Delhi',
      state: 'Delhi',
      pincode: '110001',
      lat: 28.6315,
      long: 77.2167,
      contactPerson: 'Rajesh Kumar',
      primaryPhone: '9876543210',
      secondaryPhone: '9876543211',
      email: 'cp@mysteryrooms.com',
      operatingHours: defaultHours,
      geoFenceRadius: 150,
    },
  });

  const outlet2 = await prisma.outlet.upsert({
    where: { code: 'BLR-KOR-01' },
    update: {},
    create: {
      name: 'Koramangala',
      code: 'BLR-KOR-01',
      address: '80 Feet Road, 4th Block, Koramangala',
      city: 'Bangalore',
      state: 'Karnataka',
      pincode: '560034',
      lat: 12.9352,
      long: 77.6245,
      contactPerson: 'Priya Sharma',
      primaryPhone: '9988776655',
      email: 'koramangala@mysteryrooms.com',
      operatingHours: defaultHours,
      geoFenceRadius: 100,
    },
  });

  const outlet3 = await prisma.outlet.upsert({
    where: { code: 'MUM-AND-01' },
    update: {},
    create: {
      name: 'Andheri West',
      code: 'MUM-AND-01',
      address: 'Link Road, Andheri West',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400053',
      lat: 19.1364,
      long: 72.8296,
      contactPerson: 'Amit Patel',
      primaryPhone: '9112233445',
      email: 'andheri@mysteryrooms.com',
      operatingHours: defaultHours,
      geoFenceRadius: 120,
    },
  });
  console.log('  ✅ Outlets');

  // ── Job Types ────────────────────────────────────────────
  const jtHVAC = await prisma.jobType.upsert({
    where: { id: 'jt-hvac' },
    update: {},
    create: {
      id: 'jt-hvac',
      name: 'HVAC Repair',
      description: 'Heating, ventilation and air conditioning maintenance and repair',
    },
  });

  const jtPlumbing = await prisma.jobType.upsert({
    where: { id: 'jt-plumbing' },
    update: {},
    create: {
      id: 'jt-plumbing',
      name: 'Plumbing',
      description: 'Fix leaks, pipe replacements, and plumbing installations',
    },
  });

  const jtElectrical = await prisma.jobType.upsert({
    where: { id: 'jt-electrical' },
    update: {},
    create: {
      id: 'jt-electrical',
      name: 'Electrical',
      description: 'Electrical wiring, circuit repairs, and installations',
    },
  });
  console.log('  ✅ Job Types');

  console.log('  ✅ Job Types (no template checklists — tasks are per-job)');

  // ── Users ────────────────────────────────────────────────
  const passwordHash = await hash('Admin@123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@mysteryrooms.com' },
    update: {},
    create: {
      name: 'Super Admin',
      email: 'admin@mysteryrooms.com',
      phone: '9000000001',
      passwordHash,
      role: Role.admin,
    },
  });

  const customAdminPassword = await hash('SHERlocked99!', 12);
  const customAdmin = await prisma.user.upsert({
    where: { email: 'shikhir@mysteryrooms.in' },
    update: {
      passwordHash: customAdminPassword,
      role: Role.admin,
    },
    create: {
      name: 'Shikhir',
      email: 'shikhir@mysteryrooms.in',
      phone: '0000000000',
      passwordHash: customAdminPassword,
      role: Role.admin,
    },
  });

  const opsUser = await prisma.user.upsert({
    where: { email: 'ops@mysteryrooms.com' },
    update: {},
    create: {
      name: 'Vikram Operations',
      email: 'ops@mysteryrooms.com',
      phone: '9000000002',
      passwordHash: await hash('Ops@123', 12),
      role: Role.operations,
    },
  });

  const subAdmin = await prisma.user.upsert({
    where: { email: 'subadmin@mysteryrooms.com' },
    update: {},
    create: {
      name: 'Neha Sub-Admin',
      email: 'subadmin@mysteryrooms.com',
      phone: '9000000003',
      passwordHash: await hash('SubAdmin@123', 12),
      role: Role.sub_admin,
      scopedOutlets: {
        create: [
          { outletId: outlet1.id },
          { outletId: outlet2.id },
        ],
      },
    },
  });

  const outletUser = await prisma.user.upsert({
    where: { email: 'outlet.cp@mysteryrooms.com' },
    update: {},
    create: {
      name: 'Rajesh Outlet Manager',
      email: 'outlet.cp@mysteryrooms.com',
      phone: '9000000004',
      passwordHash: await hash('Outlet@123', 12),
      role: Role.outlet,
      outletId: outlet1.id,
    },
  });

  const tech1 = await prisma.user.upsert({
    where: { email: 'john.tech@mysteryrooms.com' },
    update: {},
    create: {
      name: 'John Doe',
      email: 'john.tech@mysteryrooms.com',
      phone: '9000000005',
      passwordHash: await hash('Tech@123', 12),
      role: Role.internal_technician,
      employeeId: 'EMP-001',
      homeBaseLat: 28.6200,
      homeBaseLong: 77.2100,
      joiningDate: new Date('2024-03-15'),
      skills: {
        create: [
          { jobTypeId: jtHVAC.id },
          { jobTypeId: jtElectrical.id },
        ],
      },
    },
  });

  const tech2 = await prisma.user.upsert({
    where: { email: 'sarah.tech@mysteryrooms.com' },
    update: {},
    create: {
      name: 'Sarah Khan',
      email: 'sarah.tech@mysteryrooms.com',
      phone: '9000000006',
      passwordHash: await hash('Tech@123', 12),
      role: Role.internal_technician,
      employeeId: 'EMP-002',
      homeBaseLat: 12.9300,
      homeBaseLong: 77.6200,
      joiningDate: new Date('2024-06-01'),
      skills: {
        create: [
          { jobTypeId: jtPlumbing.id },
          { jobTypeId: jtHVAC.id },
        ],
      },
    },
  });
  console.log('  ✅ Users');

  // ── Jobs ─────────────────────────────────────────────────
  const job1 = await prisma.job.create({
    data: {
      outletId: outlet1.id,
      jobTypeId: jtHVAC.id,
      priority: JobPriority.Urgent,
      createdAt: new Date(Date.now() - 2 * 3600000), // 2 hours ago
      updatedAt: new Date(Date.now() - 1 * 3600000), // 1 hour ago
      scheduledStart: new Date(Date.now() + 1 * 3600000),
      scheduledEnd: new Date(Date.now() + 4 * 3600000),
      description: 'AC unit in Room 3 not cooling — customers complaining',
      state: JobState.Assigned,
      isExternal: false,
      technicianId: tech1.id,
      tasks: {
        create: [
          { title: 'Take before photo of unit', isMandatory: true, requiredMedia: MediaType.image, sortOrder: 1 },
          { title: 'Check refrigerant gas level', isMandatory: true, requiredMedia: MediaType.none, sortOrder: 2 },
          { title: 'Clean filters and coils', isMandatory: true, requiredMedia: MediaType.none, sortOrder: 3 },
          { title: 'Test thermostat operation', isMandatory: false, requiredMedia: MediaType.none, sortOrder: 4 },
          { title: 'Take after photo of unit', isMandatory: true, requiredMedia: MediaType.image, sortOrder: 5 },
        ],
      },
      createdBy: opsUser.id,
      events: {
        create: [
          { actorId: opsUser.id, eventType: 'Created', details: { message: 'Job created by Operations' }, timestamp: new Date(Date.now() - 2 * 3600000) },
          { actorId: opsUser.id, eventType: 'StateChanged', details: { from: 'Created', to: 'Assigned' }, timestamp: new Date(Date.now() - 1.5 * 3600000) },
        ],
      },
    },
  });

  const job2 = await prisma.job.create({
    data: {
      outletId: outlet2.id,
      jobTypeId: jtPlumbing.id,
      priority: JobPriority.Medium,
      createdAt: new Date(Date.now() - 4 * 3600000), // 4 hours ago
      updatedAt: new Date(Date.now() - 4 * 3600000),
      scheduledStart: new Date(Date.now() + 24 * 3600000),
      scheduledEnd: new Date(Date.now() + 27 * 3600000),
      description: 'Slow drain in restroom sink — needs inspection',
      state: JobState.Created,
      isExternal: false,
      createdBy: opsUser.id,
      tasks: {
        create: [
          { title: 'Photograph problem area', isMandatory: true, requiredMedia: MediaType.image, sortOrder: 1 },
          { title: 'Shut off water supply', isMandatory: true, requiredMedia: MediaType.none, sortOrder: 2 },
          { title: 'Replace faulty components', isMandatory: true, requiredMedia: MediaType.none, sortOrder: 3 },
          { title: 'Test for leaks', isMandatory: true, requiredMedia: MediaType.video, sortOrder: 4 },
        ],
      },
      events: {
        create: [
          { actorId: opsUser.id, eventType: 'Created', details: { message: 'Job created from service request' }, timestamp: new Date(Date.now() - 4 * 3600000) },
        ],
      },
    },
  });

  const job3 = await prisma.job.create({
    data: {
      outletId: outlet1.id,
      jobTypeId: jtElectrical.id,
      priority: JobPriority.High,
      createdAt: new Date(Date.now() - 1 * 3600000), // 1 hour ago
      updatedAt: new Date(Date.now() - 0.5 * 3600000),
      scheduledStart: new Date(Date.now() + 2 * 3600000),
      scheduledEnd: new Date(Date.now() + 4 * 3600000),
      description: 'Flickering lights in main hall — possible wiring issue',
      state: JobState.QRIssued,
      isExternal: true,
      createdBy: opsUser.id,
      tasks: {
        create: [
          { title: 'Isolate power supply', isMandatory: true, requiredMedia: MediaType.none, sortOrder: 1 },
          { title: 'Photo of electrical panel', isMandatory: true, requiredMedia: MediaType.image, sortOrder: 2 },
          { title: 'Perform wiring inspection', isMandatory: true, requiredMedia: MediaType.none, sortOrder: 3 },
          { title: 'Test circuit after repair', isMandatory: true, requiredMedia: MediaType.none, sortOrder: 4 },
        ],
      },
      events: {
        create: [
          { actorId: opsUser.id, eventType: 'Created', details: { message: 'External job — QR issued' }, timestamp: new Date(Date.now() - 1 * 3600000) },
          { actorId: opsUser.id, eventType: 'StateChanged', details: { from: 'Created', to: 'QRIssued' }, timestamp: new Date(Date.now() - 0.5 * 3600000) },
        ],
      },
    },
  });

  const job4 = await prisma.job.create({
    data: {
      outletId: outlet3.id,
      jobTypeId: jtHVAC.id,
      priority: JobPriority.Low,
      createdAt: new Date(Date.now() - 3 * 86400000), // 3 days ago
      updatedAt: new Date(Date.now() - 1 * 86400000),
      scheduledStart: new Date(Date.now() - 2 * 86400000),
      scheduledEnd: new Date(Date.now() - 2 * 86400000 + 3 * 3600000),
      description: 'Routine quarterly AC servicing',
      state: JobState.Completed,
      isExternal: false,
      technicianId: tech2.id,
      tasks: {
        create: [
          { title: 'Take before photo of unit', isMandatory: true, requiredMedia: MediaType.image, sortOrder: 1, status: 'completed', completedAt: new Date() },
          { title: 'Check refrigerant gas level', isMandatory: true, requiredMedia: MediaType.none, sortOrder: 2, status: 'completed', completedAt: new Date() },
          { title: 'Clean filters and coils', isMandatory: true, requiredMedia: MediaType.none, sortOrder: 3, status: 'completed', completedAt: new Date() },
          { title: 'Test thermostat operation', isMandatory: false, requiredMedia: MediaType.none, sortOrder: 4, status: 'completed', completedAt: new Date() },
          { title: 'Take after photo of unit', isMandatory: true, requiredMedia: MediaType.image, sortOrder: 5, status: 'completed', completedAt: new Date() },
        ],
      },
      rating: 4.5,
      ratingComment: 'Thorough and timely service',
      completionOutcome: 'satisfied',
      createdBy: opsUser.id,
      events: {
        create: [
          { actorId: opsUser.id, eventType: 'Created', timestamp: new Date(Date.now() - 3 * 86400000) },
          { actorId: opsUser.id, eventType: 'StateChanged', details: { from: 'Created', to: 'Assigned' }, timestamp: new Date(Date.now() - 2.5 * 86400000) },
          { actorId: tech2.id, eventType: 'StateChanged', details: { from: 'Assigned', to: 'EnRoute' }, timestamp: new Date(Date.now() - 2 * 86400000) },
          { actorId: tech2.id, eventType: 'StateChanged', details: { from: 'EnRoute', to: 'OnSite' }, timestamp: new Date(Date.now() - 2 * 86400000 + 1 * 3600000) },
          { actorId: tech2.id, eventType: 'StateChanged', details: { from: 'OnSite', to: 'InProgress' }, timestamp: new Date(Date.now() - 2 * 86400000 + 1.2 * 3600000) },
          { actorId: tech2.id, eventType: 'StateChanged', details: { from: 'InProgress', to: 'AwaitingConfirmation' }, timestamp: new Date(Date.now() - 2 * 86400000 + 3 * 3600000) },
          { actorId: outletUser.id, eventType: 'StateChanged', details: { from: 'AwaitingConfirmation', to: 'Completed' }, timestamp: new Date(Date.now() - 1 * 86400000) },
        ],
      },
    },
  });

  const job5 = await prisma.job.create({
    data: {
      outletId: outlet1.id,
      jobTypeId: jtPlumbing.id,
      priority: JobPriority.Medium,
      createdAt: new Date(Date.now() - 5 * 3600000), // 5 hours ago
      updatedAt: new Date(Date.now() - 0.5 * 3600000), // 30 mins ago
      scheduledStart: new Date(Date.now() - 1 * 3600000),
      scheduledEnd: new Date(Date.now() + 2 * 3600000),
      description: 'Kitchen tap replacement',
      state: JobState.InProgress,
      isExternal: false,
      technicianId: tech1.id,
      tasks: {
        create: [
          { title: 'Photograph problem area', isMandatory: true, requiredMedia: MediaType.image, sortOrder: 1, status: 'completed', completedAt: new Date() },
          { title: 'Shut off water supply', isMandatory: true, requiredMedia: MediaType.none, sortOrder: 2, status: 'completed', completedAt: new Date() },
          { title: 'Replace faulty components', isMandatory: true, requiredMedia: MediaType.none, sortOrder: 3 },
          { title: 'Test for leaks', isMandatory: true, requiredMedia: MediaType.video, sortOrder: 4 },
        ],
      },
      createdBy: opsUser.id,
      events: {
        create: [
          { actorId: opsUser.id, eventType: 'Created', timestamp: new Date(Date.now() - 5 * 3600000) },
          { actorId: opsUser.id, eventType: 'StateChanged', details: { from: 'Created', to: 'Assigned' }, timestamp: new Date(Date.now() - 4 * 3600000) },
          { actorId: tech1.id, eventType: 'StateChanged', details: { from: 'Assigned', to: 'EnRoute' }, timestamp: new Date(Date.now() - 1.5 * 3600000) },
          { actorId: tech1.id, eventType: 'StateChanged', details: { from: 'EnRoute', to: 'OnSite' }, timestamp: new Date(Date.now() - 1 * 3600000) },
          { actorId: tech1.id, eventType: 'StateChanged', details: { from: 'OnSite', to: 'InProgress' }, timestamp: new Date(Date.now() - 0.5 * 3600000) },
        ],
      },
    },
  });
  console.log('  ✅ Jobs');



  // ── Onboard Tokens ───────────────────────────────────────
  await prisma.onboardToken.create({
    data: {
      token: 'demo-onboard-token-123',
      jobId: job3.id,
      expiresAt: new Date(Date.now() + 48 * 3600000),
    },
  });
  console.log('  ✅ Onboard Tokens');

  console.log('\n🎉 Seed completed successfully!');
  console.log('\n📋 Login credentials:');
  console.log('  Admin:      admin@mysteryrooms.com / Admin@123');
  console.log('  Operations: ops@mysteryrooms.com / Ops@123');
  console.log('  Sub-Admin:  subadmin@mysteryrooms.com / SubAdmin@123');
  console.log('  Outlet:     outlet.cp@mysteryrooms.com / Outlet@123');
  console.log('  Technician: john.tech@mysteryrooms.com / Tech@123');
}

main()
  .then(async () => { await prisma.$disconnect(); })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
