import { prisma } from '@/lib/prisma';
import { JobState } from '@prisma/client';

export async function getExternalJobByToken(token: string) {
  const record = await prisma.onboardToken.findUnique({
    where: { token },
    include: {
      job: {
        include: {
          outlet: { select: { name: true, address: true, primaryPhone: true } },
          jobType: { select: { name: true } },
          vendor: { select: { name: true } },
          externalTechnician: true,
          tasks: {
            orderBy: { sortOrder: 'asc' },
            include: { mediaAssets: true },
          },
          invoices: true,
          payment: true,
        },
      },
    },
  });

  if (!record) return null;
  return JSON.parse(JSON.stringify(record));
}

export async function advanceExternalJobState(
  token: string, 
  newState: JobState, 
  otp?: string,
  completionData?: { type: 'Partial' | 'Incomplete'; notes: string; mediaBase64?: string }
) {
  const record = await prisma.onboardToken.findUniqueOrThrow({
    where: { token },
    include: { job: { select: { id: true, createdBy: true, state: true, startOtp: true, happyCode: true, unhappyCode: true, externalTechnician: true, tasks: { where: { isMandatory: true }, select: { id: true, status: true } } } } }
  });

  const validTransitions: Record<string, string[]> = {
    Onboarded: ['EnRoute', 'OnSite', 'InProgress', 'Cancelled'],
    EnRoute: ['OnSite', 'Cancelled'],
    OnSite: ['InProgress', 'Cancelled'],
    InProgress: ['AwaitingConfirmation', 'Cancelled'],
    AwaitingConfirmation: ['Completed'],
  };

  // Terminal state guard
  const terminalStates = ['Completed', 'Cancelled'];
  if (terminalStates.includes(record.job.state)) {
    throw new Error(`Job is already in terminal state '${record.job.state}'`);
  }

  const allowed = validTransitions[record.job.state];
  if (!allowed || !allowed.includes(newState)) {
    throw new Error(`Invalid state transition from '${record.job.state}' to '${newState}'`);
  }

  // Check mandatory tasks when finishing work
  if (newState === 'AwaitingConfirmation') {
    if (!completionData) {
      const incompleteMandatory = record.job.tasks.some(
        (t: any) => t.status !== 'completed' && t.status !== 'skipped'
      );
      if (incompleteMandatory) {
        throw new Error('All mandatory tasks must be completed before finishing work');
      }
    }
  }

  // OTP validation for start work
  if (newState === 'InProgress' && record.job.startOtp) {
    if (!otp) {
      throw new Error('Start OTP is required to begin work');
    }
    if (otp !== record.job.startOtp) {
      throw new Error('Invalid Start OTP');
    }
  }

  // OTP validation for completion
  let completionOutcome: string | undefined;
  if (newState === 'Completed') {
    if (!otp) {
      throw new Error('Completion OTP is required');
    }
    if (otp === record.job.happyCode) {
      completionOutcome = 'satisfied';
    } else if (otp === record.job.unhappyCode) {
      completionOutcome = 'unsatisfied';
    } else {
      throw new Error('Invalid completion OTP');
    }
  }

  // Auto-mark job as Partial if any task is skipped
  let finalCompletionType = completionData?.type;
  if (newState === 'AwaitingConfirmation' && !finalCompletionType) {
    const hasSkippedTasks = record.job.tasks.some((t: any) => t.status === 'skipped');
    if (hasSkippedTasks) {
      finalCompletionType = 'Partial';
    }
  }

  const updated = await prisma.job.update({
    where: { id: record.jobId },
    data: {
      state: newState,
      ...(completionOutcome ? { completionOutcome } : {}),
      ...((finalCompletionType || completionData?.notes) ? {
        ...(finalCompletionType ? { completionType: finalCompletionType } : {}),
        ...(completionData?.notes ? { completionNotes: completionData.notes } : {}),
      } : {}),
    },
  });

  if (completionData?.mediaBase64) {
    await prisma.mediaAsset.create({
      data: {
        url: completionData.mediaBase64,
        type: 'image',
        jobId: record.jobId,
        uploadedBy: record.job.createdBy,
      },
    });
  }

  const techName = record.job.externalTechnician?.name || 'External Technician';

  // Create event
  await prisma.jobEvent.create({
    data: {
      jobId: record.jobId,
      actorId: record.job.createdBy,
      eventType: 'StateChanged',
      details: { from: record.job.state, to: newState, updatedBy: techName },
    },
  });

  return updated;
}

export async function completeExternalTaskItem(token: string, taskItemId: string, notes?: string, mediaUrl?: string) {
  const record = await prisma.onboardToken.findUniqueOrThrow({
    where: { token },
    include: { job: { select: { id: true, createdBy: true, externalTechnician: true } } }
  });

  const updated = await prisma.taskItem.update({
    where: { 
      id: taskItemId,
      jobId: record.jobId // Ensure it belongs to this job
    },
    data: {
      status: 'completed',
      notes: notes || undefined,
      completedAt: new Date(),
    },
  });

  if (mediaUrl) {
    await prisma.mediaAsset.create({
      data: {
        url: mediaUrl,
        type: 'image',
        jobId: record.jobId,
        taskItemId: taskItemId,
        uploadedBy: record.job.createdBy, // Since external tech doesn't have a UserId
      },
    });
  }

  const techName = record.job.externalTechnician?.name || 'External Technician';

  await prisma.jobEvent.create({
    data: {
      jobId: record.jobId,
      actorId: record.job.createdBy,
      eventType: 'TaskItemCompleted',
      details: { taskItemId, updatedBy: techName },
    },
  });

  return updated;
}

export async function skipExternalTaskItem(token: string, taskItemId: string, notes: string, mediaUrl: string) {
  const record = await prisma.onboardToken.findUniqueOrThrow({
    where: { token },
    include: { job: { select: { id: true, createdBy: true, externalTechnician: true } } }
  });

  const updated = await prisma.taskItem.update({
    where: { 
      id: taskItemId,
      jobId: record.jobId
    },
    data: {
      status: 'skipped',
      notes: notes,
      completedAt: new Date(),
    },
  });

  if (mediaUrl) {
    await prisma.mediaAsset.create({
      data: {
        url: mediaUrl,
        type: 'image',
        jobId: record.jobId,
        taskItemId: taskItemId,
        uploadedBy: record.job.createdBy,
      },
    });
  }

  const techName = record.job.externalTechnician?.name || 'External Technician';

  await prisma.jobEvent.create({
    data: {
      jobId: record.jobId,
      actorId: record.job.createdBy,
      eventType: 'TaskItemSkipped',
      details: { taskItemId, reason: notes, updatedBy: techName },
    },
  });

  return updated;
}
