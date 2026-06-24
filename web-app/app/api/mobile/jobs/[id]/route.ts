import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';
import { translateTextBatch } from '@/lib/ai/translator';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;

    const job = await prisma.job.findUnique({
      where: { id },
      include: {
        outlet: true,
        jobType: true,
        tasks: {
          include: {
            mediaAssets: true,
          },
          orderBy: {
            sortOrder: 'asc',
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
          include: {
            actor: {
              select: {
                name: true,
                role: true,
              },
            },
          },
          orderBy: {
            timestamp: 'desc',
          },
        },
        timeEntries: true,
      },
    });

    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    // Role-based authorization check
    const isManager = decoded.role === 'admin' || decoded.role === 'sub_admin' || decoded.role === 'operations';
    const isOwnerTechnician = job.technicianId === decoded.id;
    const isOwnerOutlet = job.outletId === decoded.outletId;

    if (!isManager && !isOwnerTechnician && !isOwnerOutlet) {
      return NextResponse.json({ error: 'Unauthorized to view this job' }, { status: 403 });
    }

    // Security check: Hide happy/unhappy codes from the technician
    const responseJob = { ...job } as any;
    if (decoded.role === 'internal_technician' || decoded.role === 'external_technician') {
      delete responseJob.happyCode;
      delete responseJob.unhappyCode;
    }

    // Translate job details
    const reqUser = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { preferredLanguage: true }
    });
    const acceptLang = req.headers.get('accept-language');
    const targetLang = acceptLang || reqUser?.preferredLanguage || 'en';

    if (targetLang !== 'en') {
      const textMap: Record<string, string> = {};
      if (responseJob.description) {
        textMap['job_desc'] = responseJob.description;
      }
      if (responseJob.jobType?.name) {
        textMap['job_type_name'] = responseJob.jobType.name;
      }
      if (responseJob.tasks && responseJob.tasks.length > 0) {
        responseJob.tasks.forEach((task: any) => {
          if (task.title) {
            textMap[`task_${task.id}_title`] = task.title;
          }
          if (task.description) {
            textMap[`task_${task.id}_desc`] = task.description;
          }
        });
      }

      if (Object.keys(textMap).length > 0) {
        const translatedText = await translateTextBatch(textMap, targetLang);
        if (responseJob.description && translatedText['job_desc']) {
          responseJob.description = translatedText['job_desc'];
        }
        if (responseJob.jobType?.name && translatedText['job_type_name']) {
          responseJob.jobType = { ...responseJob.jobType, name: translatedText['job_type_name'] };
        }
        if (responseJob.tasks && responseJob.tasks.length > 0) {
          responseJob.tasks = responseJob.tasks.map((task: any) => {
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
      }
    }

    return NextResponse.json({ job: responseJob });
  } catch (error) {
    console.error('Fetch single job error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
