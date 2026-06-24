import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';
import crypto from 'crypto';

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing or invalid authorization header' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyJwt(token) as any;

    if (!decoded || !decoded.id || decoded.role !== 'outlet') {
      return NextResponse.json({ error: 'Unauthorized: Only outlets can assign external vendors via this endpoint' }, { status: 403 });
    }

    const { jobTypeId, description, priority } = await req.json();

    if (!jobTypeId || !description) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Create the job for an external vendor (with no technician assigned yet)
    // The onboarding QR code will allow the external vendor to claim it.
    const job = await prisma.job.create({
      data: {
        outletId: decoded.outletId,
        jobTypeId,
        description,
        priority: priority || 'Medium',
        state: 'Created',
        scheduledStart: new Date(),
        createdBy: decoded.id,
      },
    });

    return NextResponse.json({ success: true, jobId: job.id });
  } catch (error) {
    console.error('Mobile create external job error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
