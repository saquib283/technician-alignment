import { prisma } from '@/lib/prisma';
import { unstable_cache } from 'next/cache';

async function fetchAdminStats(outletIds?: string[]) {
  const where = outletIds?.length ? { outletId: { in: outletIds } } : {};
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 7);
  const now = new Date();
  
  // Chunk 1: Core KPIs
  const [
    jobsToday, jobsThisWeek, totalJobs, avgRating, techUtilization,
    completedThisWeek, byState, totalOutlets, internalTechs, externalTechs
  ] = await Promise.all([
    prisma.job.count({ where: { ...where, createdAt: { gte: today } } }),
    prisma.job.count({ where: { ...where, createdAt: { gte: weekAgo } } }),
    prisma.job.count({ where }),
    prisma.job.aggregate({ where: { ...where, rating: { not: null } }, _avg: { rating: true } }),
    prisma.user.count({
      where: { role: 'internal_technician', active: true, assignedJobs: { some: { state: { in: ['Assigned', 'EnRoute', 'OnSite', 'InProgress'] } } } },
    }),
    prisma.job.count({ where: { ...where, state: 'Completed', updatedAt: { gte: weekAgo } } }),
    prisma.job.groupBy({ by: ['state'], where, _count: { id: true } }),
    prisma.outlet.count({ where: { active: true } }),
    prisma.user.count({ where: { role: 'internal_technician', active: true } }),
    prisma.externalTechnician.count(),
  ]);

  // Chunk 2: Aggregations & Statuses
  const [
    urgentJobs, awaitingAssignment, overdueJobs, unsatisfiedJobs,
    priorityBreakdownRaw, ratingDistributionRaw, recentCompletedJobsForTat, rawTrend
  ] = await Promise.all([
    prisma.job.count({ where: { ...where, OR: [{ priority: 'Urgent' }, { priority: 'High' }] } }),
    prisma.job.count({ where: { ...where, state: 'Created' } }),
    prisma.job.count({ where: { ...where, isOverdue: true, state: { notIn: ['Completed', 'Cancelled'] } } }),
    prisma.job.count({ where: { ...where, state: 'Completed', rating: { lte: 2 } } }),
    prisma.job.groupBy({ by: ['priority'], where, _count: { id: true } }),
    prisma.job.groupBy({ by: ['rating'], where: { ...where, rating: { not: null } }, _count: { id: true } }),
    prisma.job.findMany({ where: { ...where, state: 'Completed', updatedAt: { gte: weekAgo } }, select: { createdAt: true, updatedAt: true } }),
    prisma.job.groupBy({ by: ['createdAt'], where: { ...where, createdAt: { gte: weekAgo } }, _count: { id: true } })
  ]);

  // Chunk 3: Relational lists
  const [recentJobs, activeRequests, jobTypes, leaderboard, activityFeed] = await Promise.all([
    prisma.job.findMany({ where, orderBy: { createdAt: 'desc' }, take: 5, include: { outlet: { select: { name: true, code: true } }, technician: { select: { name: true, id: true } }, jobType: { select: { name: true } } } }),
    Promise.resolve([]),
    prisma.jobType.findMany({ select: { name: true, _count: { select: { jobs: { where } } } } }),
    prisma.user.findMany({ where: { role: 'internal_technician', active: true }, take: 5, select: { id: true, name: true, profilePhotoUrl: true, _count: { select: { assignedJobs: { where: { state: 'Completed' } } } } }, orderBy: { assignedJobs: { _count: 'desc' } } }),
    prisma.jobEvent.findMany({ take: 10, orderBy: { timestamp: 'desc' }, include: { actor: { select: { name: true, role: true } }, job: { select: { id: true, outlet: { select: { name: true } } } } } })
  ]);

  const trendData = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i); d.setHours(0, 0, 0, 0);
    const nextD = new Date(d); nextD.setDate(nextD.getDate() + 1);
    const jobsCount = rawTrend.filter(t => t.createdAt >= d && t.createdAt < nextD).reduce((sum, curr) => sum + curr._count.id, 0);
    trendData.push({ date: d.toLocaleDateString('en-US', { weekday: 'short' }), jobs: jobsCount });
  }

  let totalTatHours = 0;
  recentCompletedJobsForTat.forEach(job => { totalTatHours += (job.updatedAt.getTime() - job.createdAt.getTime()) / (1000 * 60 * 60); });
  const avgTurnaroundHours = recentCompletedJobsForTat.length > 0 ? Number((totalTatHours / recentCompletedJobsForTat.length).toFixed(1)) : 0;

  return {
    jobsToday, jobsThisWeek, totalJobs,
    avgRating: avgRating._avg.rating ? Number(avgRating._avg.rating.toFixed(1)) : 0,
    techUtilization: internalTechs > 0 ? Math.round((techUtilization / internalTechs) * 100) : 0,
    completedThisWeek,
    byState: byState.reduce((acc, item) => ({ ...acc, [item.state]: item._count.id }), {} as Record<string, number>),
    totalOutlets, internalTechs, externalTechs, recentJobs, activeRequests, trendData, urgentJobs,
    jobTypes: jobTypes.map(jt => ({ name: jt.name, value: jt._count.jobs })).filter(jt => jt.value > 0),
    leaderboard, activityFeed, awaitingAssignment, overdueJobs, unsatisfiedJobs,
    priorityBreakdown: priorityBreakdownRaw.map(p => ({ name: p.priority, value: p._count.id })),
    ratingDistribution: ratingDistributionRaw.map(r => ({ name: `${r.rating} Stars`, value: r._count.id })).sort((a,b) => a.name.localeCompare(b.name)),
    avgTurnaroundHours
  };
}

