import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'operations'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // Get all completed jobs in the last 7 days
    const recentJobs = await prisma.job.findMany({
      where: {
        state: 'Completed',
        updatedAt: { gte: sevenDaysAgo },
        technicianId: { not: null }
      },
      select: {
        id: true,
        technicianId: true,
        actualDuration: true,
        events: {
          where: {
            eventType: 'StateChanged',
            details: { path: ['to'], string_contains: '' } // Match all state changes
          },
          select: {
            timestamp: true,
            details: true
          },
          orderBy: { timestamp: 'asc' }
        }
      }
    });

    // Aggregate by technician
    const techStats: Record<string, { drivingMins: number; workingMins: number; jobsCount: number }> = {};

    recentJobs.forEach(job => {
      const techId = job.technicianId!;
      if (!techStats[techId]) {
        techStats[techId] = { drivingMins: 0, workingMins: 0, jobsCount: 0 };
      }

      techStats[techId].jobsCount += 1;

      // Extract driving time from events
      const events = job.events;
      const enRouteEvent = events.find((e: any) => e.details?.to === 'EnRoute');
      const onSiteEvent = events.find((e: any) => e.details?.to === 'OnSite');
      
      if (enRouteEvent && onSiteEvent) {
        const drivingMins = (onSiteEvent.timestamp.getTime() - enRouteEvent.timestamp.getTime()) / 60000;
        if (drivingMins > 0 && drivingMins < 600) { // filter out massive anomalies
          techStats[techId].drivingMins += drivingMins;
        }
      }

      // Extract working time
      if (job.actualDuration && job.actualDuration > 0) {
        techStats[techId].workingMins += job.actualDuration;
      } else {
        const completedEvent = events.find((e: any) => e.details?.to === 'Completed');
        if (onSiteEvent && completedEvent) {
          const workingMins = (completedEvent.timestamp.getTime() - onSiteEvent.timestamp.getTime()) / 60000;
          if (workingMins > 0 && workingMins < 600) {
            techStats[techId].workingMins += workingMins;
          }
        }
      }
    });

    const technicianIds = Object.keys(techStats);
    const users = await prisma.user.findMany({
      where: { id: { in: technicianIds } },
      select: { id: true, name: true, profilePhotoUrl: true }
    });

    const fatigueMatrix = users.map(user => {
      const stats = techStats[user.id];
      const totalMins = stats.drivingMins + stats.workingMins;
      const drivingRatio = totalMins > 0 ? (stats.drivingMins / totalMins) : 0;
      
      let fatigueLevel = 'Low';
      if (drivingRatio > 0.60) {
        fatigueLevel = 'High'; // > 60% driving
      } else if (drivingRatio > 0.40) {
        fatigueLevel = 'Moderate';
      }

      return {
        technicianId: user.id,
        technicianName: user.name,
        profilePhotoUrl: user.profilePhotoUrl,
        drivingHours: Math.round((stats.drivingMins / 60) * 10) / 10,
        workingHours: Math.round((stats.workingMins / 60) * 10) / 10,
        totalHours: Math.round((totalMins / 60) * 10) / 10,
        drivingRatio: Math.round(drivingRatio * 100),
        jobsCount: stats.jobsCount,
        fatigueLevel
      };
    }).sort((a, b) => b.drivingRatio - a.drivingRatio); // Highest fatigue first

    return NextResponse.json({ success: true, matrix: fatigueMatrix });
  } catch (error: any) {
    console.error('Fatigue Analytics API error:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
