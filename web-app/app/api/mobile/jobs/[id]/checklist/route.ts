import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';

import { translateTextBatch } from '@/lib/ai/translator';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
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

    // Get user to check language preference
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { preferredLanguage: true }
    });

    const url = new URL(req.url);
    const langParam = url.searchParams.get('lang');
    const targetLang = langParam || user?.preferredLanguage || 'en';

    const { id } = await params;

    // Get the job and its task items
    const job = await prisma.job.findUnique({
      where: { id },
      include: {
        outlet: true,
        jobType: true,
        tasks: {
          orderBy: { sortOrder: 'asc' },
          include: { mediaAssets: true },
        },
      }
    });

    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    const isManager = decoded.role === 'admin' || decoded.role === 'sub_admin' || decoded.role === 'operations';
    const isAuthorized = isManager || job.technicianId === decoded.id || job.outletId === decoded.outletId;
    if (!isAuthorized) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Prepare text for translation
    const textMap: Record<string, string> = {};
    if (job.description) textMap['job_desc'] = job.description;
    if (job.jobType?.name) textMap['job_type_name'] = job.jobType.name;
    
    job.tasks.forEach(task => {
      if (task.title) textMap[`task_${task.id}_title`] = task.title;
      if (task.description) textMap[`task_${task.id}_desc`] = task.description;
    });

    // Translate if needed
    const translatedText = await translateTextBatch(textMap, targetLang);

    // Return tasks in a shape compatible with the mobile app
    return NextResponse.json({
      jobInfo: {
        description: translatedText['job_desc'] || job.description,
        jobType: translatedText['job_type_name'] || job.jobType?.name,
        outletName: job.outlet?.name,
        priority: job.priority,
      },
      items: job.tasks.map(task => ({
        id: task.id,
        title: translatedText[`task_${task.id}_title`] || task.title,
        description: translatedText[`task_${task.id}_desc`] || task.description,
        isMandatory: task.isMandatory,
        requiredMediaType: task.requiredMedia,
        sortOrder: task.sortOrder,
      })),
      responses: job.tasks.map(task => ({
        checklistItemId: task.id,
        status: task.status,
        notes: task.notes,
        mediaAssets: task.mediaAssets,
      })),
    });

  } catch (error) {
    console.error('Task list GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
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
    const body = await req.json();
    const { checklistItemId, value, status, mediaUrl } = body;

    // Support both old field name (checklistItemId) and new (taskItemId)
    const taskItemId = body.taskItemId || checklistItemId;

    if (!taskItemId) {
      return NextResponse.json({ error: 'Missing taskItemId' }, { status: 400 });
    }

    const job = await prisma.job.findUnique({
      where: { id },
      include: { tasks: true }
    });

    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    const task = job.tasks.find((t: any) => t.id === taskItemId);
    if (!task) {
      return NextResponse.json({ error: 'Task not found in this job' }, { status: 404 });
    }

    const isManager = decoded.role === 'admin' || decoded.role === 'sub_admin' || decoded.role === 'operations';
    const isAuthorized = isManager || job.technicianId === decoded.id || job.outletId === decoded.outletId;
    if (!isAuthorized) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    if (status === 'skipped') {
      if (!value || value.trim().length === 0) {
        return NextResponse.json({ error: 'A reason is required when marking a task as cannot complete' }, { status: 400 });
      }
      // If the task requires media or is mandatory, enforce photo proof
      if ((task.isMandatory || task.requiredMedia !== 'none') && !mediaUrl) {
        return NextResponse.json({ error: 'Photo proof is required when skipping this task' }, { status: 400 });
      }
    }

    // Update the task item directly
    const updatedTask = await prisma.taskItem.update({
      where: { id: taskItemId },
      data: {
        notes: value,
        status: status,
        ...(status === 'completed' ? {
          completedAt: new Date(),
          completedBy: decoded.id,
        } : {}),
      },
    });

    // Link the uploaded media asset to the task if provided
    if (mediaUrl) {
      await prisma.mediaAsset.updateMany({
        where: { url: mediaUrl, jobId: id },
        data: { taskItemId },
      });
    }

    // Create event
    await prisma.jobEvent.create({
      data: {
        jobId: id,
        actorId: decoded.id,
        eventType: 'TaskUpdated',
        details: { taskItemId, status }
      }
    });

    // Sync task completion to external ticketing system (fire-and-forget)
    if (status === 'completed') {
      import('@/lib/ticket-sync').then(({ syncTaskCompletion }) =>
        syncTaskCompletion(id, updatedTask.title, value)
      ).catch(() => {});
    }

    return NextResponse.json({ success: true, response: updatedTask });
  } catch (error) {
    console.error('Task POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
