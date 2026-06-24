import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';

export async function GET(req: Request) {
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

    const ALLOWED_ADMIN_ROLES = ['admin', 'sub_admin', 'operations'];
    if (!ALLOWED_ADMIN_ROLES.includes(decoded.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const techId = searchParams.get('techId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    if (!techId || !startDate || !endDate) {
      return NextResponse.json({ error: 'Missing techId, startDate, or endDate' }, { status: 400 });
    }

    // fetch pings
    const pings = await prisma.locationPing.findMany({
      where: {
        userId: techId,
        recordedAt: {
          gte: new Date(startDate),
          lte: new Date(endDate),
        }
      },
      orderBy: { recordedAt: 'asc' }
    });

    // fetch jobs for the day
    const jobs = await prisma.job.findMany({
      where: {
        technicianId: techId,
        scheduledStart: {
           gte: new Date(startDate),
           lte: new Date(endDate),
        }
      },
      include: {
        outlet: true
      }
    });

    let timeStoppedMins = 0;
    let totalDistanceKm = 0;

    function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
      const R = 6371; // Radius of the earth in km
      const dLat = deg2rad(lat2-lat1);
      const dLon = deg2rad(lon2-lon1); 
      const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * 
        Math.sin(dLon/2) * Math.sin(dLon/2)
        ; 
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
      const d = R * c; 
      return d;
    }
    function deg2rad(deg: number) { return deg * (Math.PI/180) }

    for (let i = 1; i < pings.length; i++) {
        const prev = pings[i-1];
        const curr = pings[i];
        const dist = getDistanceFromLatLonInKm(prev.lat, prev.long, curr.lat, curr.long);
        totalDistanceKm += dist;

        const timeDiffMins = (curr.recordedAt.getTime() - prev.recordedAt.getTime()) / 60000;
        if (dist < 0.05 && timeDiffMins > 0) {
            timeStoppedMins += timeDiffMins;
        }
    }

    return NextResponse.json({
       pings,
       jobs,
       analytics: {
          timeStoppedMins: Math.round(timeStoppedMins),
          totalDistanceKm: parseFloat(totalDistanceKm.toFixed(2))
       }
    });
  } catch (error: any) {
    console.error('Mobile timeline fetch error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