export async function getAdminStats(outletIds?: string[]) {
  const cacheKey = `admin-stats-${outletIds?.join(',') || 'all'}`;
  return unstable_cache(
    async () => fetchAdminStats(outletIds),
    [cacheKey],
    { revalidate: 60, tags: ['admin-stats'] }
  )();
}

async function fetchOpsStats(outletIds?: string[]) {
  const where = outletIds?.length ? { outletId: { in: outletIds } } : {};
  const now = new Date();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const weekAgo = new Date(today); weekAgo.setDate(weekAgo.getDate() - 7);

  const [activeJobs, awaitingAssignment, overdueJobs, unsatisfiedJobs] = await Promise.all([
    prisma.job.count({ where: { ...where, state: { in: ['Assigned', 'EnRoute', 'OnSite', 'InProgress', 'AwaitingConfirmation'] } } }),
    prisma.job.count({ where: { ...where, state: 'Created' } }),
    prisma.job.count({ where: { ...where, isOverdue: true, state: { notIn: ['Completed', 'Cancelled'] } } }),
    prisma.job.count({ where: { ...where, state: 'Completed', rating: { lte: 2 } } })
  ]);
  const [recentJobs, activeRequests, activityFeed, trendDataRaw] = await Promise.all([
    prisma.job.findMany({ where, orderBy: { createdAt: 'desc' }, take: 5, include: { outlet: { select: { name: true, code: true } }, technician: { select: { name: true, id: true } }, jobType: { select: { name: true } } } }),
    Promise.resolve([]),
    prisma.jobEvent.findMany({ take: 10, orderBy: { timestamp: 'desc' }, include: { actor: { select: { name: true, role: true } }, job: { select: { id: true, outlet: { select: { name: true } } } } } }),
    prisma.job.groupBy({ by: ['createdAt'], where: { ...where, createdAt: { gte: weekAgo } }, _count: { id: true } })
  ]);

  const trendData = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i); d.setHours(0, 0, 0, 0);
    const nextD = new Date(d); nextD.setDate(nextD.getDate() + 1);
    const jobsCount = trendDataRaw.filter(t => t.createdAt >= d && t.createdAt < nextD).reduce((sum, curr) => sum + curr._count.id, 0);
    trendData.push({ date: d.toLocaleDateString('en-US', { weekday: 'short' }), jobs: jobsCount });
  }

  return { activeJobs, awaitingAssignment, overdueJobs, unsatisfiedJobs, recentJobs, activeRequests, activityFeed, trendData };
}

