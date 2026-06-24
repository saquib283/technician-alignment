import { withApiHandler, apiResponse } from '@/lib/api-auth';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';

export const GET = withApiHandler(
  async ({ request, session }) => {
    const { searchParams } = new URL(request.url);
    const dateRange = searchParams.get('dateRange') || 'all';
    const outletId = searchParams.get('outletId') || 'all';
    const techId = searchParams.get('techId') || 'all';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const scopedIds = session.user.role === 'sub_admin' ? session.user.scopedOutletIds : undefined;
    
    const where: Prisma.JobWhereInput = {};

    if (outletId !== 'all') {
      if (scopedIds?.length && !scopedIds.includes(outletId)) {
        return apiResponse({ error: 'Unauthorized outlet' }, 403);
      }
      where.outletId = outletId;
    } else if (scopedIds?.length) {
      where.outletId = { in: scopedIds };
    }

    if (techId !== 'all') {
      where.technicianId = techId;
    }

    const now = new Date();
    if (dateRange === 'today') {
      where.createdAt = { gte: new Date(now.setHours(0, 0, 0, 0)) };
    } else if (dateRange === 'this-week') {
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      startOfWeek.setHours(0, 0, 0, 0);
      where.createdAt = { gte: startOfWeek };
    } else if (dateRange === 'this-month') {
      where.createdAt = { gte: new Date(now.getFullYear(), now.getMonth(), 1) };
    } else if (dateRange === 'custom' && startDate && endDate) {
      where.createdAt = { gte: new Date(startDate), lte: new Date(endDate) };
    }

    // Detailed Turnaround
    const completedJobs = await prisma.job.findMany({
      where: { ...where, state: 'Completed' },
      select: { createdAt: true, updatedAt: true },
    });
    
    let totalTurnaroundHours = 0;
    const turnaroundBuckets = { under24h: 0, under48h: 0, over48h: 0 };
    
    completedJobs.forEach(job => {
      const diffMs = job.updatedAt.getTime() - job.createdAt.getTime();
      const hours = diffMs / (1000 * 60 * 60);
      totalTurnaroundHours += hours;
      
      if (hours <= 24) turnaroundBuckets.under24h++;
      else if (hours <= 48) turnaroundBuckets.under48h++;
      else turnaroundBuckets.over48h++;
    });

    const avgTurnaround = completedJobs.length > 0 ? (totalTurnaroundHours / completedJobs.length) : 0;

    // Peak Creation Hours
    const allJobs = await prisma.job.findMany({
      where,
      select: { createdAt: true },
    });

    const hoursBuckets = new Array(24).fill(0);
    allJobs.forEach(job => {
      hoursBuckets[job.createdAt.getHours()]++;
    });

    const peakHoursData = hoursBuckets.map((count, hour) => ({
      hour: `${hour}:00`,
      jobs: count
    }));

    return apiResponse({
      avgTurnaround: Math.round(avgTurnaround * 10) / 10,
      turnaroundBuckets,
      peakHoursData,
      totalJobs: allJobs.length,
      completedJobsCount: completedJobs.length
    });
  },
  {
    requireAuth: true,
    allowedRoles: ['admin', 'sub_admin', 'operations'],
  }
);
