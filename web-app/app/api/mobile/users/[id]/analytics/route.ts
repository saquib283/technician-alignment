import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: technicianId } = await params;

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // Fetch jobs assigned to this technician for the last 7 days
    const jobs = await prisma.job.findMany({
      where: { 
        technicianId,
        updatedAt: { gte: sevenDaysAgo }
      },
      select: { state: true, isOverdue: true },
    });

    const totalJobsAssigned = jobs.length;
    let completedJobs = 0;
    let inProgressJobs = 0;
    let overdueJobs = 0;

    for (const job of jobs) {
      if (job.state === 'Completed') completedJobs++;
      if (job.state === 'InProgress') inProgressJobs++;
      if (job.isOverdue) overdueJobs++;
    }

    const completionRate = totalJobsAssigned > 0 
      ? Math.round((completedJobs / totalJobsAssigned) * 100) 
      : 0;

    // Fetch punches for timesheet (last 7 days)

    const recentPunches = await prisma.punch.findMany({
      where: { userId: technicianId, punchInAt: { gte: sevenDaysAgo } },
      orderBy: { punchInAt: 'desc' },
      take: 10,
    });

    let totalHoursWorkedThisWeek = 0;
    const timesheet = recentPunches.map(punch => {
      let durationHours = 0;
      if (punch.punchOutAt) {
        durationHours = (punch.punchOutAt.getTime() - punch.punchInAt.getTime()) / (1000 * 60 * 60);
      } else {
        // If still punched in, calculate hours until now
        durationHours = (new Date().getTime() - punch.punchInAt.getTime()) / (1000 * 60 * 60);
      }
      totalHoursWorkedThisWeek += durationHours;

      return {
        date: punch.punchInAt.toISOString(),
        punchIn: punch.punchInAt.toISOString(),
        punchOut: punch.punchOutAt?.toISOString() || null,
        durationHours: durationHours.toFixed(1),
        status: punch.punchOutAt ? 'Completed' : 'Active',
      };
    });

    return NextResponse.json({
      overview: {
        totalJobsAssigned,
        completedJobs,
        inProgressJobs,
        overdueJobs,
        completionRate,
        totalHoursWorkedThisWeek: totalHoursWorkedThisWeek.toFixed(1),
      },
      timesheet,
    });

  } catch (error: any) {
    console.error('Failed to get technician analytics:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
