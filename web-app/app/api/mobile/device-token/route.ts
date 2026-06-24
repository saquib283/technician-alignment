import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';

/**
 * POST /api/mobile/device-token — Register or update FCM device token
 */
export async function POST(req: Request) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const decoded = verifyJwt(authHeader.split(' ')[1]) as { id: string } | null;
  if (!decoded) {
    return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
  }

  const body = await req.json();
  const { token, platform } = body;

  if (!token) {
    return NextResponse.json({ error: 'Device token is required' }, { status: 400 });
  }

  try {
    // Upsert — if this exact token already exists for this user, update it; otherwise create
    await prisma.deviceToken.upsert({
      where: { token },
      update: {
        userId: decoded.id,
        platform: platform || 'android',
        active: true,
        updatedAt: new Date(),
      },
      create: {
        userId: decoded.id,
        token,
        platform: platform || 'android',
        active: true,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Device token registration error:', error);
    return NextResponse.json({ error: 'Failed to register device token' }, { status: 500 });
  }
}

/**
 * DELETE /api/mobile/device-token — Deactivate a device token (on logout)
 */
export async function DELETE(req: Request) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const decoded = verifyJwt(authHeader.split(' ')[1]) as { id: string } | null;
  if (!decoded) {
    return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
  }

  const body = await req.json();
  const { token } = body;

  if (token) {
    await prisma.deviceToken.updateMany({
      where: { token, userId: decoded.id },
      data: { active: false },
    });
  }

  return NextResponse.json({ success: true });
}
