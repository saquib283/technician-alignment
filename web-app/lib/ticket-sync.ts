import { prisma } from '@/lib/prisma';
import { submitTechnicianUpdate } from '@/lib/ticketing-client';

/**
 * Ticket Sync Module
 * 
 * Pushes job lifecycle updates back to the external ticketing system.
 * All functions are fire-and-forget — they log errors but never throw,
 * so they don't block the main job workflow.
 */

// ─── State Change Sync ──────────────────────────────────────

const STATE_DESCRIPTIONS: Record<string, string> = {
  EnRoute: 'is en route to the outlet',
  OnSite: 'has arrived at the outlet and checked in',
  InProgress: 'has started working on the job',
  OnHold: 'has put the job on hold',
  AwaitingConfirmation: 'has completed the work and is awaiting confirmation',
  Completed: 'has finished the job',
  Cancelled: 'job has been cancelled',
};

/**
 * Called after a job state transition. Posts a status update to the linked ticket.
 */
export async function syncJobStateChange(
  jobId: string,
  fromState: string,
  toState: string,
  actorId: string
): Promise<void> {
  try {
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      select: {
        externalTicketId: true,
        technician: { select: { id: true, name: true, employeeId: true } },
      },
    });

    if (!job?.externalTicketId) return; // Not linked to a ticket

    const techName = job.technician?.name || 'Technician';
    const description = STATE_DESCRIPTIONS[toState] || `status changed to ${toState}`;

    await submitTechnicianUpdate(job.externalTicketId, {
      title: `Status Update: ${fromState} → ${toState}`,
      content: `${techName} ${description}.`,
      technician_name: techName,
      technician_id: job.technician?.employeeId || job.technician?.id || actorId,
      source_app: 'Technician Alignment FSM',
      metadata: {
        job_id: jobId,
        from_state: fromState,
        to_state: toState,
        timestamp: new Date().toISOString(),
      },
    });

    console.log(`[TicketSync] State change synced for job ${jobId}: ${fromState} → ${toState}`);
  } catch (error) {
    console.error(`[TicketSync] Failed to sync state change for job ${jobId}:`, error);
  }
}

// ─── Task Completion Sync ───────────────────────────────────

/**
 * Called when a task item is completed. Posts update to the linked ticket.
 */
export async function syncTaskCompletion(
  jobId: string,
  itemTitle: string,
  notes?: string,
  files?: File[]
): Promise<void> {
  try {
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      select: {
        externalTicketId: true,
        technician: { select: { name: true, employeeId: true, id: true } },
      },
    });

    if (!job?.externalTicketId) return;

    const techName = job.technician?.name || 'Technician';
    const content = notes
      ? `${techName} completed task: "${itemTitle}"\nNotes: ${notes}`
      : `${techName} completed task: "${itemTitle}"`;

    await submitTechnicianUpdate(job.externalTicketId, {
      title: `Task: ${itemTitle} ✓`,
      content,
      technician_name: techName,
      technician_id: job.technician?.employeeId || job.technician?.id || '',
      source_app: 'Technician Alignment FSM',
      files,
      metadata: {
        job_id: jobId,
        task_item: itemTitle,
        status: 'completed',
        timestamp: new Date().toISOString(),
      },
    });

    console.log(`[TicketSync] Task item synced for job ${jobId}: ${itemTitle}`);
  } catch (error) {
    console.error(`[TicketSync] Failed to sync task for job ${jobId}:`, error);
  }
}

// ─── Job Completion Sync ────────────────────────────────────

/**
 * Called when a job is completed with a rating.
 */
export async function syncJobCompletion(
  jobId: string,
  completionOutcome: string,
  rating: number
): Promise<void> {
  try {
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      select: {
        externalTicketId: true,
        externalTicketNo: true,
        technician: { select: { name: true, employeeId: true, id: true } },
        outlet: { select: { name: true } },
        jobType: { select: { name: true } },
      },
    });

    if (!job?.externalTicketId) return;

    const techName = job.technician?.name || 'Technician';
    const outletName = job.outlet?.name || 'Outlet';
    const jobTypeName = job.jobType?.name || 'Job';

    await submitTechnicianUpdate(job.externalTicketId, {
      title: `Job Completed — ${completionOutcome === 'satisfied' ? '✅ Satisfied' : '⚠️ Unsatisfied'}`,
      content: [
        `Job completed by ${techName} at ${outletName}.`,
        `Job Type: ${jobTypeName}`,
        `Outcome: ${completionOutcome}`,
        `Rating: ${rating}/5`,
      ].join('\n'),
      technician_name: techName,
      technician_id: job.technician?.employeeId || job.technician?.id || '',
      source_app: 'Technician Alignment FSM',
      metadata: {
        job_id: jobId,
        completion_outcome: completionOutcome,
        rating,
        timestamp: new Date().toISOString(),
      },
    });

    console.log(`[TicketSync] Job completion synced for job ${jobId}`);
  } catch (error) {
    console.error(`[TicketSync] Failed to sync completion for job ${jobId}:`, error);
  }
}

// ─── Manual Technician Update Sync ──────────────────────────

