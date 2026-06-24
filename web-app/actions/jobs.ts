'use server';

import { auth } from '@/lib/auth';
import { createJob, updateJobState, assignTechnician, cancelJob } from '@/lib/db/jobs';
import { JobPriority, JobState, CompletionType } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { createAuditLog } from '@/lib/audit';


export async function getJobDetailsAction(jobId: string) {
  const session = await auth();
  if (!session?.user) return { error: 'Unauthorized' };

  try {
    const { prisma } = await import('@/lib/prisma');
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      include: {
        outlet: true,
        jobType: true,
        technician: true,
        externalTechnician: true,
        onboardToken: true,
        events: {
          orderBy: { timestamp: 'desc' },
          include: { actor: { select: { name: true, role: true } } }
        },
        tasks: {
          orderBy: { sortOrder: 'asc' },
          include: { mediaAssets: true }
        },
        amcContract: {
          include: {
            vendor: { select: { id: true, name: true } },
          },
        },
        vendor: { select: { id: true, name: true } },
        payment: true,
        invoices: {
          orderBy: { createdAt: 'desc' },
          include: { uploader: { select: { name: true } } },
        },
        amcConsumptions: {
          orderBy: { createdAt: 'desc' },
        },
      }
    });

    if (!job) {
      return { error: 'Job not found' };
    }

    // Outlet user data isolation — can only view jobs for their own outlet
    if (session.user.role === 'outlet' && job.outletId !== session.user.outletId) {
      return { error: 'Unauthorized: This job belongs to a different outlet' };
    }

    // Sub-Admin scope enforcement — can only view jobs for scoped outlets
    if (session.user.role === 'sub_admin') {
      const scopedIds = session.user.scopedOutletIds || [];
      if (scopedIds.length > 0 && !scopedIds.includes(job.outletId)) {
        return { error: 'Unauthorized: This job is outside your managed outlets' };
      }
    }

    return { job };
  } catch (error) {
    console.error('Failed to fetch job details:', error);
    return { error: 'Failed to fetch job details' };
  }
}

export async function updateJobStateAction(jobId: string, newState: string) {
  const session = await auth();
  if (!session?.user) return { success: false, error: 'Unauthorized' };

  try {
    await updateJobState(jobId, newState as JobState, session.user.id);
    revalidatePath('/jobs');
    revalidatePath(`/jobs/${jobId}`);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error?.message || 'Failed to update job state' };
  }
}

export async function assignExternalTechnicianAction(jobId: string, externalTechnicianId: string) {
  const session = await auth();
  if (!session?.user || session.user.role !== 'vendor') return { success: false, error: 'Unauthorized' };

  try {
    const { prisma } = await import('@/lib/prisma');
    
    // Validate vendor owns the job
    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job || job.vendorId !== session.user.vendorId) {
      return { success: false, error: 'Job not found or unauthorized' };
    }

    // Validate external technician belongs to the vendor
    const extTech = await prisma.externalTechnician.findUnique({ where: { id: externalTechnicianId } });
    if (!extTech || extTech.vendorId !== session.user.vendorId) {
      return { success: false, error: 'Invalid technician' };
    }

    await prisma.$transaction(async (tx) => {
      await tx.job.update({
        where: { id: jobId },
        data: {
          externalTechnician: {
            connect: { id: externalTechnicianId }
          },
          state: 'Assigned'
        }
      });
      await createAuditLog({
        actorId: session.user.id,
        action: 'TechnicianAssigned',
        targetType: 'Job',
        targetId: jobId,
        after: { externalTechnicianId }
      });
    });

    revalidatePath('/vendor/jobs');
    revalidatePath(`/vendor/jobs/${jobId}`);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error?.message || 'Failed to assign technician' };
  }
}

