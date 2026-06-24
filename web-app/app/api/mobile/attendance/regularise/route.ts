import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';

export async function POST(req: Request) {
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

    const body = await req.json();
    const { date, requestedPunchInAt, requestedPunchOutAt, reason } = body;

    if (!date || !reason) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Optional: Find if there's an existing punch on that date
    const targetDate = new Date(date);
    const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));

    const existingPunch = await prisma.punch.findFirst({
      where: {
        userId: decoded.id,
        punchInAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    const regularisation = await prisma.attendanceRegularisation.create({
      data: {
        userId: decoded.id,
        punchId: existingPunch?.id,
        date: new Date(date),
        requestedPunchInAt: requestedPunchInAt ? new Date(requestedPunchInAt) : null,
        requestedPunchOutAt: requestedPunchOutAt ? new Date(requestedPunchOutAt) : null,
        reason,
      },
    });

    return NextResponse.json(regularisation);
  } catch (error) {
    console.error('Error creating regularisation request:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
