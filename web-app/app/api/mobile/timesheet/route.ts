import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing or invalid authorization header' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyJwt(token) as any;

    if (!decoded || !decoded.id) {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const monthStr = searchParams.get('month');
    const yearStr = searchParams.get('year');

    let startDate: Date;
    let endDate: Date;

    if (monthStr && yearStr) {
      const month = parseInt(monthStr, 10) - 1; // 0-indexed in JS
      const year = parseInt(yearStr, 10);
      startDate = new Date(year, month, 1);
      endDate = new Date(year, month + 1, 0, 23, 59, 59, 999);
    } else {
      // Default to last 30 days
      endDate = new Date();
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);
    }

    const punches = await prisma.punch.findMany({
      where: {
        userId: decoded.id,
        punchInAt: { gte: startDate, lte: endDate }
      },
      orderBy: { punchInAt: 'desc' }
    });

    const jobEntries = await prisma.jobTimeEntry.findMany({
      where: {
        technicianId: decoded.id,
        startTime: { gte: startDate, lte: endDate }
      },
      include: {
        job: { select: { id: true, jobType: { select: { name: true } } } }
      },
      orderBy: { startTime: 'desc' }
    });

    // Grouping by date (YYYY-MM-DD)
    const summary: Record<string, { shiftMins: number, jobMins: number, travelMins: number }> = {};
    
    punches.forEach(p => {
      const dateStr = p.punchInAt.toISOString().split('T')[0];
      if (!summary[dateStr]) summary[dateStr] = { shiftMins: 0, jobMins: 0, travelMins: 0 };
      if (p.punchOutAt) {
        summary[dateStr].shiftMins += Math.round((p.punchOutAt.getTime() - p.punchInAt.getTime()) / 60000);
      }
    });

    jobEntries.forEach(e => {
      const dateStr = e.startTime.toISOString().split('T')[0];
      if (!summary[dateStr]) summary[dateStr] = { shiftMins: 0, jobMins: 0, travelMins: 0 };
      if (e.durationMins) {
        if (e.remarks === 'Travel Time') {
          summary[dateStr].travelMins += e.durationMins;
        } else {
          summary[dateStr].jobMins += e.durationMins;
        }
      }
    });

    return NextResponse.json({
      success: true,
      timesheet: {
        punches,
        jobEntries,
        summary
      }
    });

  } catch (error) {
    console.error('Mobile timesheet error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