export async function cancelJobAction(jobId: string, reason?: string) {
  const session = await auth();
  if (!session?.user) return { success: false, error: 'Unauthorized' };

  // Only ops/admin/sub_admin can cancel from the portal
  if (!['admin', 'sub_admin', 'operations'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    await cancelJob(jobId, session.user.id, reason);

    await createAuditLog({
      actorId: session.user.id,
      action: 'JobCancelled',
      targetType: 'Job',
      targetId: jobId,
      after: { reason },
    });

    import('@/lib/ticket-sync').then(({ syncJobCancellation }) => {
      syncJobCancellation(jobId, session.user.id, reason).catch(() => {});
    }).catch(() => {});

    revalidatePath('/jobs');
    revalidatePath('/dashboard');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to cancel job' };
  }
}

export async function optOutAndPayAction(jobId: string, formData: FormData) {
  const session = await auth();
  if (!session?.user) return { success: false, error: 'Unauthorized' };

  try {
    const amountStr = formData.get('amount') as string;
    const amount = parseFloat(amountStr);
    const paymentMethod = formData.get('paymentMethod') as string;
    const paidBy = formData.get('paidBy') as string | null;
    const referenceNumber = formData.get('referenceNumber') as string | null;
    const paymentDateStr = formData.get('paymentDate') as string | null;
    const remarks = formData.get('remarks') as string | null;
    const file = formData.get('paymentProof') as File | null;

    if (isNaN(amount) || amount <= 0) return { success: false, error: 'Invalid amount' };
    if (!paymentMethod) return { success: false, error: 'Payment method is required' };

    const { prisma } = await import('@/lib/prisma');
    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job) return { success: false, error: 'Job not found' };

    const paymentDate = paymentDateStr ? new Date(paymentDateStr) : new Date();

    const result = await prisma.$transaction(async (tx) => {
      await tx.job.update({
        where: { id: jobId },
        data: { isAmcOptOut: true, amcContractId: null },
      });

      const payment = await tx.payment.create({
        data: {
          jobId,
          amount,
          paymentMethod,
          paidBy: paidBy || null,
          referenceNumber: referenceNumber || null,
          paymentDate,
          remarks: remarks || null,
        }
      });

      let fileUrl = null;
      if (file && file.size > 0) {
        const { writeFile, mkdir } = await import('fs/promises');
        const { join } = await import('path');
        const uploadDir = join(process.cwd(), 'public', 'uploads', 'payments');
        await mkdir(uploadDir, { recursive: true });

        const bytes = await file.arrayBuffer();
        const fileName = `${Date.now()}-${file.name.replace(/\s/g, '_')}`;
        await writeFile(join(uploadDir, fileName), Buffer.from(bytes));
        fileUrl = `/uploads/payments/${fileName}`;

        await tx.paymentDocument.create({
          data: {
            paymentId: payment.id,
            fileName: file.name,
            fileUrl,
          },
        });
      }

      return { payment, fileUrl };
    });

    await createAuditLog({
      actorId: session.user.id,
      action: 'AmcOptOutAndPaid',
      targetType: 'Job',
      targetId: jobId,
      after: { isAmcOptOut: true, payment: { amount, paymentMethod, paidBy, referenceNumber, paymentDate, remarks }, paymentProofUrl: result.fileUrl },
    });

    revalidatePath('/jobs');
    revalidatePath(`/jobs/${jobId}`);
    return { success: true };
  } catch (error: any) {
    console.error('optOutAndPay error', error);
    return { success: false, error: 'Failed to process AMC opt-out and payment' };
  }
}

export async function assignTechnicianAction(jobId: string, technicianId: string) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'operations', 'outlet'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const { prisma } = await import('@/lib/prisma');
    const job = await prisma.job.findUnique({ where: { id: jobId } });
    
    // Check conflicts (doesn't block, but for backend logging if needed)
    if (job?.scheduledStart && job?.scheduledEnd) {
      const { checkTechnicianConflict } = await import('@/lib/db/jobs');
      const conflicts = await checkTechnicianConflict(technicianId, job.scheduledStart, job.scheduledEnd, jobId);
      if (conflicts.length > 0) {
        console.warn(`Admin assigned job ${jobId} despite conflicts with ${conflicts.length} other jobs.`);
      }
    }

    await assignTechnician(jobId, technicianId, session.user.id);
    
    import('@/lib/ticket-sync').then(({ syncJobAssignment }) => {
      syncJobAssignment(jobId, true).catch(() => {});
    }).catch(() => {});
    revalidatePath('/jobs');
    revalidatePath(`/jobs/${jobId}`);
    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to assign technician' };
  }
}

