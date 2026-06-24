import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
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

    const { id } = await params;
    const { startTime, durationMins, remarks } = await req.json();

    if (!startTime || !durationMins || durationMins <= 0) {
      return NextResponse.json({ error: 'Valid start time and duration are required' }, { status: 400 });
    }

    const start = new Date(startTime);
    const end = new Date(start.getTime() + durationMins * 60000);

    const timeEntry = await prisma.jobTimeEntry.create({
      data: {
        jobId: id,
        technicianId: decoded.id,
        startTime: start,
        endTime: end,
        durationMins,
        remarks: remarks || 'Manual Entry',
      }
    });

    // Update actualDuration on job
    await prisma.job.update({
      where: { id },
      data: {
        actualDuration: { increment: durationMins }
      }
    });

    return NextResponse.json({ success: true, timeEntry });

  } catch (error) {
    console.error('Manual time entry error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
