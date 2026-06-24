import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: Request) {
  // In a production environment, you should secure this endpoint
  // e.g., checking a CRON_SECRET token provided in headers
  const authHeader = req.headers.get('authorization');
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  try {
    const now = new Date();
    
    // Find active jobs that are past their deadline and not yet flagged as overdue
    const overdueJobs = await prisma.job.findMany({
      where: {
        state: { in: ['Created', 'Assigned', 'Accepted', 'EnRoute', 'OnSite', 'InProgress'] },
        scheduledEnd: { lt: now },
        isOverdue: false,
      },
      select: { id: true, state: true }
    });

    if (overdueJobs.length === 0) {
      return NextResponse.json({ success: true, message: 'No new overdue jobs found', processed: 0 });
    }

    const jobIds = overdueJobs.map(j => j.id);

    // Update the jobs
    await prisma.job.updateMany({
      where: { id: { in: jobIds } },
      data: { isOverdue: true },
    });

    const adminUser = await prisma.user.findFirst({ where: { role: 'admin' } });
    const actorId = adminUser ? adminUser.id : 'system_no_admin';

    // Create Audit Events for the timeline
    const events = overdueJobs.map(job => ({
      jobId: job.id,
      eventType: 'StateChanged',
      actorId: actorId,
      details: { description: `Job missed its scheduled deadline and was automatically marked as OVERDUE.` }
    }));

    // Only create events if we have a valid actor (or if prisma allows it, though it might throw foreign key error if system_no_admin doesn't exist)
    if (adminUser) {
      await prisma.jobEvent.createMany({
        data: events
      });
    }

    return NextResponse.json({ 
      success: true, 
      message: `Successfully marked ${jobIds.length} jobs as overdue`,
      processed: jobIds.length
    });

  } catch (error: any) {
    console.error('Check Deadlines Cron Error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
