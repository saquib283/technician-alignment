import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';

/**
 * POST /api/mobile/punch — Punch In
 * PATCH /api/mobile/punch — Punch Out
 * GET /api/mobile/punch — Get current punch status
 */
export async function POST(req: Request) {
  const decoded = await authenticateMobile(req);
  if (!decoded) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const { lat, lng, faceVerified, faceConfidence, facePhotoUrl } = body;

  if (!lat || !lng) {
    return NextResponse.json({ error: 'Location is required for punch-in' }, { status: 400 });
  }

  // Check if already punched in today
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const existing = await prisma.punch.findFirst({
    where: { userId: decoded.id, punchInAt: { gte: today }, punchOutAt: null },
  });

  if (existing) {
    return NextResponse.json({ error: 'Already punched in today. Punch out first.' }, { status: 400 });
  }

  const punch = await prisma.punch.create({
    data: {
      userId: decoded.id,
      punchInLat: parseFloat(lat),
      punchInLong: parseFloat(lng),
      faceVerified: faceVerified === true,
      faceConfidence: faceConfidence ? parseFloat(faceConfidence) : null,
      facePhotoUrl: facePhotoUrl || null,
    },
  });

  return NextResponse.json({ success: true, punch });
}

export async function PATCH(req: Request) {
  const decoded = await authenticateMobile(req);
  if (!decoded) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const { lat, lng, faceVerified, faceConfidence, facePhotoUrl } = body;

  // Find today's active punch
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const activePunch = await prisma.punch.findFirst({
    where: { userId: decoded.id, punchInAt: { gte: today }, punchOutAt: null },
    orderBy: { punchInAt: 'desc' },
  });

  if (!activePunch) {
    return NextResponse.json({ error: 'No active punch-in found' }, { status: 400 });
  }

  const updated = await prisma.punch.update({
    where: { id: activePunch.id },
    data: {
      punchOutAt: new Date(),
      punchOutLat: lat ? parseFloat(lat) : null,
      punchOutLong: lng ? parseFloat(lng) : null,
      faceVerified: faceVerified === true || activePunch.faceVerified,
      faceConfidence: faceConfidence ? parseFloat(faceConfidence) : activePunch.faceConfidence,
      facePhotoUrl: facePhotoUrl || activePunch.facePhotoUrl,
    },
  });

  return NextResponse.json({ success: true, punch: updated });
}

export async function GET(req: Request) {
  const decoded = await authenticateMobile(req);
  if (!decoded) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayPunches = await prisma.punch.findMany({
    where: { userId: decoded.id, punchInAt: { gte: today } },
    orderBy: { punchInAt: 'desc' },
  });

  const activePunch = todayPunches.find((p) => !p.punchOutAt);

  return NextResponse.json({
    punchedIn: !!activePunch,
    activePunch,
    todayPunches,
  });
}

// Helper: JWT auth for mobile
async function authenticateMobile(req: Request): Promise<{ id: string; role: string } | null> {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  const decoded = verifyJwt(authHeader.split(' ')[1]) as { id: string; role: string } | null;
  return decoded;
}
