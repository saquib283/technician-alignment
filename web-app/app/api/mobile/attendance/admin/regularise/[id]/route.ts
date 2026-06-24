import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const authHeader = req.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyJwt(token) as any;
    if (!decoded || !decoded.id || (decoded.role !== 'admin' && decoded.role !== 'hr' && decoded.role !== 'operation')) {
      return NextResponse.json({ error: 'Unauthorized access' }, { status: 403 });
    }

    const { status } = await req.json(); // 'Approved' | 'Rejected'
    if (status !== 'Approved' && status !== 'Rejected') {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    // Process the regularisation if approved
    if (status === 'Approved') {
      const regReq = await prisma.attendanceRegularisation.findUnique({
        where: { id },
      });
      
      if (regReq) {
        // If there's an existing punch, update it. If not, create a new punch.
        if (regReq.punchId) {
          await prisma.punch.update({
            where: { id: regReq.punchId },
            data: {
              punchInAt: regReq.requestedPunchInAt || undefined,
              punchOutAt: regReq.requestedPunchOutAt || undefined,
            },
          });
        } else {
          await prisma.punch.create({
            data: {
              userId: regReq.userId,
              punchInAt: regReq.requestedPunchInAt || regReq.date,
              punchOutAt: regReq.requestedPunchOutAt,
              punchInLat: 0,
              punchInLong: 0,
            },
          });
        }
      }
    }

    const regularisation = await prisma.attendanceRegularisation.update({
      where: { id },
      data: {
        status,
        approvedBy: decoded.id,
      },
    });

    return NextResponse.json(regularisation);
  } catch (error) {
    console.error('Error updating regularisation request:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
