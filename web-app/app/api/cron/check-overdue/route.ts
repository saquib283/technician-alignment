import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// This endpoint is intended to be called by a cron job (e.g. Vercel Cron)
// to automatically flag jobs that have overrun their scheduled time.
export async function GET(req: Request) {
  // Optional: Add cron secret authorization check here
  
  try {
    const now = new Date();
    
    // Find all jobs that are not completed/cancelled,
    // have a scheduledEnd in the past, and are not yet marked overdue.
    const overdueJobs = await prisma.job.findMany({
      where: {
        state: { notIn: ['Completed', 'Cancelled'] },
        scheduledEnd: { lt: now },
        isOverdue: false,
      },
      select: { id: true, technicianId: true, scheduledEnd: true }
    });

    if (overdueJobs.length === 0) {
      return NextResponse.json({ success: true, message: 'No new overdue jobs found', count: 0 });
    }

    // Mark them as overdue
    await prisma.job.updateMany({
      where: {
        id: { in: overdueJobs.map(j => j.id) }
      },
      data: {
        isOverdue: true
      }
    });

    // Optionally: trigger notifications for ops/technicians
    // ...

    return NextResponse.json({ 
      success: true, 
      message: `Marked ${overdueJobs.length} jobs as overdue`,
      jobs: overdueJobs.map(j => j.id)
    });
  } catch (error: any) {
    console.error('Cron check-overdue error:', error);
    return NextResponse.json({ success: false, error: 'Failed to process overdue check' }, { status: 500 });
  }
}
