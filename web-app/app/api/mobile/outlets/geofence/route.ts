import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';

export async function PUT(req: Request) {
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

    if (decoded.role !== 'outlet' || !decoded.outletId) {
      return NextResponse.json({ error: 'Only outlet users can update their geofence' }, { status: 403 });
    }

    const body = await req.json();
    const { lat, lng, radius, polygon } = body;

    const updateData: any = {
      geoFenceStatus: 'Pending',
    };

    if (lat !== undefined) updateData.lat = lat;
    if (lng !== undefined) updateData.long = lng;
    if (radius !== undefined) updateData.geoFenceRadius = radius;
    if (polygon !== undefined) updateData.geoFencePolygon = polygon;

    const updatedOutlet = await prisma.outlet.update({
      where: { id: decoded.outletId },
      data: updateData,
    });

    return NextResponse.json({ success: true, outlet: updatedOutlet });
  } catch (error) {
    console.error('Mobile PUT outlet geofence error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
