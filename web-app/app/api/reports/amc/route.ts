import { withApiHandler, apiResponse } from '@/lib/api-auth';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';

export const GET = withApiHandler(
  async ({ request, session }) => {
    const { searchParams } = new URL(request.url);
    const dateRange = searchParams.get('dateRange') || 'all';
    const outletId = searchParams.get('outletId') || 'all';
    
    // Support custom dates if dateRange = "custom"
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const scopedIds = session.user.role === 'sub_admin' ? session.user.scopedOutletIds : undefined;
    
    const where: Prisma.AMCContractWhereInput = {};

    if (outletId !== 'all') {
      if (scopedIds?.length && !scopedIds.includes(outletId)) {
        return apiResponse({ error: 'Unauthorized outlet' }, 403);
      }
      where.outlets = { some: { id: outletId } };
    } else if (scopedIds?.length) {
      where.outlets = { some: { id: { in: scopedIds } } };
    }

    // 2. Date Filter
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

    const amcs = await prisma.aMCContract.findMany({
      where,
    });

    const totalAmcs = amcs.length;
    let activeAmcs = 0;
    let expiredAmcs = 0;
    let totalServicesAllowed = 0;
    let totalServicesConsumed = 0;

    amcs.forEach(amc => {
      if (amc.status === 'Active') activeAmcs++;
      else if (amc.status === 'Expired') expiredAmcs++;
    
      
      totalServicesAllowed += amc.totalServices;
      totalServicesConsumed += amc.usedServices;
    });
    
    const utilizationRate = totalServicesAllowed > 0 
      ? Math.round((totalServicesConsumed / totalServicesAllowed) * 100) 
      : 0;

    // Vendor Distribution
    const vendorsCount = await prisma.aMCContract.groupBy({
      by: ['vendorId'],
      where,
      _count: { id: true },
    });

    const vendorDefinitions = await prisma.vendor.findMany({ select: { id: true, name: true } });
    const vendorDistribution = vendorsCount.map(vc => {
      const vendorDef = vendorDefinitions.find(d => d.id === vc.vendorId);
      return {
        name: vendorDef?.name || 'Unknown',
        value: vc._count.id
      };
    });

    return apiResponse({
      totalAmcs,
      activeAmcs,
      expiredAmcs,
      utilizationRate,
      vendorDistribution,
    });
  },
  {
    requireAuth: true,
    allowedRoles: ['admin', 'sub_admin', 'operations'],
  }
);
