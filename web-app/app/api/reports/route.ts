import { withApiHandler, apiResponse } from '@/lib/api-auth';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';

export const GET = withApiHandler(
  async ({ request, session }) => {
    const { searchParams } = new URL(request.url);
    const dateRange = searchParams.get('dateRange') || 'all';
    const outletId = searchParams.get('outletId') || 'all';
    const techId = searchParams.get('techId') || 'all';

    const scopedIds = session.user.role === 'sub_admin' ? session.user.scopedOutletIds : undefined;
    
    const where: Prisma.JobWhereInput = {};

    // 1. Outlet Filter
    if (outletId !== 'all') {
      if (scopedIds?.length && !scopedIds.includes(outletId)) {
        return apiResponse({ error: 'Unauthorized outlet' }, 403);
      }
      where.outletId = outletId;
    } else if (scopedIds?.length) {
      where.outletId = { in: scopedIds };
    }

    // 2. Tech Filter
    if (techId !== 'all') {
      where.technicianId = techId;
    }

    // 3. Date Filter
    const now = new Date();
    if (dateRange === 'today') {
      const startOfToday = new Date(now.setHours(0, 0, 0, 0));
      where.createdAt = { gte: startOfToday };
    } else if (dateRange === 'this-week') {
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      startOfWeek.setHours(0, 0, 0, 0);
      where.createdAt = { gte: startOfWeek };
    } else if (dateRange === 'this-month') {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      where.createdAt = { gte: startOfMonth };
    }

    // Basic counts
    const [totalJobs, completedJobs, avgRatingResult, unsatisfiedCount] = await Promise.all([
      prisma.job.count({ where }),
      prisma.job.count({ where: { ...where, state: 'Completed' } }),
      prisma.job.aggregate({ where: { ...where, rating: { not: null } }, _avg: { rating: true } }),
      prisma.job.count({ where: { ...where, rating: { not: null, lte: 2 } } }),
    ]);

    const completionRate = totalJobs > 0 ? Math.round((completedJobs / totalJobs) * 100) : 0;
    const avgRating = avgRatingResult._avg.rating ? avgRatingResult._avg.rating.toFixed(1) : 'N/A';

    // Internal vs External
    const [internalCount, externalCount] = await Promise.all([
      prisma.job.count({ where: { ...where, isExternal: false } }),
      prisma.job.count({ where: { ...where, isExternal: true } }),
    ]);

    // Average Turnaround Time
    const completedJobDocs = await prisma.job.findMany({
      where: { ...where, state: 'Completed' },
      select: { createdAt: true, updatedAt: true },
    });
    
    let avgTurnaroundHours = 0;
    if (completedJobDocs.length > 0) {
      const totalHours = completedJobDocs.reduce((acc, job) => {
        const diffMs = job.updatedAt.getTime() - job.createdAt.getTime();
        return acc + (diffMs / (1000 * 60 * 60));
      }, 0);
      avgTurnaroundHours = Math.round((totalHours / completedJobDocs.length) * 10) / 10;
    }

    // Job Types Breakdown
    const jobTypesCount = await prisma.job.groupBy({
      by: ['jobTypeId'],
      where,
      _count: { id: true },
    });
    
    const jobTypeDefinitions = await prisma.jobType.findMany({ select: { id: true, name: true } });
    const jobTypesBreakdown = jobTypesCount.map(jt => {
      const typeDef = jobTypeDefinitions.find(d => d.id === jt.jobTypeId);
      return {
        name: typeDef?.name || 'Unknown',
        value: jt._count.id
      };
    });

    // Jobs by status
    const byState = await prisma.job.groupBy({
      by: ['state'],
      where,
      _count: { id: true },
    });
    const byStateData = byState.map(s => ({ name: s.state, value: s._count.id }));

    // Jobs over time
    let daysToTrack = 30;
    if (dateRange === 'this-week') daysToTrack = 7;
    else if (dateRange === 'today') daysToTrack = 1;
    
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - daysToTrack);
    
    const recentJobs = await prisma.job.findMany({
      where: { ...where, createdAt: { gte: pastDate } },
      select: { createdAt: true },
    });

    const jobsByDate: Record<string, number> = {};
    for (let i = daysToTrack - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      jobsByDate[d.toISOString().split('T')[0]] = 0;
    }
    recentJobs.forEach(j => {
      const key = j.createdAt.toISOString().split('T')[0];
      if (jobsByDate[key] !== undefined) jobsByDate[key]++;
    });
    const trendData = Object.entries(jobsByDate).map(([date, count]) => ({
      date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      jobs: count,
    }));

    // Technician performance
    const techsWhere: Prisma.UserWhereInput = { role: 'internal_technician' };
    if (techId !== 'all') {
      techsWhere.id = techId;
    }

    const techs = await prisma.user.findMany({
      where: techsWhere,
      select: {
        id: true,
        name: true,
        assignedJobs: {
          where: { state: 'Completed', ...(outletId !== 'all' ? { outletId } : (scopedIds?.length ? { outletId: { in: scopedIds } } : {})) },
          select: { rating: true, createdAt: true },
        },
      },
    });

    const techPerformance = techs.map(t => {
      let validJobs = t.assignedJobs;
      if (dateRange === 'today') {
        const start = new Date(new Date().setHours(0,0,0,0));
        validJobs = validJobs.filter(j => j.createdAt >= start);
      } else if (dateRange === 'this-week') {
        const start = new Date(); start.setDate(start.getDate() - start.getDay()); start.setHours(0,0,0,0);
        validJobs = validJobs.filter(j => j.createdAt >= start);
      } else if (dateRange === 'this-month') {
        const start = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
        validJobs = validJobs.filter(j => j.createdAt >= start);
      }

      const rated = validJobs.filter(j => j.rating !== null);
      const avg = rated.length > 0
        ? (rated.reduce((acc, j) => acc + (j.rating || 0), 0) / rated.length).toFixed(1)
        : 'N/A';
      const unsatisfied = rated.filter(j => (j.rating || 0) <= 2).length;
      return {
        name: t.name,
        completedJobs: validJobs.length,
        avgRating: avg,
        unsatisfiedCount: unsatisfied,
      };
    }).sort((a, b) => b.completedJobs - a.completedJobs);

    const outlets = await prisma.outlet.findMany({
      where: scopedIds?.length ? { id: { in: scopedIds } } : {},
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });

    const techList = await prisma.user.findMany({
      where: { role: 'internal_technician' },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });

    return apiResponse({
      totalJobs,
      completedJobs,
      completionRate,
      avgRating,
      unsatisfiedJobs: unsatisfiedCount,
      internalCount,
      externalCount,
      avgTurnaroundHours,
      jobTypesBreakdown,
      byStateData,
      trendData,
      techPerformance,
      outlets,
      techList,
    });
  },
  {
    requireAuth: true,
    allowedRoles: ['admin', 'sub_admin', 'operations'],
  }
);
