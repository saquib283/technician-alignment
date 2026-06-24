import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';

export async function POST(req: Request) {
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

    const body = await req.json();
    const { lat, lng } = body;

    if (lat === undefined || lng === undefined) {
      return NextResponse.json({ error: 'Missing coordinates' }, { status: 400 });
    }

    // Update technician's last location
    await prisma.user.update({
      where: { id: decoded.id },
      data: {
        lastLocationLat: parseFloat(lat),
        lastLocationLng: parseFloat(lng),
      },
    });

    // Record the location ping
    await prisma.locationPing.create({
      data: {
        userId: decoded.id,
        lat: parseFloat(lat),
        long: parseFloat(lng),
      },
    });

    return NextResponse.json({ success: true, message: 'Location updated' });
  } catch (error) {
    console.error('Mobile location update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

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

    const isOutlet = decoded.role === 'outlet';
    const outletId = decoded.outletId;

    if (isOutlet && !outletId) {
      return NextResponse.json({ error: 'Unauthorized: No outlet assigned' }, { status: 400 });
    }

    const ALLOWED_ADMIN_ROLES = ['admin', 'sub_admin', 'operations', 'outlet'];
    if (!ALLOWED_ADMIN_ROLES.includes(decoded.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const technicians = await prisma.user.findMany({
      where: {
        role: { in: ['internal_technician', 'external_technician'] },
        ...(isOutlet && outletId ? {
          assignedJobs: {
            some: {
              outletId: outletId,
              state: { in: ['Assigned', 'QRIssued', 'Onboarded', 'EnRoute', 'OnSite', 'InProgress'] }
            }
          }
        } : {})
      },
      select: {
        id: true,
        name: true,
        phone: true,
        homeBaseLat: true,
        homeBaseLong: true,
        lastLocationLat: true,
        lastLocationLng: true,
        updatedAt: true,
        profilePhotoUrl: true,
        assignedJobs: {
          where: {
            state: {
              in: ['Assigned', 'QRIssued', 'Onboarded', 'EnRoute', 'OnSite', 'InProgress'],
            },
            ...(isOutlet && outletId ? { outletId: outletId } : {})
          },
          include: {
            outlet: {
              select: { name: true, city: true, lat: true, long: true },
            },
            jobType: {
              select: { name: true },
            },
          },
          take: 1, // Get current active job
        },
        jobEvents: {
          where: {
            lat: { not: null },
            long: { not: null },
          },
          orderBy: {
            timestamp: 'desc',
          },
          take: 1,
          select: {
            lat: true,
            long: true,
            timestamp: true,
          },
        },
      },
    });

    return NextResponse.json({ technicians });
  } catch (error) {
    console.error('Mobile GET location error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
