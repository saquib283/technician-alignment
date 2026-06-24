import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';
import { getSettingValue } from '@/lib/db/settings';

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
    const job = await prisma.job.findUnique({ 
      where: { id }, 
      select: { technicianId: true, state: true, outletId: true } 
    });

    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    if (job.technicianId !== decoded.id && decoded.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized to update this job' }, { status: 403 });
    }

    // Terminated jobs shouldn't be generating OTPs
    if (job.state === 'Completed' || job.state === 'Cancelled') {
      return NextResponse.json({ error: 'Job is already completed or cancelled' }, { status: 400 });
    }

    // Generate new OTPs
    const startOtp = Math.floor(1000 + Math.random() * 9000).toString();
    const happyCode = Math.floor(1000 + Math.random() * 9000).toString();
    const unhappyCode = Math.floor(1000 + Math.random() * 9000).toString();
    
    const otpExpiryMin = parseInt((await getSettingValue('otpExpiry')) || '10', 10);
    const otpExpiresAt = new Date(Date.now() + otpExpiryMin * 60000);

    await prisma.job.update({
      where: { id },
      data: {
        startOtp,
        happyCode,
        unhappyCode,
        otpExpiresAt,
      },
    });

    // Fire notifications to send the new OTP to the outlet
    const { onOtpGenerated, onCodesGenerated } = await import('@/lib/notifications/triggers');
    await onOtpGenerated(id, job.outletId, startOtp);
    await onCodesGenerated(id, job.outletId, happyCode, unhappyCode);

    return NextResponse.json({ success: true, message: 'New OTP sent to outlet' });
  } catch (error) {
    console.error('OTP regenerate error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
