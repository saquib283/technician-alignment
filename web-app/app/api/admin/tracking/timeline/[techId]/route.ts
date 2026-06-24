import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function GET(req: Request, { params }: { params: Promise<{ techId: string }> }) {
  const { techId } = await params;
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'operations', 'outlet'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const url = new URL(req.url);
    const startDateParam = url.searchParams.get('startDate');
    const endDateParam = url.searchParams.get('endDate');
    
    // Default to today if not provided
    const startOfDay = startDateParam ? new Date(startDateParam) : new Date();
    if (!startDateParam) startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = endDateParam ? new Date(endDateParam) : new Date();
    if (!endDateParam) endOfDay.setHours(23, 59, 59, 999);

    // Fetch the location pings for the day
    const pings = await prisma.locationPing.findMany({
      where: {
        userId: techId,
        recordedAt: {
          gte: startOfDay,
          lte: endOfDay,
        }
      },
      orderBy: { recordedAt: 'asc' },
    });

    // Fetch jobs worked on that day
    const jobs = await prisma.job.findMany({
      where: {
        technicianId: techId,
        updatedAt: {
          gte: startOfDay,
          lte: endOfDay,
        }
      },
      include: {
        outlet: { select: { name: true, lat: true, long: true } },
        jobType: { select: { name: true } },
        events: {
          orderBy: { timestamp: 'asc' },
          select: { eventType: true, timestamp: true, details: true }
        }
      }
    });

    return NextResponse.json({ success: true, pings, jobs });
  } catch (error: any) {
    console.error('Timeline fetch error:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