export async function getOpsStats(outletIds?: string[]) {
  const cacheKey = `ops-stats-${outletIds?.join(',') || 'all'}`;
  return unstable_cache(
    async () => fetchOpsStats(outletIds),
    [cacheKey],
    { revalidate: 60, tags: ['ops-stats'] }
  )();
}

export async function getOutletStats(outletId: string) {
  const cacheKey = `outlet-stats-${outletId}`;
  return unstable_cache(
    async () => {
      const now = new Date();
      const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
      sixMonthsAgo.setDate(1);
      sixMonthsAgo.setHours(0, 0, 0, 0);


      const [
        activeMaintenanceIssues,
        invoicesThisMonth,
        paymentsThisMonth,
        activeAmcContracts,
        completedJobsForTat,
        jobsForCategoryRaw,
        rawExpenseTrendInvoices,
        rawExpenseTrendPayments,
        rawResolutionSource,
        amcContractsData,
        topVendorsRaw,
        recentJobs,
        enRouteJobs,
        upcomingJobs,
        slaStatsRaw,
        totalDowntimeRaw,
        firstTimeFixStatsRaw,
        awaitingReviewJobs,
        topRatedTechsRaw,
        jobsByStateRaw,
        satisfiedJobsCount,
        unsatisfiedJobsCount,
        completedJobsCount,
        totalVendorsCount
      ] = await Promise.all([
        prisma.job.count({ where: { outletId, state: { notIn: ['Completed', 'Cancelled'] } } }),
        prisma.invoice.aggregate({ where: { job: { outletId }, createdAt: { gte: thisMonth } }, _sum: { amount: true } }),
        prisma.payment.aggregate({ where: { job: { outletId }, createdAt: { gte: thisMonth } }, _sum: { amount: true } }),
        prisma.aMCContract.count({ where: { OR: [{ isGlobal: true }, { outlets: { some: { id: outletId } } }], status: 'Active' } }),
        prisma.job.findMany({ where: { outletId, state: 'Completed', updatedAt: { gte: sixMonthsAgo } }, select: { createdAt: true, updatedAt: true } }),
        prisma.job.groupBy({ by: ['jobTypeId'], where: { outletId }, _count: { id: true } }),
        prisma.invoice.findMany({ where: { job: { outletId }, createdAt: { gte: sixMonthsAgo } }, select: { createdAt: true, amount: true } }),
        prisma.payment.findMany({ where: { job: { outletId }, createdAt: { gte: sixMonthsAgo } }, select: { createdAt: true, amount: true } }),
        prisma.job.groupBy({ by: ['isExternal', 'amcContractId'], where: { outletId, state: 'Completed' }, _count: { id: true } }),
        prisma.aMCContract.findMany({ where: { OR: [{ isGlobal: true }, { outlets: { some: { id: outletId } } }], status: 'Active' }, select: { id: true, contractName: true, contractNumber: true, totalServices: true, usedServices: true } }),
        prisma.job.groupBy({ by: ['vendorId'], where: { outletId, vendorId: { not: null }, state: 'Completed' }, _count: { id: true }, orderBy: { _count: { id: 'desc' } }, take: 5 }),
        prisma.job.findMany({ where: { outletId }, orderBy: { updatedAt: 'desc' }, take: 10, include: { technician: { select: { name: true, profilePhotoUrl: true } }, jobType: { select: { name: true } }, externalTechnician: { select: { name: true } } } }),
        prisma.job.findMany({ where: { outletId, state: 'EnRoute' }, include: { technician: { select: { id: true, name: true, phone: true, lastLocationLat: true, lastLocationLng: true, profilePhotoUrl: true } }, externalTechnician: { select: { id: true, name: true, phone: true } }, jobType: { select: { name: true } } } }),
        prisma.job.findMany({ where: { outletId, scheduledStart: { gt: now }, state: { notIn: ['Completed', 'Cancelled'] } }, orderBy: { scheduledStart: 'asc' }, take: 5, include: { technician: { select: { name: true, profilePhotoUrl: true } }, externalTechnician: { select: { name: true } }, jobType: { select: { name: true } } } }),
        prisma.job.groupBy({ by: ['isOverdue'], where: { outletId, state: 'Completed' }, _count: { id: true } }),
        prisma.job.aggregate({ where: { outletId, state: 'Completed' }, _sum: { actualDuration: true } }),
        prisma.job.groupBy({ by: ['completionOutcome'], where: { outletId, state: 'Completed' }, _count: { id: true } }),
        prisma.job.findMany({ where: { outletId, state: 'AwaitingRating' }, orderBy: { updatedAt: 'desc' }, include: { technician: { select: { name: true, profilePhotoUrl: true } }, externalTechnician: { select: { name: true } }, jobType: { select: { name: true } } } }),
        prisma.job.groupBy({ by: ['technicianId'], where: { outletId, isExternal: false, state: 'Completed', rating: { not: null }, technicianId: { not: null } }, _avg: { rating: true }, _count: { id: true } }),
        prisma.job.groupBy({ by: ['state'], where: { outletId }, _count: { id: true } }),
        prisma.job.count({ where: { outletId, state: 'Completed', rating: { gte: 4 } } }),
        prisma.job.count({ where: { outletId, state: 'Completed', rating: { lte: 3, not: null } } }),
        prisma.job.count({ where: { outletId, state: 'Completed' } }),
        prisma.vendor.count({
          where: {
            active: true,
            OR: [
              { isGlobal: true },
              { outletId: outletId }
            ]
          }
        })
      ]);

      const monthlyMaintenanceSpend = (invoicesThisMonth._sum.amount || 0) + (paymentsThisMonth._sum.amount || 0);

      let totalTatHours = 0;
      completedJobsForTat.forEach(job => { totalTatHours += (job.updatedAt.getTime() - job.createdAt.getTime()) / (1000 * 60 * 60); });
      const avgTurnaroundHours = completedJobsForTat.length > 0 ? Number((totalTatHours / completedJobsForTat.length).toFixed(1)) : 0;

      // Force rebuild to clear turbopack cache
      const expenseMap = new Map<string, number>();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(); d.setMonth(d.getMonth() - i);
        const monthKey = d.toLocaleString('en-US', { month: 'short' });
        expenseMap.set(monthKey, 0);
      }
      rawExpenseTrendInvoices.forEach(inv => {
        const key = inv.createdAt.toLocaleString('en-US', { month: 'short' });
        if (expenseMap.has(key)) expenseMap.set(key, expenseMap.get(key)! + (inv.amount || 0));
      });
      rawExpenseTrendPayments.forEach(pay => {
        const key = pay.createdAt.toLocaleString('en-US', { month: 'short' });
        if (expenseMap.has(key)) expenseMap.set(key, expenseMap.get(key)! + (pay.amount || 0));
      });
      const expenseTrend = Array.from(expenseMap.entries()).map(([month, amount]) => ({ month, amount }));

      let internalCount = 0;
      let vendorCount = 0;
      let amcCount = 0;
      rawResolutionSource.forEach(rs => {
        if (!rs.isExternal) internalCount += rs._count.id;
        else if (rs.amcContractId) amcCount += rs._count.id;
        else vendorCount += rs._count.id;
      });
      const resolutionSource = [
        { name: 'Internal', value: internalCount },
        { name: 'Vendor', value: vendorCount },
        { name: 'AMC', value: amcCount }
      ].filter(r => r.value > 0);

      const jobTypeIds = jobsForCategoryRaw.map(j => j.jobTypeId);
      const jobTypesList = await prisma.jobType.findMany({ where: { id: { in: jobTypeIds } }, select: { id: true, name: true } });
      const jobTypeMap = new Map(jobTypesList.map(jt => [jt.id, jt.name]));
      const jobsByCategory = jobsForCategoryRaw.map(j => ({ name: jobTypeMap.get(j.jobTypeId) || 'Unknown', value: j._count.id }));

      const allVendorsList = await prisma.vendor.findMany({ 
        where: { OR: [{ isGlobal: true }, { outletId }] }, 
        select: { id: true, name: true, active: true } 
      });
      const vendorJobCounts = new Map(topVendorsRaw.map(v => [v.vendorId, v._count.id]));
      
      const topVendors = allVendorsList.map(v => ({
        id: v.id,
        name: v.name,
        active: v.active,
        jobs: vendorJobCounts.get(v.id) || 0
      })).sort((a, b) => b.jobs - a.jobs).slice(0, 5);

      let overdueCount = 0;
      let onTimeCount = 0;
      slaStatsRaw.forEach(stat => {
        if (stat.isOverdue) overdueCount += stat._count.id;
        else onTimeCount += stat._count.id;
      });
      const slaCompliance = (onTimeCount + overdueCount) > 0 ? Math.round((onTimeCount / (onTimeCount + overdueCount)) * 100) : 100;

      let firstTimeFixCount = 0;
      let totalOutcomeCount = 0;
      firstTimeFixStatsRaw.forEach(stat => {
        totalOutcomeCount += stat._count.id;
        if (stat.completionOutcome === 'Successful Completion' || stat.completionOutcome === 'Resolved') firstTimeFixCount += stat._count.id;
      });
      const firstTimeFixRate = totalOutcomeCount > 0 ? Math.round((firstTimeFixCount / totalOutcomeCount) * 100) : 100;

      const techIds = topRatedTechsRaw.map(t => t.technicianId).filter(Boolean) as string[];
      const techsList = await prisma.user.findMany({ where: { id: { in: techIds } }, select: { id: true, name: true, profilePhotoUrl: true } });
      const techMap = new Map(techsList.map(t => [t.id, t]));
      const topRatedTechs = topRatedTechsRaw.map(t => ({
        id: t.technicianId,
        name: techMap.get(t.technicianId!)?.name || 'Unknown',
        profilePhotoUrl: techMap.get(t.technicianId!)?.profilePhotoUrl,
        avgRating: t._avg.rating || 0,
        jobs: t._count.id
      })).sort((a, b) => b.avgRating - a.avgRating).slice(0, 5);

      const outlet = await prisma.outlet.findUnique({ where: { id: outletId } });

      return {
        outlet,
        activeMaintenanceIssues,
        monthlyMaintenanceSpend,
        activeAmcContracts,
        avgTurnaroundHours,
        expenseTrend,
        resolutionSource,
        jobsByCategory,
        amcUtilization: amcContractsData,
        topVendors,
        totalVendorsCount,
        recentJobs,
        recentRequests: [],
        enRouteJobs,
        upcomingJobs,
        slaCompliance,
        totalDowntimeHours: Math.round((totalDowntimeRaw._sum.actualDuration || 0) / 60),
        firstTimeFixRate,
        awaitingReviewJobs,
        topRatedTechs,
        jobsByState: jobsByStateRaw.reduce((acc, item) => ({ ...acc, [item.state]: item._count.id }), {} as Record<string, number>),
        satisfiedJobsCount,
        unsatisfiedJobsCount,
        completedJobsCount
      };
    },
    [cacheKey],
    { revalidate: 30, tags: [`outlet-stats-${outletId}`] }
  )();
}

