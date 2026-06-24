import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

/**
 * GET /api/reports/ratings — Technician rating analytics
 */
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'operations'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');

  const dateFilter: any = {};
  if (startDate) dateFilter.gte = new Date(startDate);
  if (endDate) dateFilter.lte = new Date(endDate);

  // Get all technicians with their ratings
  const technicians = await prisma.user.findMany({
    where: {
      role: 'internal_technician',
      active: true,
    },
    select: {
      id: true,
      name: true,
      employeeId: true,
      ratingAvg: true,
      profilePhotoUrl: true,
      assignedJobs: {
        where: {
          rating: { not: null },
          ...(Object.keys(dateFilter).length > 0 ? { updatedAt: dateFilter } : {}),
        },
        select: {
          id: true,
          rating: true,
          completionOutcome: true,
          completionType: true,
          state: true,
        },
      },
    },
    orderBy: { ratingAvg: 'desc' },
  });

  // Compute aggregated stats
  const techRatings = technicians.map((tech) => {
    const ratedJobs = tech.assignedJobs.filter((j: any) => j.rating !== null);
    const totalRated = ratedJobs.length;
    const avgRating = totalRated > 0
      ? ratedJobs.reduce((sum: number, j: any) => sum + (j.rating || 0), 0) / totalRated
      : null;

    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    ratedJobs.forEach((j: any) => {
      const r = j.rating as number;
      if (r >= 1 && r <= 5) distribution[r as keyof typeof distribution]++;
    });

    const completionBreakdown = {
      full: tech.assignedJobs.filter((j: any) => j.completionType === 'Full').length,
      partial: tech.assignedJobs.filter((j: any) => j.completionType === 'Partial').length,
      incomplete: tech.assignedJobs.filter((j: any) => j.completionType === 'Incomplete').length,
    };

    const satisfactionBreakdown = {
      satisfied: tech.assignedJobs.filter((j: any) => j.completionOutcome === 'Satisfied').length,
      unsatisfied: tech.assignedJobs.filter((j: any) => j.completionOutcome === 'Unsatisfied').length,
    };

    return {
      id: tech.id,
      name: tech.name,
      employeeId: tech.employeeId,
      profilePhotoUrl: tech.profilePhotoUrl,
      ratingAvg: avgRating ? Math.round(avgRating * 100) / 100 : null,
      totalRated,
      totalJobs: tech.assignedJobs.length,
      distribution,
      completionBreakdown,
      satisfactionBreakdown,
    };
  });

  // Overall stats
  const allRatedJobs = technicians.flatMap((t) => t.assignedJobs.filter((j: any) => j.rating !== null));
  const overallAvg = allRatedJobs.length > 0
    ? allRatedJobs.reduce((sum: number, j: any) => sum + (j.rating || 0), 0) / allRatedJobs.length
    : 0;

  return NextResponse.json({
    technicians: techRatings,
    summary: {
      totalTechnicians: technicians.length,
      totalRatedJobs: allRatedJobs.length,
      overallAverage: Math.round(overallAvg * 100) / 100,
      aboveAverage: techRatings.filter((t) => t.ratingAvg && t.ratingAvg >= overallAvg).length,
      belowAverage: techRatings.filter((t) => t.ratingAvg && t.ratingAvg < overallAvg).length,
    },
  });
}
