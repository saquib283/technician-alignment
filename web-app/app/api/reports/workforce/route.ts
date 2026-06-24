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
    
    // Workforce only applies to Internal Technicians for punches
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

    const totalTechs = techs.length;
    let avgTechRating = 0;
    let sumRatings = 0;
    let ratedJobsCount = 0;

    let dateFilter: Prisma.DateTimeFilter | undefined = undefined;
    const now = new Date();
    if (dateRange === 'today') {
      dateFilter = { gte: new Date(now.setHours(0, 0, 0, 0)) };
    } else if (dateRange === 'this-week') {
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      startOfWeek.setHours(0, 0, 0, 0);
      dateFilter = { gte: startOfWeek };
    } else if (dateRange === 'this-month') {
      dateFilter = { gte: new Date(now.getFullYear(), now.getMonth(), 1) };
    } else if (dateRange === 'custom' && startDate && endDate) {
      dateFilter = { gte: new Date(startDate), lte: new Date(endDate) };
    }

    const techPerformance = techs.map(t => {
      let validJobs = t.assignedJobs;
      if (dateFilter?.gte) {
        validJobs = validJobs.filter(j => j.createdAt >= dateFilter!.gte!);
        if (dateFilter.lte) {
           validJobs = validJobs.filter(j => j.createdAt <= dateFilter!.lte!);
        }
      }

      const rated = validJobs.filter(j => j.rating !== null);
      rated.forEach(j => {
        sumRatings += j.rating!;
        ratedJobsCount++;
      });
      
      const avg = rated.length > 0 ? (rated.reduce((acc, j) => acc + (j.rating || 0), 0) / rated.length) : 0;
      return {
        name: t.name,
        completedJobs: validJobs.length,
        avgRating: avg.toFixed(1),
        unsatisfiedCount: rated.filter(j => (j.rating || 0) <= 2).length,
      };
    }).sort((a, b) => b.completedJobs - a.completedJobs);

    if (ratedJobsCount > 0) {
      avgTechRating = Math.round((sumRatings / ratedJobsCount) * 10) / 10;
    }

    return apiResponse({
      totalTechs,
      avgTechRating,
      techPerformance,
    });
  },
  {
    requireAuth: true,
    allowedRoles: ['admin', 'sub_admin', 'operations'],
  }
);