export async function getTechnicianStats(userId: string) {
  const cacheKey = `tech-stats-${userId}`;
  return unstable_cache(
    async () => {
      const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
      const [assignedJobs, inProgressJobs, completedThisWeek] = await Promise.all([
        prisma.job.count({ where: { technicianId: userId, state: { in: ['Assigned', 'EnRoute', 'OnSite'] } } }),
        prisma.job.count({ where: { technicianId: userId, state: 'InProgress' } }),
        prisma.job.count({ where: { technicianId: userId, state: 'Completed', updatedAt: { gte: weekAgo } } }),
      ]);
      const [avgRating, upcomingJobs, recentCompleted] = await Promise.all([
        prisma.job.aggregate({ where: { technicianId: userId, rating: { not: null } }, _avg: { rating: true } }),
        prisma.job.findMany({ where: { technicianId: userId, state: { in: ['Assigned', 'EnRoute', 'OnSite', 'InProgress'] } }, orderBy: { scheduledStart: 'asc' }, take: 5, include: { outlet: { select: { name: true, address: true } }, jobType: { select: { name: true } } } }),
        prisma.job.findMany({ where: { technicianId: userId, state: 'Completed' }, orderBy: { updatedAt: 'desc' }, take: 5, include: { outlet: { select: { name: true } }, jobType: { select: { name: true } } } })
      ]);
      return { assignedJobs, inProgressJobs, completedThisWeek, avgRating: avgRating._avg.rating ? Number(avgRating._avg.rating.toFixed(1)) : 0, upcomingJobs, recentCompleted };
    },
    [cacheKey],
    { revalidate: 30, tags: [`tech-stats-${userId}`] }
  )();
}

