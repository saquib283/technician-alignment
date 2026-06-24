import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';
import { getOutlets } from '@/lib/db/outlets';

const ALLOWED_ADMIN_ROLES = ['admin', 'sub_admin', 'operations'];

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

    if (!ALLOWED_ADMIN_ROLES.includes(decoded.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Sub-admins only see their scoped outlets
    let scopedIds: string[] | undefined = undefined;
    if (decoded.role === 'sub_admin') {
      const scoped = await prisma.subAdminOutlet.findMany({
        where: { userId: decoded.id },
        select: { outletId: true }
      });
      scopedIds = scoped.map(s => s.outletId);
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;

    const { data } = await getOutlets({
      search,
      ids: scopedIds,
      active: true,
      take: 100
    });

    return NextResponse.json({ outlets: data });
  } catch (error) {
    console.error('Mobile GET outlets error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
