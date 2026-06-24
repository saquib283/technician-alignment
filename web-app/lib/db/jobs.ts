import { prisma } from '@/lib/prisma';
import { JobPriority, JobState } from '@prisma/client';

// Terminal states — no further transitions allowed
const TERMINAL_STATES: JobState[] = ['Completed', 'Cancelled'];

// States that can be cancelled
const CANCELLABLE_STATES: JobState[] = ['Created', 'Assigned', 'EnRoute', 'OnSite', 'InProgress', 'OnHold', 'QRIssued', 'Onboarded'];

export async function checkTechnicianConflict(
  technicianId: string,
  start: Date,
  end: Date,
  excludeJobId?: string
) {
  return prisma.job.findMany({
    where: {
      technicianId,
      state: {
        notIn: ['Completed', 'Cancelled']
      },
      scheduledStart: { lt: end },
      scheduledEnd: { gt: start },
      ...(excludeJobId && { id: { not: excludeJobId } }),
    },
    include: {
      jobType: { select: { name: true } },
      outlet: { select: { name: true } },
    }
  });
}

export async function getJobs(filters?: {
  outletId?: string;
  outletIds?: string[];
  state?: JobState;
  states?: JobState[];
  technicianId?: string;
  isExternal?: boolean;
  priority?: JobPriority;
  vendorId?: string;
  skip?: number;
  take?: number;
}) {
  const where = {
    ...(filters?.outletId && { outletId: filters.outletId }),
    ...(filters?.outletIds?.length && { outletId: { in: filters.outletIds } }),
    ...(filters?.state && { state: filters.state }),
    ...(filters?.states?.length && { state: { in: filters.states } }),
    ...(filters?.technicianId && { technicianId: filters.technicianId }),
    ...(filters?.isExternal !== undefined && { isExternal: filters.isExternal }),
    ...(filters?.priority && { priority: filters.priority }),
    ...(filters?.vendorId && { vendorId: filters.vendorId }),
  };

  const [data, total] = await Promise.all([
    prisma.job.findMany({
      where,
      ...(filters?.skip !== undefined && { skip: filters.skip }),
      ...(filters?.take !== undefined && { take: filters.take }),
      include: {
        outlet: { select: { id: true, name: true, code: true } },
        jobType: { select: { id: true, name: true } },
        technician: { select: { id: true, name: true, profilePhotoUrl: true } },
        externalTechnician: true,
        onboardToken: { select: { token: true, expiresAt: true, used: true } },
        tasks: { orderBy: { sortOrder: 'asc' } },
        _count: { select: { events: true, mediaAssets: true } },
        createdByUser: { select: { role: true } },
      },
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.job.count({ where }),
  ]);

  return { data, total };
}

export async function getJobById(id: string) {
  const job = await prisma.job.findUnique({
    where: { id },
    include: {
      outlet: true,
      jobType: true,
      technician: {
        select: { id: true, name: true, email: true, phone: true, employeeId: true, profilePhotoUrl: true },
      },
      externalTechnician: true,
      tasks: {
        orderBy: { sortOrder: 'asc' },
        include: { mediaAssets: true },
      },
      events: { orderBy: { timestamp: 'asc' }, include: { actor: { select: { id: true, name: true } } } },
      mediaAssets: { orderBy: { uploadedAt: 'desc' } },
      createdByUser: { select: { id: true, name: true } },
      onboardToken: true,
      payment: true,
      invoices: true,
      vendor: { select: { id: true, name: true, phone: true } },
      amcContract: { include: { vendor: true } },
      amcConsumptions: true,
      timeEntries: { orderBy: { startTime: 'asc' } },
      locationPings: {
        orderBy: { recordedAt: 'asc' },
        select: {
          id: true,
          lat: true,
          long: true,
          speed: true,
          batteryLevel: true,
          activityType: true,
          isTampered: true,
          isJailbroken: true,
          isVpnActive: true,
          isCached: true,
          recordedAt: true,
        },
      },
    },
  });

  if (!job) return null;

  // For vendor jobs without AMC linked, fetch available active AMC contracts
  let availableAmcContracts: any[] = [];
  if (job.vendorId && !job.amcContractId && !job.isAmcOptOut && job.state === 'Completed') {
    availableAmcContracts = await prisma.aMCContract.findMany({
      where: {
        status: 'Active',
        vendorId: job.vendorId,
        OR: [
          { isGlobal: true },
          { outlets: { some: { id: job.outletId } } }
        ]
      },
      select: {
        id: true,
        contractName: true,
        contractNumber: true,
        totalServices: true,
        usedServices: true,
      },
    }).catch(() => []);

    // Filter contracts that still have remaining services (fallback in case the Prisma field ref doesn't work)
    availableAmcContracts = availableAmcContracts.filter(c => c.usedServices < c.totalServices);
  }

  return { ...job, availableAmcContracts };
}

export async function createJob(data: {
  outletId: string;
  jobTypeId: string;
  priority: JobPriority;
  scheduledStart?: Date;
  scheduledEnd?: Date;
  description: string;
  isExternal: boolean;
  technicianId?: string;
  createdBy: string;
  // External ticket integration
  externalTicketId?: number;
  externalTicketNo?: string;
  externalTicketData?: any;
  // Per-job task list
  tasks?: Array<{
    title: string;
    description?: string;
    isMandatory: boolean;
    requiredMedia: string;
    sortOrder: number;
  }>;
  amcContractId?: string;
  vendorId?: string;
}) {
  if (data.technicianId && data.scheduledStart && data.scheduledEnd) {
    const conflicts = await checkTechnicianConflict(
      data.technicianId,
      data.scheduledStart,
      data.scheduledEnd
    );
    if (conflicts.length > 0) {
      throw new Error(`Technician has a scheduling conflict during this time: ${conflicts.map(c => `${c.jobType.name} at ${c.outlet.name}`).join(', ')}`);
    }
  }

  const state: JobState = (data.technicianId || data.vendorId) ? 'Assigned' : data.isExternal ? 'Created' : 'Created';

  // AMC Validation
  if (data.amcContractId) {
    const amc = await prisma.aMCContract.findUnique({ 
      where: { id: data.amcContractId },
      include: { outlets: { select: { id: true } } }
    });
    if (!amc || (!amc.isGlobal && !amc.outlets.some(o => o.id === data.outletId))) {
      throw new Error('Invalid AMC Contract selected.');
    }
    if (amc.status !== 'Active' || amc.usedServices >= amc.totalServices) {
      throw new Error('Selected AMC Contract is inactive or has exhausted its available services.');
    }
  }

  // Generate OTPs for assigned jobs (both internal AND external with direct assignment)
  let startOtp = null;
  let happyCode = null;
  let unhappyCode = null;
  let otpExpiresAt = null;

  if (data.technicianId) {
    startOtp = Math.floor(1000 + Math.random() * 9000).toString();
    happyCode = Math.floor(1000 + Math.random() * 9000).toString();
    unhappyCode = Math.floor(1000 + Math.random() * 9000).toString();
    // Read OTP expiry from settings, fallback to 10 min (spec default)
    const { getSettingValue } = await import('@/lib/db/settings');
    const otpExpiryMin = parseInt((await getSettingValue('otpExpiry')) || '10', 10);
    otpExpiresAt = new Date(Date.now() + otpExpiryMin * 60000);
  }

  let scheduledDuration: string | undefined = undefined;
  if (data.scheduledStart && data.scheduledEnd && data.scheduledEnd > data.scheduledStart) {
    const diffMs = data.scheduledEnd.getTime() - data.scheduledStart.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const days = Math.floor(diffMins / (24 * 60));
    const hours = Math.floor((diffMins % (24 * 60)) / 60);
    const mins = diffMins % 60;
    const parts = [];
    if (days > 0) parts.push(`${days} day${days > 1 ? 's' : ''}`);
    if (hours > 0) parts.push(`${hours} hr${hours > 1 ? 's' : ''}`);
    if (mins > 0) parts.push(`${mins} min`);
    scheduledDuration = parts.join(' ');
  }

  const job = await prisma.$transaction(async (tx) => {
    const created = await tx.job.create({
      data: {
        outletId: data.outletId,
        jobTypeId: data.jobTypeId,
        priority: data.priority,
        scheduledStart: data.scheduledStart,
        scheduledEnd: data.scheduledEnd,
        scheduledDuration,
        description: data.description,
        isExternal: data.isExternal,
        technicianId: data.technicianId,
        createdBy: data.createdBy,
        externalTicketId: data.externalTicketId,
        externalTicketNo: data.externalTicketNo,
        externalTicketData: data.externalTicketData,
        amcContractId: data.amcContractId,
        vendorId: data.vendorId,
        state,
        startOtp,
        happyCode,
        unhappyCode,
        otpExpiresAt,
        events: {
          create: { actorId: data.createdBy, eventType: 'Created' },
        },
        ...(data.tasks && data.tasks.length > 0 ? {
          tasks: {
            create: data.tasks.map((task, idx) => ({
              title: task.title,
              description: task.description,
              isMandatory: task.isMandatory,
              requiredMedia: (task.requiredMedia?.toLowerCase() || 'none') as any,
              sortOrder: task.sortOrder ?? idx,
            }))
          }
        } : {})
      },
      include: {
        outlet: { select: { id: true, name: true } },
        jobType: { select: { id: true, name: true } },
      },
    });

    // If assigned (internal or registered external), add assignment event
    if (data.technicianId) {
      await tx.jobEvent.create({
        data: {
          jobId: created.id,
          actorId: data.createdBy,
          eventType: 'StateChanged',
          details: { from: 'Created', to: 'Assigned' },
        },
      });
    }

    // If external WITHOUT a direct tech assignment, create QR onboard token
    if (data.isExternal && !data.technicianId) {
      await tx.onboardToken.create({
        data: {
          jobId: created.id,
          expiresAt: new Date(Date.now() + 24 * 3600000), // 24 hours per spec
        },
      });

      await tx.job.update({
        where: { id: created.id },
        data: { state: 'QRIssued' },
      });

      await tx.jobEvent.create({
        data: {
          jobId: created.id,
          actorId: data.createdBy,
          eventType: 'StateChanged',
          details: { from: 'Created', to: 'QRIssued' },
        },
      });
    }

    if (data.amcContractId) {
      await tx.aMCContract.update({
        where: { id: data.amcContractId },
        data: { usedServices: { increment: 1 } },
      });
    }

    return created;
  });

  // Fire notification triggers AFTER transaction commits
  if (data.technicianId) {
    const { onJobAssigned, onOtpGenerated, onCodesGenerated } = await import('@/lib/notifications/triggers');
    await onJobAssigned(job.id, data.technicianId);
    if (startOtp) {
      await onOtpGenerated(job.id, data.outletId, startOtp);
    }
    if (happyCode && unhappyCode) {
      await onCodesGenerated(job.id, data.outletId, happyCode, unhappyCode);
    }
  }

  if (data.isExternal && !data.technicianId) {
    const { onQRIssued } = await import('@/lib/notifications/triggers');
    const token = await prisma.onboardToken.findUnique({ where: { jobId: job.id } });
    if (token) {
      const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
      await onQRIssued(job.id, data.outletId, `${baseUrl}/vendor-portal/${token.token}`);
    }
  }

  return job;
}

export async function updateJobState(
  jobId: string,
  newState: JobState,
  actorId: string,
  details?: Record<string, unknown>
) {
  const job = await prisma.job.findUniqueOrThrow({ where: { id: jobId } });

  // Terminal state guard — no transitions from Completed or Cancelled
  if (TERMINAL_STATES.includes(job.state)) {
    throw new Error(`Cannot transition from terminal state '${job.state}'`);
  }

  await prisma.jobEvent.create({
    data: {
      jobId,
      actorId,
      eventType: 'StateChanged',
      details: { from: job.state, to: newState, ...details },
    },
  });

  return prisma.job.update({
    where: { id: jobId },
    data: { state: newState },
  });
}

export async function assignTechnician(jobId: string, technicianId: string, actorId: string) {
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  
  if (job?.scheduledStart && job?.scheduledEnd) {
    const conflicts = await checkTechnicianConflict(
      technicianId,
      job.scheduledStart,
      job.scheduledEnd,
      jobId
    );
    if (conflicts.length > 0) {
      throw new Error(`Technician has a scheduling conflict during this time: ${conflicts.map(c => `${c.jobType.name} at ${c.outlet.name}`).join(', ')}`);
    }
  }
  
  let startOtp = job?.startOtp;
  let happyCode = job?.happyCode;
  let unhappyCode = job?.unhappyCode;
  let otpExpiresAt = job?.otpExpiresAt;

  if (!startOtp) {
    startOtp = Math.floor(1000 + Math.random() * 9000).toString();
    happyCode = Math.floor(1000 + Math.random() * 9000).toString();
    unhappyCode = Math.floor(1000 + Math.random() * 9000).toString();
    const { getSettingValue } = await import('@/lib/db/settings');
    const otpExpiryMin = parseInt((await getSettingValue('otpExpiry')) || '10', 10);
    otpExpiresAt = new Date(Date.now() + otpExpiryMin * 60000);
  }

  await prisma.jobEvent.create({
    data: {
      jobId,
      actorId,
      eventType: 'TechnicianAssigned',
      details: { technicianId },
    },
  });

  const updatedJob = await prisma.job.update({
    where: { id: jobId },
    data: { 
      technicianId, 
      state: 'Assigned',
      startOtp,
      happyCode,
      unhappyCode,
      otpExpiresAt,
    },
  });

  // Fire notification triggers
  const { onJobAssigned, onJobReassigned, onOtpGenerated, onCodesGenerated } = await import('@/lib/notifications/triggers');
  const oldTechId = job?.technicianId;
  if (oldTechId && oldTechId !== technicianId) {
    await onJobReassigned(jobId, oldTechId, technicianId);
  } else {
    await onJobAssigned(jobId, technicianId);
  }
  if (startOtp && job?.outletId) {
    await onOtpGenerated(jobId, job.outletId, startOtp);
  }
  if (happyCode && unhappyCode && job?.outletId) {
    await onCodesGenerated(jobId, job.outletId, happyCode, unhappyCode);
  }

  return updatedJob;
}

export async function assignExternalTechnician(jobId: string, externalTechnicianId: string, actorId: string) {
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  
  if (!job) throw new Error('Job not found');

  await prisma.jobEvent.create({
    data: {
      jobId,
      actorId,
      eventType: 'StateChanged',
      details: { externalTechnicianId, from: job.state, to: 'Assigned' },
    },
  });

  return prisma.job.update({
    where: { id: jobId },
    data: { 
      externalTechnician: {
        connect: { id: externalTechnicianId }
      },
      state: 'Assigned',
    },
  });
}

export async function getJobStats(outletIds?: string[]) {
  const where = outletIds?.length ? { outletId: { in: outletIds } } : {};

  const [total, byState, avgRating, completed] = await Promise.all([
    prisma.job.count({ where }),
    prisma.job.groupBy({
      by: ['state'],
      where,
      _count: { id: true },
    }),
    prisma.job.aggregate({
      where: { ...where, rating: { not: null } },
      _avg: { rating: true },
    }),
    prisma.job.count({ where: { ...where, state: 'Completed' } }),
  ]);

  return {
    total,
    completed,
    avgRating: avgRating._avg.rating ?? 0,
    byState: byState.reduce(
      (acc, item) => ({ ...acc, [item.state]: item._count.id }),
      {} as Record<string, number>
    ),
  };
}

/**
 * Cancel a job from any cancellable state.
 */
export async function cancelJob(jobId: string, actorId: string, reason?: string) {
  const job = await prisma.job.findUniqueOrThrow({ where: { id: jobId } });

  if (!CANCELLABLE_STATES.includes(job.state)) {
    throw new Error(`Cannot cancel job in state '${job.state}'`);
  }

  await prisma.jobEvent.create({
    data: {
      jobId,
      actorId,
      eventType: 'Cancelled',
      details: { from: job.state, to: 'Cancelled', reason },
    },
  });

  return prisma.$transaction(async (tx) => {
    const cancelledJob = await tx.job.update({
      where: { id: jobId },
      data: { state: 'Cancelled' },
    });

    if (job.amcContractId) {
      await tx.aMCContract.update({
        where: { id: job.amcContractId },
        data: { usedServices: { decrement: 1 } },
      });
    }

    return cancelledJob;
  });
}
