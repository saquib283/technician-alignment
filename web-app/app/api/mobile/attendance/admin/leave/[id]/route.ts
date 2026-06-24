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

    const leave = await prisma.leaveRequest.update({
      where: { id },
      data: {
        status,
        approvedBy: decoded.id,
      },
    });

    return NextResponse.json(leave);
  } catch (error) {
    console.error('Error updating leave request:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
