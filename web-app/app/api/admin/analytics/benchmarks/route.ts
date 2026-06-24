import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const jobTypeId = searchParams.get('jobTypeId');

    const jobTypes = await prisma.jobType.findMany();

    // 1. Get Global Averages by JobType
    const globalAveragesRaw = await prisma.job.groupBy({
      by: ['jobTypeId'],
      where: {
        state: 'Completed',
        actualDuration: { not: null }
      },
      _avg: {
        actualDuration: true
      },
      _count: {
        id: true
      }
    });

    const globalAverages = jobTypes.map(jobType => {
      const g = globalAveragesRaw.find(raw => raw.jobTypeId === jobType.id);
      return {
        jobTypeId: jobType.id,
        jobTypeName: jobType.name,
        avgDurationMins: g ? Math.round(g._avg.actualDuration || 0) : 0,
        jobCount: g ? g._count.id : 0
      };
    });

    if (!jobTypeId) {
      return NextResponse.json({ success: true, globalAverages });
    }

    // 2. Get Technician Averages for specific JobType
    const techAveragesRaw = await prisma.job.groupBy({
      by: ['technicianId'],
      where: {
        jobTypeId,
        state: 'Completed',
        technicianId: { not: null },
        actualDuration: { not: null }
      },
      _avg: {
        actualDuration: true
      },
      _count: {
        id: true
      }
    });

    const technicianIds = techAveragesRaw.map(t => t.technicianId!).filter(Boolean);
    const technicians = await prisma.user.findMany({
      where: { id: { in: technicianIds } },
      select: { id: true, name: true, profilePhotoUrl: true }
    });

    const globalAvgForType = globalAverages.find(g => g.jobTypeId === jobTypeId)?.avgDurationMins || 0;

    const leaderboard = techAveragesRaw.map(t => {
      const tech = technicians.find(user => user.id === t.technicianId);
      const avgDurationMins = Math.round(t._avg.actualDuration || 0);
      
      let performanceStatus = 'Green'; // Faster than average
      if (avgDurationMins > globalAvgForType * 1.5) {
        performanceStatus = 'Red'; // > 50% slower than avg
      } else if (avgDurationMins > globalAvgForType * 1.15) {
        performanceStatus = 'Amber'; // > 15% slower than avg
      }

      return {
        technicianId: t.technicianId,
        technicianName: tech?.name || 'Unknown',
        profilePhotoUrl: tech?.profilePhotoUrl || null,
        avgDurationMins,
        jobCount: t._count.id,
        differenceFromAvg: avgDurationMins - globalAvgForType,
        performanceStatus
      };
    }).sort((a, b) => a.avgDurationMins - b.avgDurationMins); // Fastest first

    return NextResponse.json({ success: true, globalAvgForType, leaderboard });

  } catch (error: any) {
    console.error('Benchmark Analytics API error:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