export async function getVendorStats(vendorId: string) {
  const cacheKey = `vendor-stats-${vendorId}`;
  return unstable_cache(
    async () => {
      const now = new Date();
      const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const [activeJobs, awaitingAssignment, completedThisMonth, totalInvoices] = await Promise.all([
        prisma.job.count({ where: { vendorId, state: { notIn: ['Completed', 'Cancelled'] } } }),
        prisma.job.count({ where: { vendorId, state: 'Created', isExternal: true, externalTechnician: null } }),
        prisma.job.count({ where: { vendorId, state: 'Completed', updatedAt: { gte: thisMonth } } }),
        prisma.invoice.aggregate({ where: { vendorId }, _sum: { amount: true } })
      ]);

      const [recentJobs, technicians] = await Promise.all([
        prisma.job.findMany({ 
          where: { vendorId }, 
          orderBy: { createdAt: 'desc' }, 
          take: 5, 
          include: { 
            outlet: { select: { name: true, code: true } }, 
            externalTechnician: { select: { name: true, phone: true } }, 
            jobType: { select: { name: true } } 
          } 
        }),
        prisma.externalTechnician.count({ where: { vendorId } })
      ]);

      return { 
        activeJobs, 
        awaitingAssignment, 
        completedThisMonth, 
        totalEarnings: totalInvoices._sum.amount || 0,
        recentJobs,
        technicians
      };
    },
    [cacheKey],
    { revalidate: 30, tags: [`vendor-stats-${vendorId}`] }
  )();
}

