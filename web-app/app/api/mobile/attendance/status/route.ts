import { NextResponse } from 'next/server';
import { prisma as db } from '@/lib/prisma';

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    const user = await db.user.findFirst({ where: { refreshToken: token } });
    if (!user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const punch = await db.punch.findFirst({
      where: {
        userId: user.id,
        punchInAt: { gte: today },
      },
      orderBy: { punchInAt: 'desc' },
    });

    if (!punch) {
      return NextResponse.json({ status: 'punched_out' });
    }

    if (!punch.punchOutAt) {
      return NextResponse.json({ status: 'punched_in', punchTime: punch.punchInAt });
    } else {
      return NextResponse.json({ status: 'punched_out', punchTime: punch.punchOutAt });
    }
  } catch (error) {
    console.error('Attendance status error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
