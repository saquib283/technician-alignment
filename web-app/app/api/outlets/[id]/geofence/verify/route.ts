import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { GeoFenceStatus } from '@prisma/client';

const ALLOWED_ADMIN_ROLES = ['admin', 'sub_admin', 'operations'];

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!ALLOWED_ADMIN_ROLES.includes(session.user.role as string)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const { status } = body;

    if (!['Verified', 'Rejected'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const updatedOutlet = await prisma.outlet.update({
      where: { id },
      data: {
        geoFenceStatus: status as GeoFenceStatus,
      },
    });

    return NextResponse.json({ success: true, outlet: updatedOutlet });
  } catch (error) {
    console.error('POST geofence verify error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