export async function getExternalTechnicianStats(userId: string) {
  const cacheKey = `external-tech-stats-${userId}`;
  return unstable_cache(
    async () => {
      const now = new Date();
      const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      // Find the external technician record linked to this user
      const extTech = await prisma.externalTechnician.findUnique({
        where: { userId }
      });

      if (!extTech) {
        return { activeJobs: 0, completedThisMonth: 0, recentJobs: [] };
      }

      const [activeJobs, completedThisMonth] = await Promise.all([
        prisma.job.count({ where: { externalTechnician: { id: extTech.id }, state: { notIn: ['Completed', 'Cancelled'] } } }),
        prisma.job.count({ where: { externalTechnician: { id: extTech.id }, state: 'Completed', updatedAt: { gte: thisMonth } } }),
      ]);

      const recentJobs = await prisma.job.findMany({ 
        where: { externalTechnician: { id: extTech.id } }, 
        orderBy: { createdAt: 'desc' }, 
        take: 5, 
        include: { 
          outlet: { select: { name: true, code: true, address: true } }, 
          jobType: { select: { name: true } } 
        } 
      });

      return { 
        activeJobs, 
        completedThisMonth, 
        recentJobs
      };
    },
    [cacheKey],
    { revalidate: 30, tags: [`external-tech-stats-${userId}`] }
  )();
}
