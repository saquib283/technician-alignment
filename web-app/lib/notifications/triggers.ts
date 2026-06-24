import { prisma } from '@/lib/prisma';
import { sendNotification, sendBulkNotification } from './index';
import { getSettingValue } from '@/lib/db/settings';

/**
 * Trigger: Job assigned to a technician
 */
export async function onJobAssigned(jobId: string, technicianId: string) {
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: {
      id: true,
      outlet: { select: { name: true } },
      jobType: { select: { name: true } },
      scheduledStart: true,
      priority: true,
    },
  });
  if (!job) return;

  await sendNotification({
    userId: technicianId,
    type: 'JobAssigned',
    title: 'New Job Assigned',
    body: `You have been assigned a ${job.jobType.name} job at ${job.outlet.name}. Priority: ${job.priority}.`,
    data: { jobId },
    channels: ['in_app', 'push'],
  });
}

/**
 * Trigger: Job reassigned from one tech to another
 */
export async function onJobReassigned(jobId: string, oldTechId: string, newTechId: string) {
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: { outlet: { select: { name: true } }, jobType: { select: { name: true } } },
  });
  if (!job) return;

  await sendNotification({
    userId: oldTechId,
    type: 'JobReassigned',
    title: 'Job Reassigned',
    body: `The ${job.jobType.name} job at ${job.outlet.name} has been reassigned to another technician.`,
    data: { jobId },
    channels: ['in_app', 'push'],
  });

  await sendNotification({
    userId: newTechId,
    type: 'JobAssigned',
    title: 'New Job Assigned (Reassigned)',
    body: `You have been assigned a ${job.jobType.name} job at ${job.outlet.name} (reassigned from another technician).`,
    data: { jobId },
    channels: ['in_app', 'push'],
  });
}

/**
 * Trigger: OTP generated for a job — notify outlet user
 */
export async function onOtpGenerated(jobId: string, outletId: string, otp: string) {
  // Find outlet users for this outlet
  const outletUsers = await prisma.user.findMany({
    where: { outletId, role: 'outlet', active: true },
    select: { id: true },
  });

  for (const user of outletUsers) {
    await sendNotification({
      userId: user.id,
      type: 'OtpGenerated',
      title: 'Job OTP Generated',
      body: `The start OTP for your job is: ${otp}. Share this with the technician when they arrive.`,
      data: { jobId, otp },
      channels: ['in_app', 'sms', 'email'],
    });
  }
}

/**
 * Trigger: Happy/Unhappy codes generated — notify outlet user
 */
export async function onCodesGenerated(jobId: string, outletId: string, happyCode: string, unhappyCode: string) {
  const outletUsers = await prisma.user.findMany({
    where: { outletId, role: 'outlet', active: true },
    select: { id: true },
  });

  for (const user of outletUsers) {
    await sendNotification({
      userId: user.id,
      type: 'CodesGenerated',
      title: 'Job Satisfaction Codes',
      body: `Satisfaction code: ${happyCode} (if satisfied), Rejection code: ${unhappyCode} (if not). Share the appropriate code with the technician at job completion.`,
      data: { jobId, happyCode, unhappyCode },
      channels: ['in_app', 'sms', 'email'],
    });
  }
}

/**
 * Trigger: External technician onboarded — notify outlet
 */
export async function onExternalOnboarded(jobId: string, outletId: string, techName: string, startOtp?: string) {
  const outletUsers = await prisma.user.findMany({
    where: { outletId, role: 'outlet', active: true },
    select: { id: true },
  });

  await sendBulkNotification(
    outletUsers.map((u) => u.id),
    'ExternalOnboarded',
    'External Technician Arrived',
    `${techName} has completed the onboarding process and is ready to start work.${startOtp ? ` Please provide them with the Start OTP: ${startOtp}` : ''}`,
    { jobId },
    ['in_app']
  );
}

/**
 * Trigger: Job completed with unsatisfied outcome — notify Ops + Admin
 */
export async function onJobUnsatisfied(jobId: string) {
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: { outlet: { select: { name: true } }, jobType: { select: { name: true } }, technician: { select: { name: true } } },
  });
  if (!job) return;

  const opsAndAdmins = await prisma.user.findMany({
    where: { role: { in: ['admin', 'operations'] }, active: true },
    select: { id: true },
  });

  await sendBulkNotification(
    opsAndAdmins.map((u) => u.id),
    'JobUnsatisfied',
    '⚠️ Unsatisfied Job Completion',
    `Job at ${job.outlet.name} (${job.jobType.name}) was completed with UNSATISFIED outcome. Tech: ${job.technician?.name || 'External'}. Please review.`,
    { jobId },
    ['in_app', 'email']
  );
}

/**
 * Trigger: Low rating submitted — notify Ops + Admin
 */
export async function onLowRating(jobId: string, rating: number) {
  const threshold = parseInt((await getSettingValue('lowRatingThreshold')) || '2', 10);
  if (rating > threshold) return;

  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: { outlet: { select: { name: true } }, technician: { select: { name: true } } },
  });
  if (!job) return;

  const opsAndAdmins = await prisma.user.findMany({
    where: { role: { in: ['admin', 'operations'] }, active: true },
    select: { id: true },
  });

  await sendBulkNotification(
    opsAndAdmins.map((u) => u.id),
    'LowRating',
    '⚠️ Low Rating Alert',
    `Job at ${job.outlet.name} received a ${rating}-star rating. Tech: ${job.technician?.name || 'External'}. Please investigate.`,
    { jobId, rating },
    ['in_app', 'email']
  );
}

/**
 * Trigger: QR code issued for external tech — notify outlet with QR URL
 */
export async function onQRIssued(jobId: string, outletId: string, qrUrl: string) {
  const outletUsers = await prisma.user.findMany({
    where: { outletId, role: 'outlet', active: true },
    select: { id: true },
  });

  await sendBulkNotification(
    outletUsers.map((u) => u.id),
    'General',
    'External Technician QR Code',
    `A QR code has been generated for the external technician job. Share this link: ${qrUrl}`,
    { jobId, qrUrl },
    ['in_app', 'email', 'sms']
  );
}