/**
 * Called when a technician manually adds a note or uploads photos from the mobile app.
 */
export async function syncTechnicianUpdate(
  jobId: string,
  title: string,
  content: string,
  files?: File[]
): Promise<void> {
  try {
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      select: {
        externalTicketId: true,
        technician: { select: { name: true, employeeId: true, id: true } },
      },
    });

    if (!job?.externalTicketId) return;

    const techName = job.technician?.name || 'Technician';

    await submitTechnicianUpdate(job.externalTicketId, {
      title: title || 'Technician Update',
      content: content || 'Added new update.',
      technician_name: techName,
      technician_id: job.technician?.employeeId || job.technician?.id || '',
      source_app: 'Technician Mobile App',
      files: files,
      metadata: {
        job_id: jobId,
        timestamp: new Date().toISOString(),
      },
    });

    console.log(`[TicketSync] Manual technician update synced for job ${jobId}`);
  } catch (error) {
    console.error(`[TicketSync] Failed to sync manual update for job ${jobId}:`, error);
  }
}

// ─── Initial Assignment & Reassignment Sync ────────────────

export async function syncJobAssignment(
  jobId: string,
  isReassignment: boolean = false
): Promise<void> {
  try {
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      select: {
        externalTicketId: true,
        scheduledStart: true,
        scheduledEnd: true,
        technician: { select: { name: true, employeeId: true, id: true } },
        externalTechnician: { select: { name: true, id: true } },
      },
    });

    if (!job?.externalTicketId) return;

    let techName = 'Unknown Technician';
    let techId = '';
    
    if (job.technician) {
      techName = job.technician.name;
      techId = job.technician.employeeId || job.technician.id;
    } else if (job.externalTechnician) {
      techName = `${job.externalTechnician.name} (External Vendor)`;
      techId = job.externalTechnician.id;
    }

    const title = isReassignment ? 'Technician Reassigned' : 'Job Assigned & Scheduled';
    let content = isReassignment 
      ? `Job was reassigned to ${techName}.` 
      : `Job assigned to ${techName}.`;

    if (job.scheduledStart) {
      content += `\nScheduled Start: ${job.scheduledStart.toLocaleString()}`;
    }
    if (job.scheduledEnd) {
      content += `\nScheduled End: ${job.scheduledEnd.toLocaleString()}`;
    }

    await submitTechnicianUpdate(job.externalTicketId, {
      title,
      content,
      technician_name: 'Operations / Admin',
      source_app: 'Technician Alignment FSM',
      metadata: {
        job_id: jobId,
        event: isReassignment ? 'reassignment' : 'initial_assignment',
        assigned_to: techId,
        timestamp: new Date().toISOString(),
      },
    });

    console.log(`[TicketSync] Assignment synced for job ${jobId}`);
  } catch (error) {
    console.error(`[TicketSync] Failed to sync assignment for job ${jobId}:`, error);
  }
}

// ─── Job Cancellation Sync ──────────────────────────────────

export async function syncJobCancellation(
  jobId: string,
  actorId: string,
  reason?: string
): Promise<void> {
  try {
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      select: { externalTicketId: true },
    });

    if (!job?.externalTicketId) return;

    const actor = await prisma.user.findUnique({
      where: { id: actorId },
      select: { name: true, role: true },
    });

    const actorName = actor?.name || 'System Admin';

    await submitTechnicianUpdate(job.externalTicketId, {
      title: 'Job Cancelled',
      content: `Job was cancelled by ${actorName}.\nReason: ${reason || 'No reason provided.'}`,
      technician_name: actorName,
      technician_id: actorId,
      source_app: 'Technician Alignment FSM',
      metadata: {
        job_id: jobId,
        event: 'cancelled',
        reason: reason || '',
        timestamp: new Date().toISOString(),
      },
    });

    console.log(`[TicketSync] Cancellation synced for job ${jobId}`);
  } catch (error) {
    console.error(`[TicketSync] Failed to sync cancellation for job ${jobId}:`, error);
  }
}

// ─── AMC Contract Deduction Sync ────────────────────────────

export async function syncAmcUsage(
  jobId: string,
  amcContractId: string
): Promise<void> {
  try {
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      select: { externalTicketId: true },
    });

    if (!job?.externalTicketId) return;

    const amc = await prisma.aMCContract.findUnique({
      where: { id: amcContractId },
      select: { vendor: { select: { name: true } }, usedServices: true, totalServices: true },
    });

    if (!amc) return;

    await submitTechnicianUpdate(job.externalTicketId, {
      title: 'AMC Contract Applied',
      content: `Deducted 1 service from AMC Contract [${amc.vendor?.name || 'Vendor'}].\nUsage: ${amc.usedServices}/${amc.totalServices} services used.`,
      technician_name: 'System',
      source_app: 'Technician Alignment FSM',
      metadata: {
        job_id: jobId,
        event: 'amc_deduction',
        amc_id: amcContractId,
        timestamp: new Date().toISOString(),
      },
    });

    console.log(`[TicketSync] AMC usage synced for job ${jobId}`);
  } catch (error) {
    console.error(`[TicketSync] Failed to sync AMC usage for job ${jobId}:`, error);
  }
}
