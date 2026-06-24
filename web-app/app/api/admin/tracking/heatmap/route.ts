import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'operations', 'outlet'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const url = new URL(req.url);
    const daysParam = url.searchParams.get('days') || '30';
    const techIdParam = url.searchParams.get('techId');
    const filterParam = url.searchParams.get('filter');
    
    const days = parseInt(daysParam, 10);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const whereClause: any = {
      recordedAt: {
        gte: startDate
      }
    };

    if (techIdParam && techIdParam !== 'all') {
      whereClause.userId = techIdParam;
    }

    if (filterParam === 'dead_zones') {
      whereClause.isCached = true;
    }

    // Fetch the location pings
    const pings = await prisma.locationPing.findMany({
      where: whereClause,
      select: {
        lat: true,
        long: true,
        // We only fetch coordinates to save bandwidth
      }
    });

    return NextResponse.json({ success: true, pings });
  } catch (error: any) {
    console.error('Heatmap fetch error:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
