import { prisma } from '@/lib/prisma';

export async function validateOnboardToken(token: string) {
  const record = await prisma.onboardToken.findUnique({
    where: { token },
    include: {
      job: {
        include: {
          outlet: { select: { id: true, name: true, address: true } },
          jobType: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!record) return { valid: false, error: 'Token not found' } as const;
  if (record.used) return { valid: false, error: 'Token already used' } as const;
  if (record.expiresAt < new Date()) return { valid: false, error: 'Token expired' } as const;

  return { valid: true, token: record } as const;
}

export async function submitOnboarding(
  token: string,
  data: {
    name: string;
    phone: string;
    alternateContact?: string;
    address?: string;
    companyName?: string;
    workSpecialization?: string;
    idType?: string; 
    idNumber?: string;
    selfieUrl?: string;
    idPhotoUrl?: string;
  }
) {
  const bcrypt = await import('bcryptjs');
  
  const record = await prisma.onboardToken.findUniqueOrThrow({
    where: { token },
    include: {
      job: {
        select: { createdBy: true, vendorId: true },
      },
    },
  });

  return prisma.$transaction(async (tx) => {
    // Create external technician identity record (selfie, ID, etc.)
    await tx.externalTechnician.create({
      data: {
        jobId: record.jobId,
        isVerified: true,
        vendorId: record.job.vendorId,
        ...data,
      },
    });

    // Find or create a User record for this external technician
    let user = await tx.user.findFirst({
      where: { phone: data.phone, role: 'external_technician' },
    });

    let generatedPassword: string | undefined;

    if (!user) {
      // Generate credentials for first-time vendors
      const letters = 'abcdefghijkmnpqrstuvwxyz';
      const digits = '23456789';
      let pw = '';
      for (let i = 0; i < 4; i++) pw += letters[Math.floor(Math.random() * letters.length)];
      for (let i = 0; i < 4; i++) pw += digits[Math.floor(Math.random() * digits.length)];
      generatedPassword = pw;

      const passwordHash = await bcrypt.hash(pw, 10);
      const email = `ext_${data.phone}@technician.local`;

      user = await tx.user.create({
        data: {
          name: data.name,
          phone: data.phone,
          email,
          passwordHash,
          role: 'external_technician',
          profilePhotoUrl: data.selfieUrl || undefined,
          idProofUrl: data.idPhotoUrl || undefined,
          vendorId: record.job.vendorId,
        },
      });
    }

    // Generate OTP codes for the outlet
    const startOtp = Math.floor(1000 + Math.random() * 9000).toString();
    const happyCode = Math.floor(1000 + Math.random() * 9000).toString();
    const unhappyCode = Math.floor(1000 + Math.random() * 9000).toString();
    const otpExpiresAt = new Date(Date.now() + 24 * 3600000); // 24 hours per spec

    // Link the external tech User to the job via technicianId
    await tx.job.update({
      where: { id: record.jobId },
      data: {
        state: 'Onboarded',
        technicianId: user.id,
        startOtp,
        happyCode,
        unhappyCode,
        otpExpiresAt,
      },
    });

    // Mark token as used
    await tx.onboardToken.update({
      where: { token },
      data: { used: true },
    });

    // Use the job creator as the actor for the event
    await tx.jobEvent.create({
      data: {
        jobId: record.jobId,
        actorId: record.job.createdBy,
        eventType: 'ExternalOnboarded',
        details: { technicianName: data.name, userId: user.id },
      },
    });

    const result = { jobId: record.jobId, userId: user.id, generatedPassword };

    return result;
  });

  // Fire notification triggers AFTER transaction commits (need job for outletId)
  const job = await prisma.job.findUnique({ where: { id: record.jobId }, select: { outletId: true, startOtp: true } });
  if (job) {
    const { onExternalOnboarded } = await import('@/lib/notifications/triggers');
    await onExternalOnboarded(record.jobId, job!.outletId, data.name, job!.startOtp || undefined);
  }
}

export async function submitManualOnboarding(
  jobId: string,
  managerId: string,
  data: {
    name: string;
    phone: string;
    alternateContact?: string;
    address?: string;
    companyName?: string;
    workSpecialization?: string;
    idType?: string;
    idNumber?: string;
    selfieUrl?: string;
    idPhotoUrl?: string;
  }
) {
  const job = await prisma.job.findUniqueOrThrow({
    where: { id: jobId },
    include: { onboardToken: true },
  });

  if (job.state !== 'QRIssued' && job.state !== 'Assigned') {
    throw new Error('Job is not in a valid state for onboarding');
  }

  return prisma.$transaction(async (tx) => {
    // Create external technician record
    await tx.externalTechnician.create({
      data: {
        jobId: job.id,
        isVerified: true,
        vendorId: job.vendorId,
        ...data,
      },
    });

    const bcrypt = await import('bcryptjs');

    // Find or create a User record for this external technician
    let user = await tx.user.findFirst({
      where: { phone: data.phone, role: 'external_technician' },
    });

    if (!user) {
      const letters = 'abcdefghijkmnpqrstuvwxyz';
      const digits = '23456789';
      let pw = '';
      for (let i = 0; i < 4; i++) pw += letters[Math.floor(Math.random() * letters.length)];
      for (let i = 0; i < 4; i++) pw += digits[Math.floor(Math.random() * digits.length)];

      const passwordHash = await bcrypt.hash(pw, 10);
      const email = `ext_${data.phone}@technician.local`;

      user = await tx.user.create({
        data: {
          name: data.name,
          phone: data.phone,
          email,
          passwordHash,
          role: 'external_technician',
          profilePhotoUrl: data.selfieUrl || undefined,
          idProofUrl: data.idPhotoUrl || undefined,
          vendorId: job.vendorId,
        },
      });
    }

    // Mark token as used if it exists
    if (job.onboardToken && !job.onboardToken.used) {
      await tx.onboardToken.update({
        where: { id: job.onboardToken.id },
        data: { used: true },
      });
    }

    // Generate OTP codes for the outlet
    const startOtp = Math.floor(1000 + Math.random() * 9000).toString();
    const happyCode = Math.floor(1000 + Math.random() * 9000).toString();
    const unhappyCode = Math.floor(1000 + Math.random() * 9000).toString();
    const otpExpiresAt = new Date(Date.now() + 24 * 3600000); // 24 hours per spec

    // Advance job state to Onboarded
    await tx.job.update({
      where: { id: job.id },
      data: {
        state: 'Onboarded',
        technicianId: user.id,
        startOtp,
        happyCode,
        unhappyCode,
        otpExpiresAt,
      },
    });

    await tx.jobEvent.create({
      data: {
        jobId: job.id,
        actorId: managerId,
        eventType: 'ExternalOnboarded',
        details: { technicianName: data.name, method: 'manual_by_manager' },
      },
    });

    return { jobId: job.id };
  });

  // Fire notification triggers AFTER transaction commits
  const { onExternalOnboarded } = await import('@/lib/notifications/triggers');
  const updatedJob = await prisma.job.findUnique({ where: { id: jobId }, select: { startOtp: true } });
  await onExternalOnboarded(jobId, job.outletId, data.name, updatedJob?.startOtp || undefined);
}
