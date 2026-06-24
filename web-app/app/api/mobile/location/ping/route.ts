import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';

/**
 * POST /api/mobile/location/ping — Record a location ping (only if punched in)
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
  const { lat, lng, accuracy } = body;

  if (!lat || !lng) {
    return NextResponse.json({ error: 'Location coordinates are required' }, { status: 400 });
  }

  // Verify user is punched in
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const activePunch = await prisma.punch.findFirst({
    where: { userId: decoded.id, punchInAt: { gte: today }, punchOutAt: null },
  });

  if (!activePunch) {
    return NextResponse.json({ error: 'Must be punched in to record location' }, { status: 400 });
  }

  // Record the ping
  await prisma.locationPing.create({
    data: {
      userId: decoded.id,
      lat: parseFloat(lat),
      long: parseFloat(lng),
      accuracy: accuracy ? parseFloat(accuracy) : null,
    },
  });

  // Also update last known location on user
  await prisma.user.update({
    where: { id: decoded.id },
    data: {
      lastLocationLat: parseFloat(lat),
      lastLocationLng: parseFloat(lng),
    },
  });

  return NextResponse.json({ success: true });
}
