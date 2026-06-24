'use server';

import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function getScheduledJobs(startDateStr: string, endDateStr: string, technicianId?: string) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'operations'].includes(session.user.role)) {
    return { error: 'Unauthorized' };
  }

  const startDate = new Date(startDateStr);
  const endDate = new Date(endDateStr);

  try {
    const where: any = {
      scheduledStart: {
        gte: startDate,
        lte: endDate,
      },
    };

    if (technicianId && technicianId !== 'all') {
      where.technicianId = technicianId;
    }

    const jobs = await prisma.job.findMany({
      where,
      include: {
        outlet: {
          select: { name: true, city: true },
        },
        technician: {
          select: { name: true, id: true },
        },
        jobType: {
          select: { name: true },
        },
      },
      orderBy: {
        scheduledStart: 'asc',
      },
    });

    return { jobs };
  } catch (error: any) {
    console.error('Failed to fetch schedules:', error);
    return { error: 'Failed to fetch scheduled jobs' };
  }
}
