import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyJwt(token) as any;
    if (!decoded || !decoded.id) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const monthStr = searchParams.get('month'); // format YYYY-MM
    let targetUserId: string;
    const qUserId = searchParams.get('userId');

    if (!monthStr) {
      return NextResponse.json({ error: 'Month parameter required (YYYY-MM)' }, { status: 400 });
    }

    if (qUserId) {
      if (decoded.role !== 'admin' && decoded.role !== 'hr' && decoded.role !== 'operation') {
        return NextResponse.json({ error: 'Unauthorized to view other users' }, { status: 403 });
      }
      targetUserId = qUserId;
    } else {
      targetUserId = decoded.id;
    }

    const [year, month] = monthStr.split('-').map(Number);
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    const [punches, leaves, regularisations] = await Promise.all([
      prisma.punch.findMany({
        where: {
          userId: targetUserId,
          punchInAt: {
            gte: startDate,
            lte: endDate,
          },
        },
        orderBy: { punchInAt: 'asc' },
      }),
      prisma.leaveRequest.findMany({
        where: {
          userId: targetUserId,
          startDate: { lte: endDate },
          endDate: { gte: startDate },
        },
        orderBy: { startDate: 'asc' },
      }),
      prisma.attendanceRegularisation.findMany({
        where: {
          userId: targetUserId,
          date: {
            gte: startDate,
            lte: endDate,
          },
        },
        orderBy: { date: 'asc' },
      }),
    ]);

    return NextResponse.json({
      punches,
      leaves,
      regularisations,
    });
  } catch (error) {
    console.error('Error fetching calendar data:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
