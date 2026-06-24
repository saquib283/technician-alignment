import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';

/**
 * GET /api/mobile/auth/me
 * Returns real user data for the authenticated mobile user.
 * Fixes the mocked checkAuth() in the Flutter app.
 */
export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing or invalid authorization header' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyJwt(token) as { id: string } | null;

    if (!decoded) {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        active: true,
        outletId: true,
        employeeId: true,
        profilePhotoUrl: true,
        ratingAvg: true,
        homeBaseLat: true,
        homeBaseLong: true,
        joiningDate: true,
        skills: {
          include: {
            jobType: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (!user.active) {
      return NextResponse.json({ error: 'Account is suspended' }, { status: 403 });
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error('Auth /me error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
