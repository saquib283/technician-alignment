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
    if (!decoded || !decoded.id || (decoded.role !== 'admin' && decoded.role !== 'hr' && decoded.role !== 'operation')) {
      return NextResponse.json({ error: 'Unauthorized access' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const monthStr = searchParams.get('month'); // format YYYY-MM
    if (!monthStr) {
      return NextResponse.json({ error: 'Month parameter required (YYYY-MM)' }, { status: 400 });
    }

    const [year, month] = monthStr.split('-').map(Number);
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    const users = await prisma.user.findMany({
      where: {
        role: { in: ['internal_technician'] },
      },
      select: {
        id: true,
        name: true,
        email: true,
        employeeId: true,
        punches: {
          where: {
            punchInAt: {
              gte: startDate,
              lte: endDate,
            },
          },
        },
        leaveRequests: {
          where: {
            startDate: { lte: endDate },
            endDate: { gte: startDate },
          },
        },
        attendanceRegularisations: {
          where: {
            date: {
              gte: startDate,
              lte: endDate,
            },
          },
        },
      },
    });

    return NextResponse.json(users);
  } catch (error) {
    console.error('Error fetching admin attendance data:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