export async function checkTechnicianConflictAction(technicianId: string, start: string, end: string, excludeJobId?: string) {
  const session = await auth();
  if (!session?.user) return { success: false, error: 'Unauthorized' };
  
  try {
    const { checkTechnicianConflict } = await import('@/lib/db/jobs');
    const conflicts = await checkTechnicianConflict(technicianId, new Date(start), new Date(end), excludeJobId);
    return { success: true, conflicts };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function submitRatingAction(jobId: string, rating: number, comment?: string) {
  const session = await auth();
  if (!session?.user) return { success: false, error: 'Unauthorized' };

  try {
    const { prisma } = await import('@/lib/prisma');
    await prisma.jobEvent.create({
      data: {
        jobId,
        actorId: session.user.id,
        eventType: 'Rated',
        details: { rating, comment },
      },
    });

    await prisma.job.update({
      where: { id: jobId },
      data: { 
        rating, 
        ratingComment: comment,
        state: 'Completed',
        completionOutcome: rating >= 3 ? 'satisfied' : 'unsatisfied'
      },
    });

    // Deduct AMC service if applicable
    const completedJob = await prisma.job.findUnique({
      where: { id: jobId },
      select: { technicianId: true, amcContractId: true, isAmcOptOut: true, vendorId: true },
    });

    if (completedJob?.amcContractId && !completedJob.isAmcOptOut) {
      try {
        const { deductAMCService } = await import('@/lib/db/amc');
        await deductAMCService({
          amcContractId: completedJob.amcContractId,
          jobId,
          technicianId: completedJob.technicianId || undefined,
          vendorId: completedJob.vendorId || undefined,
          remarks: `Service deducted on job completion (Rating: ${rating}/5)`,
        });
      } catch (amcError) {
        console.error('[AMC] Failed to deduct service:', amcError);
        // Don't fail the rating — AMC deduction is secondary
      }
    }

    // Update technician's average rating
    if (completedJob?.technicianId) {
      const ratingAgg = await prisma.job.aggregate({
        where: { technicianId: completedJob.technicianId, rating: { not: null } },
        _avg: { rating: true },
      });
      if (ratingAgg._avg.rating !== null) {
        await prisma.user.update({
          where: { id: completedJob.technicianId },
          data: { ratingAvg: ratingAgg._avg.rating },
        });
      }
    }

    // Fire notification triggers for low ratings / unsatisfied outcomes
    const completionOutcome = rating >= 3 ? 'satisfied' : 'unsatisfied';
    if (completionOutcome === 'unsatisfied') {
      const { onJobUnsatisfied } = await import('@/lib/notifications/triggers');
      await onJobUnsatisfied(jobId);
    }
    const { onLowRating } = await import('@/lib/notifications/triggers');
    await onLowRating(jobId, rating);

    // Sync completion to external ticketing system (fire-and-forget)
    import('@/lib/ticket-sync').then(({ syncJobCompletion }) => {
      syncJobCompletion(jobId, completionOutcome, rating).catch(() => {});
    }).catch(() => {});

    revalidatePath('/jobs');
    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to submit rating' };
  }
}

export async function submitCompletionTypeAction(jobId: string, completionType: string, notes?: string) {
  const session = await auth();
  if (!session?.user) return { success: false, error: 'Unauthorized' };

  try {
    const { prisma } = await import('@/lib/prisma');
    await prisma.job.update({
      where: { id: jobId },
      data: {
        completionType: completionType as CompletionType,
        completionNotes: notes,
      },
    });
    revalidatePath(`/jobs/${jobId}`);
    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to submit completion type' };
  }
}

// ─── Create Job from External Ticket ────────────────────────

export async function createJobFromTicketAction(data: {
  externalTicketId: number;
  externalTicketNo: string;
  externalTicketData: any;
  outletId: string;
  jobTypeId: string;
  priority: string;
  scheduledStart?: string;
  scheduledEnd?: string;
  description: string;
  isExternal: boolean;
  technicianId?: string;
  vendorId?: string;
  tasks?: Array<{
    title: string;
    description?: string;
    isMandatory: boolean;
    requiredMedia: string;
    sortOrder: number;
  }>;
  amcContractId?: string;
}) {
  const session = await auth();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  // Only ops/admin/sub_admin can create jobs from tickets
  if (!['admin', 'sub_admin', 'operations'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized: You do not have permission to import tickets' };
  }

  // Sub-Admin scope enforcement
  if (session.user.role === 'sub_admin') {
    const scopedIds = session.user.scopedOutletIds || [];
    if (scopedIds.length > 0 && !scopedIds.includes(data.outletId)) {
      return { success: false, error: 'You do not have permission to create jobs for this outlet' };
    }
  }

  try {
    // We now allow multiple jobs per ticket, so the duplicate check is removed.

    const job = await createJob({
      outletId: data.outletId,
      jobTypeId: data.jobTypeId,
      priority: data.priority as JobPriority,
      scheduledStart: data.scheduledStart ? new Date(data.scheduledStart) : undefined,
      scheduledEnd: data.scheduledEnd ? new Date(data.scheduledEnd) : undefined,
      description: data.description,
      isExternal: data.isExternal,
      technicianId: data.technicianId,
      vendorId: data.vendorId,
      tasks: data.tasks,
      createdBy: session.user.id,
      externalTicketId: data.externalTicketId,
      externalTicketNo: data.externalTicketNo,
      externalTicketData: data.externalTicketData,
      amcContractId: data.amcContractId,
    });

    await createAuditLog({
      actorId: session.user.id,
      action: 'JobCreatedFromTicket',
      targetType: 'Job',
      targetId: job.id,
      after: { externalTicketId: data.externalTicketId, externalTicketNo: data.externalTicketNo },
    });

    if (data.technicianId) {
      import('@/lib/ticket-sync').then(({ syncJobAssignment }) => {
        syncJobAssignment(job.id, false).catch(() => {});
      }).catch(() => {});
    }

    if (data.amcContractId) {
      import('@/lib/ticket-sync').then(({ syncAmcUsage }) => {
        syncAmcUsage(job.id, data.amcContractId!).catch(() => {});
      }).catch(() => {});
    }

    revalidatePath('/jobs');
    return { success: true, jobId: job.id };
  } catch (error) {
    console.error('Failed to create job from ticket:', error);
    return { success: false, error: 'Failed to create job from ticket' };
  }
}

/**
 * External technician state update with optional OTP/code validation.
 * Used by the external tech portal for state transitions.
 */
export async function updateExternalTechJobStateAction(
  jobId: string,
  newState: string,
  otp?: string
) {
  const session = await auth();
  if (!session?.user) return { success: false, error: 'Unauthorized' };

  // Allow external_technician and vendor roles
  if (!['external_technician', 'vendor', 'admin', 'operations', 'sub_admin'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const { prisma } = await import('@/lib/prisma');

    const job = await prisma.job.findUnique({
      where: { id: jobId },
      include: {
        tasks: { where: { isMandatory: true }, select: { id: true, status: true } },
      },
    });

    if (!job) return { success: false, error: 'Job not found' };

    // Terminal state guard
    if (['Completed', 'Cancelled'].includes(job.state)) {
      return { success: false, error: `Job is already in terminal state '${job.state}'` };
    }

    // Task validation before finishing work
    if (newState === 'AwaitingConfirmation') {
      const incompleteMandatory = job.tasks.some(t => t.status !== 'completed');
      if (incompleteMandatory) {
        return { success: false, error: 'All mandatory tasks must be completed before finishing work' };
      }
    }

    // OTP/code validation for completion
    let completionOutcome: string | undefined;
    if (newState === 'Completed') {
      if (!otp) {
        return { success: false, error: 'Completion code is required' };
      }
      if (otp === job.happyCode) {
        completionOutcome = 'satisfied';
      } else if (otp === job.unhappyCode) {
        completionOutcome = 'unsatisfied';
      } else {
        return { success: false, error: 'Invalid completion code. Please check and try again.' };
      }
    }

    let durationToAdd = 0;

    await prisma.$transaction(async (tx) => {
      // Handle JobTimeEntry Tracking
      if (newState === 'InProgress') {
        if (job.state !== 'InProgress') {
          await tx.jobTimeEntry.create({
            data: {
              jobId,
              technicianId: session.user.id,
            }
          });
        }
      } else if (job.state === 'InProgress') {
        const openEntry = await tx.jobTimeEntry.findFirst({
          where: { jobId, technicianId: session.user.id, endTime: null },
          orderBy: { startTime: 'desc' },
        });
        
        if (openEntry) {
          const endTime = new Date();
          const durationMins = Math.max(1, Math.round((endTime.getTime() - openEntry.startTime.getTime()) / 60000));
          durationToAdd = durationMins;
          
          await tx.jobTimeEntry.update({
            where: { id: openEntry.id },
            data: { endTime, durationMins },
          });
        }
      }

      await tx.job.update({
        where: { id: jobId },
        data: {
          state: newState as JobState,
          ...(completionOutcome ? { completionOutcome } : {}),
          ...(durationToAdd > 0 ? { actualDuration: { increment: durationToAdd } } : {}),
        },
      });
      await tx.jobEvent.create({
        data: {
          jobId,
          actorId: session.user.id,
          eventType: newState === 'Cancelled' ? 'Cancelled' : 'StateChanged',
          details: { from: job.state, to: newState },
        },
      });

      // AMC auto-deduction on completion
      if (newState === 'Completed' && job.amcContractId) {
        const amc = await tx.aMCContract.findUnique({ where: { id: job.amcContractId } });
        if (amc && amc.usedServices < amc.totalServices) {
          const updateResult = await tx.aMCContract.updateMany({
            where: { id: job.amcContractId, usedServices: { lt: amc.totalServices } },
            data: { usedServices: { increment: 1 } },
          });

          if (updateResult.count > 0) {
            await tx.aMCServiceConsumption.create({
              data: {
                amcContractId: job.amcContractId,
                jobId,
                technicianId: job.technicianId,
                vendorId: job.vendorId,
                servicesUsed: 1,
                remarks: `Auto-deducted on external tech completion (${completionOutcome || 'completed'})`,
              },
            });
          }
        }
      }
    });

    revalidatePath('/external-tech/jobs');
    revalidatePath(`/external-tech/jobs/${jobId}`);
    return { success: true, completionOutcome };
  } catch (error: any) {
    console.error('External tech state update error:', error);
    return { success: false, error: error?.message || 'Failed to update job state' };
  }
}

/**
 * Update a task item's status (for external tech portal).
 */
export async function updateTaskStatusAction(
  jobId: string,
  taskItemId: string,
  status: 'completed' | 'pending' | 'skipped'
) {
  const session = await auth();
  if (!session?.user) return { success: false, error: 'Unauthorized' };

  try {
    const { prisma } = await import('@/lib/prisma');

    const task = await prisma.taskItem.findUnique({
      where: { id: taskItemId },
      select: { jobId: true },
    });

    if (!task || task.jobId !== jobId) {
      return { success: false, error: 'Task not found or does not belong to this job' };
    }

    await prisma.taskItem.update({
      where: { id: taskItemId },
      data: {
        status,
        ...(status === 'completed'
          ? { completedAt: new Date(), completedBy: session.user.id }
          : { completedAt: null, completedBy: null }),
      },
    });

    await prisma.jobEvent.create({
      data: {
        jobId,
        actorId: session.user.id,
        eventType: 'TaskUpdated',
        details: { taskItemId, status },
      },
    });

    revalidatePath(`/external-tech/jobs/${jobId}`);
    return { success: true };
  } catch (error: any) {
    console.error('Task update error:', error);
    return { success: false, error: error?.message || 'Failed to update task' };
  }
}

/**
 * Charge a completed vendor job against an AMC contract.
 * Creates an AMCServiceConsumption record and increments usedServices.
 */
export async function chargeFromAmcAction(jobId: string, amcContractId: string) {
  const session = await auth();
  if (!session?.user) return { success: false, error: 'Unauthorized' };

  if (!['admin', 'operations', 'sub_admin', 'outlet'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const { prisma } = await import('@/lib/prisma');

    const amc = await prisma.aMCContract.findUnique({ where: { id: amcContractId } });
    if (!amc) return { success: false, error: 'AMC contract not found' };
    if (amc.status !== 'Active') return { success: false, error: 'AMC contract is not active' };
    if (amc.usedServices >= amc.totalServices) {
      return { success: false, error: 'No remaining services on this contract' };
    }

    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job) return { success: false, error: 'Job not found' };

    await prisma.$transaction(async (tx) => {
      const updateResult = await tx.aMCContract.updateMany({
        where: { id: amcContractId, usedServices: { lt: amc.totalServices } },
        data: { usedServices: { increment: 1 } },
      });

      if (updateResult.count === 0) {
        throw new Error('AMC contract services exhausted concurrently');
      }

      await tx.job.update({
        where: { id: jobId },
        data: { amcContractId, isAmcOptOut: false },
      });

      await tx.aMCServiceConsumption.create({
        data: {
          amcContractId,
          jobId,
          technicianId: job.technicianId,
          vendorId: job.vendorId,
          servicesUsed: 1,
          remarks: `Service charged successfully`,
        },
      });
    });

    await createAuditLog({
      actorId: session.user.id,
      action: 'AMCServiceConsumed',
      targetType: 'AMCContract',
      targetId: amcContractId,
      after: { jobId, servicesUsed: amc.usedServices + 1, totalServices: amc.totalServices },
    });

    revalidatePath(`/jobs/${jobId}`);
    revalidatePath(`/amc/${amcContractId}`);
    return { success: true, remainingServices: amc.totalServices - amc.usedServices - 1 };
  } catch (error: any) {
    console.error('AMC charge error:', error);
    return { success: false, error: error?.message || 'Failed to charge from AMC' };
  }
}

export async function createVendorJobAction(data: {
  outletId: string;
  jobTypeId: string;
  priority: string;
  description: string;
  scheduledStart?: string;
  scheduledEnd?: string;
  externalTechnicianId?: string;
  amcContractId?: string;
}) {
  const session = await auth();
  if (!session?.user || session.user.role !== 'vendor' || !session.user.vendorId) {
    return { success: false, error: 'Unauthorized: Only vendors can create jobs this way.' };
  }

  try {
    const { prisma } = await import('@/lib/prisma');

    // Verify vendor is authorized for this outlet (either global or outlet-specific)
    const vendor = await prisma.vendor.findUnique({
      where: { id: session.user.vendorId },
      select: { isGlobal: true, outletId: true }
    });

    if (!vendor) {
      return { success: false, error: 'Vendor profile not found.' };
    }

    if (!vendor.isGlobal && vendor.outletId !== data.outletId) {
      return { success: false, error: 'Unauthorized: You are not assigned to this outlet.' };
    }

    // Determine the state: if assigning tech immediately, it's Assigned, else Created
    // Wait, createJob handles state inside lib/db/jobs based on if technicianId/vendorId is set.
    // Since vendorId is set, it might default to 'Assigned'.

    const job = await createJob({
      outletId: data.outletId,
      jobTypeId: data.jobTypeId,
      priority: data.priority as JobPriority,
      scheduledStart: data.scheduledStart ? new Date(data.scheduledStart) : undefined,
      scheduledEnd: data.scheduledEnd ? new Date(data.scheduledEnd) : undefined,
      description: data.description,
      isExternal: true,
      vendorId: session.user.vendorId,
      createdBy: session.user.id,
      amcContractId: data.amcContractId,
    });

    // If an external tech was selected, assign them immediately
    if (data.externalTechnicianId) {
      // Validate external tech belongs to the vendor
      const extTech = await prisma.externalTechnician.findUnique({
        where: { id: data.externalTechnicianId }
      });

      if (extTech && extTech.vendorId === session.user.vendorId) {
        await prisma.$transaction(async (tx) => {
          await tx.job.update({
            where: { id: job.id },
            data: {
              externalTechnician: {
                connect: { id: data.externalTechnicianId }
              },
              state: 'Assigned'
            }
          });
          await createAuditLog({
            actorId: session.user.id,
            action: 'TechnicianAssigned',
            targetType: 'Job',
            targetId: job.id,
            after: { externalTechnicianId: data.externalTechnicianId }
          });
        });
      }
    }

    await createAuditLog({
      actorId: session.user.id,
      action: 'JobCreatedByVendor',
      targetType: 'Job',
      targetId: job.id,
      after: { ...data }
    });

    revalidatePath('/vendor/jobs');
    return { success: true, jobId: job.id };
  } catch (error: any) {
    console.error('Vendor job creation error:', error);
    return { success: false, error: error?.message || 'Failed to create job' };
  }
}

// ─── Outlet Self-Service Job Creation ────────────────────────

export async function createOutletJobAction(data: {
  jobTypeId: string;
  priority: string;
  description: string;
  scheduledStart?: string;
  scheduledEnd?: string;
  vendorId?: string;
  externalTechnicianId?: string;
  tasks?: Array<{
    title: string;
    description?: string;
    isMandatory: boolean;
    requiredMedia: string;
    sortOrder: number;
  }>;
}) {
  const session = await auth();
  if (!session?.user || session.user.role !== 'outlet' || !session.user.outletId) {
    return { success: false, error: 'Unauthorized: Only outlet users can create jobs this way.' };
  }

  const outletId = session.user.outletId;

  try {
    const { prisma } = await import('@/lib/prisma');

    // Verify the vendor is authorized for this outlet (if provided)
    if (data.vendorId) {
      const vendor = await prisma.vendor.findUnique({
        where: { id: data.vendorId },
        select: { id: true, isGlobal: true, outletId: true, active: true },
      });

      if (!vendor || !vendor.active) {
        return { success: false, error: 'Vendor not found or is inactive.' };
      }

      if (!vendor.isGlobal && vendor.outletId !== outletId) {
        return { success: false, error: 'This vendor is not assigned to your outlet.' };
      }
    }

    // If an external technician is specified, verify they belong to the selected vendor
    if (data.externalTechnicianId && data.vendorId) {
      const extTech = await prisma.externalTechnician.findUnique({
        where: { id: data.externalTechnicianId },
      });
      if (!extTech || extTech.vendorId !== data.vendorId) {
        return { success: false, error: 'Invalid technician: does not belong to the selected vendor.' };
      }
    }

    // Create the job — always external, outlet's own outletId
    const job = await createJob({
      outletId,
      jobTypeId: data.jobTypeId,
      priority: data.priority as JobPriority,
      scheduledStart: data.scheduledStart ? new Date(data.scheduledStart) : undefined,
      scheduledEnd: data.scheduledEnd ? new Date(data.scheduledEnd) : undefined,
      description: data.description,
      isExternal: true,
      vendorId: data.vendorId || undefined,
      createdBy: session.user.id,
      tasks: data.tasks,
    });

    // If an external tech was selected, assign them immediately
    if (data.externalTechnicianId) {
      await prisma.$transaction(async (tx) => {
        await tx.job.update({
          where: { id: job.id },
          data: {
            externalTechnician: {
              connect: { id: data.externalTechnicianId },
            },
            state: 'Assigned',
          },
        });
        await createAuditLog({
          actorId: session.user.id,
          action: 'TechnicianAssigned',
          targetType: 'Job',
          targetId: job.id,
          after: { externalTechnicianId: data.externalTechnicianId },
        });
      });
    }

    await createAuditLog({
      actorId: session.user.id,
      action: 'JobCreatedByOutlet',
      targetType: 'Job',
      targetId: job.id,
      after: { ...data, outletId },
    });

    revalidatePath('/jobs');
    return { success: true, jobId: job.id };
  } catch (error: any) {
    console.error('Outlet job creation error:', error);
    return { success: false, error: error?.message || 'Failed to create job' };
  }
}
