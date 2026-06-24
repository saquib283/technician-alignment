import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

/**
 * GET /api/audit-logs — Fetch audit logs with filtering and pagination (Admin only)
 */
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const entity = searchParams.get('entity');
  const action = searchParams.get('action');
  const userId = searchParams.get('userId');
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');
  const skip = parseInt(searchParams.get('skip') || '0');
  const take = parseInt(searchParams.get('take') || '50');

  const where: any = {};
  if (entity) where.targetType = entity;
  if (action) where.action = action;
  if (userId) where.actorId = userId;
  if (startDate) where.createdAt = { ...(where.createdAt || {}), gte: new Date(startDate) };
  if (endDate) where.createdAt = { ...(where.createdAt || {}), lte: new Date(endDate) };

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: {
        actor: { select: { name: true, email: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
    prisma.auditLog.count({ where }),
  ]);

  return NextResponse.json({
    logs,
    total,
    page: Math.floor(skip / take) + 1,
    totalPages: Math.ceil(total / take),
  });
}
