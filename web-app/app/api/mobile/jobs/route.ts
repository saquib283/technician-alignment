import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';
import { JobPriority } from '@prisma/client';

import { translateTextBatch } from '@/lib/ai/translator';

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing or invalid authorization header' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyJwt(token) as any;

    if (!decoded || !decoded.id) {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { preferredLanguage: true }
    });
    const acceptLang = req.headers.get('accept-language');
    const targetLang = acceptLang || user?.preferredLanguage || 'en';

    // Fetch jobs depending on role
    const includeConfig = {
      outlet: true,
      jobType: true,
      tasks: {
        include: {
          mediaAssets: true,
        },
      },
      technician: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          employeeId: true,
          profilePhotoUrl: true,
        },
      },
      externalTechnician: true,
      events: {
        orderBy: {
          timestamp: 'desc' as const,
        },
      },
      timeEntries: true,
    };

    let jobs = [];
    if (decoded.role === 'admin' || decoded.role === 'sub_admin' || decoded.role === 'operations') {
      jobs = await prisma.job.findMany({
        include: includeConfig,
        orderBy: {
          scheduledStart: 'asc',
        },
      });
    } else if (decoded.role === 'outlet') {
      if (!decoded.outletId) {
         return NextResponse.json({ error: 'User is not associated with an outlet' }, { status: 400 });
      }
      jobs = await prisma.job.findMany({
        where: {
          outletId: decoded.outletId,
        },
        include: includeConfig,
        orderBy: {
          scheduledStart: 'asc',
        },
      });
    } else {
      jobs = await prisma.job.findMany({
        where: {
          technicianId: decoded.id,
        },
        include: includeConfig,
        orderBy: {
          scheduledStart: 'asc',
        },
      });
    }

    // Translate job details
    if (jobs.length > 0 && targetLang !== 'en') {
      const textMap: Record<string, string> = {};
      jobs.forEach(job => {
        if (job.description) {
          textMap[`job_${job.id}_desc`] = job.description;
        }
        if (job.jobType?.name) {
          textMap[`job_${job.id}_type_name`] = job.jobType.name;
        }
        if (job.tasks && job.tasks.length > 0) {
          job.tasks.forEach((task: any) => {
            if (task.title) {
              textMap[`task_${task.id}_title`] = task.title;
            }
            if (task.description) {
              textMap[`task_${task.id}_desc`] = task.description;
            }
          });
        }
      });

      if (Object.keys(textMap).length > 0) {
        const translatedText = await translateTextBatch(textMap, targetLang);
        
        jobs = jobs.map(job => {
          const updatedJob = { ...job };
          if (updatedJob.description && translatedText[`job_${job.id}_desc`]) {
            updatedJob.description = translatedText[`job_${job.id}_desc`];
          }
          if (updatedJob.jobType?.name && translatedText[`job_${job.id}_type_name`]) {
            updatedJob.jobType = { ...updatedJob.jobType, name: translatedText[`job_${job.id}_type_name`] };
          }
          if (updatedJob.tasks && updatedJob.tasks.length > 0) {
            updatedJob.tasks = updatedJob.tasks.map((task: any) => {
              const updatedTask = { ...task };
              if (updatedTask.title && translatedText[`task_${task.id}_title`]) {
                updatedTask.title = translatedText[`task_${task.id}_title`];
              }
              if (updatedTask.description && translatedText[`task_${task.id}_desc`]) {
                updatedTask.description = translatedText[`task_${task.id}_desc`];
              }
              return updatedTask;
            });
          }
          return updatedJob;
        });
      }
    }

    return NextResponse.json({ jobs });
  } catch (error) {
    console.error('Mobile jobs fetch error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing or invalid authorization header' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyJwt(token) as any;

    if (!decoded || !decoded.id) {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
    }

    const ALLOWED_ADMIN_ROLES = ['admin', 'sub_admin', 'operations'];
    if (!ALLOWED_ADMIN_ROLES.includes(decoded.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const {
      outletId,
      jobTypeId,
      priority,
      scheduledStart,
      scheduledEnd,
      description,
      isExternal,
      technicianId,
      externalTicketId,
      externalTicketNo,
      externalTicketData
    } = body;

    if (!outletId || !jobTypeId || !description || !externalTicketId) {
      return NextResponse.json({ error: 'Missing required fields (outletId, jobTypeId, description, or externalTicketId)' }, { status: 400 });
    }

    // Sub-Admin Scope Check
    if (decoded.role === 'sub_admin') {
      const scoped = await prisma.subAdminOutlet.findMany({
        where: { userId: decoded.id },
        select: { outletId: true }
      });
      const scopedIds = scoped.map(s => s.outletId);
      if (scopedIds.length > 0 && !scopedIds.includes(outletId)) {
        return NextResponse.json({ error: 'Unauthorized: Outlet is outside your scope' }, { status: 403 });
      }
    }

    const { createJob } = await import('@/lib/db/jobs');
    const job = await createJob({
      outletId,
      jobTypeId,
      priority: (priority || 'Medium') as JobPriority,
      scheduledStart: scheduledStart ? new Date(scheduledStart) : undefined,
      scheduledEnd: scheduledEnd ? new Date(scheduledEnd) : undefined,
      description,
      isExternal: !!isExternal,
      technicianId: technicianId || undefined,
      createdBy: decoded.id,
      externalTicketId: externalTicketId ? parseInt(externalTicketId.toString(), 10) : undefined,
      externalTicketNo,
      externalTicketData,
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        actorId: decoded.id,
        action: 'JobCreated',
        targetType: 'Job',
        targetId: job.id,
        after: { id: job.id, description: job.description, state: job.state } as any,
      },
    });

    return NextResponse.json({ success: true, job }, { status: 201 });
  } catch (error: any) {
    console.error('Mobile POST job error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
