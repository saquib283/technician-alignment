import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';
import { assignTechnician } from '@/lib/db/jobs';
import { JobPriority } from '@prisma/client';

const ALLOWED_ADMIN_ROLES = ['admin', 'sub_admin', 'operations'];

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing or invalid authorization header' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyJwt(token) as any;

    if (!decoded || !decoded.id) {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
    }

    if (!ALLOWED_ADMIN_ROLES.includes(decoded.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id: jobId } = await params;
    const body = await request.json();
    const { technicianId, scheduledStart, scheduledEnd, priority, description } = body;

    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    // Sub-Admin Scope Check
    if (decoded.role === 'sub_admin') {
      const scoped = await prisma.subAdminOutlet.findMany({
        where: { userId: decoded.id },
        select: { outletId: true }
      });
      const scopedIds = scoped.map(s => s.outletId);
      if (scopedIds.length > 0 && !scopedIds.includes(job.outletId)) {
        return NextResponse.json({ error: 'Unauthorized: Outlet is outside your scope' }, { status: 403 });
      }
    }

    let updatedJob = job;

    // 1. Handle Technician Assignment/Reassignment
    if (technicianId && technicianId !== job.technicianId) {
      updatedJob = await assignTechnician(jobId, technicianId, decoded.id);
      
      import('@/lib/ticket-sync').then(({ syncJobAssignment }) => {
        syncJobAssignment(jobId, true).catch(() => {});
      }).catch(() => {});
    }

    // 2. Handle Rescheduling & Other Updates
    const updateData: any = {};
    if (scheduledStart) updateData.scheduledStart = new Date(scheduledStart);
    if (scheduledEnd) updateData.scheduledEnd = new Date(scheduledEnd);
    if (priority) updateData.priority = priority as JobPriority;
    if (description) updateData.description = description;

    if (Object.keys(updateData).length > 0) {
      updatedJob = await prisma.job.update({
        where: { id: jobId },
        data: updateData,
      });

      // Audit Log for rescheduling/updates
      await prisma.auditLog.create({
        data: {
          actorId: decoded.id,
          action: 'JobUpdated',
          targetType: 'Job',
          targetId: jobId,
          after: updateData,
        },
      });
    }

    return NextResponse.json({ success: true, job: updatedJob });
  } catch (error: any) {
    console.error('Mobile PATCH job assign error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
