import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

/**
 * GET /api/reports/export — Export reports data as CSV
 */
export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'operations'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');
  const outletId = searchParams.get('outletId');
  const technicianId = searchParams.get('technicianId');
  const state = searchParams.get('state');
  const jobTypeId = searchParams.get('jobTypeId');

  const where: any = {};
  if (startDate) where.createdAt = { ...(where.createdAt || {}), gte: new Date(startDate) };
  if (endDate) where.createdAt = { ...(where.createdAt || {}), lte: new Date(endDate) };
  if (outletId) where.outletId = outletId;
  if (technicianId) where.technicianId = technicianId;
  if (state) where.state = state;
  if (jobTypeId) where.jobTypeId = jobTypeId;

  // Sub-Admin scope enforcement
  if (session.user.role === 'sub_admin') {
    const scopedIds = session.user.scopedOutletIds || [];
    if (scopedIds.length > 0) {
      where.outletId = outletId
        ? (scopedIds.includes(outletId) ? outletId : 'none')
        : { in: scopedIds };
    }
  }

  const jobs = await prisma.job.findMany({
    where,
    include: {
      outlet: { select: { name: true, code: true, city: true } },
      jobType: { select: { name: true } },
      technician: { select: { name: true, employeeId: true } },
      externalTechnician: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 10000, // Cap at 10k rows
  });

  // Build CSV
  const headers = [
    'Job ID', 'Created At', 'Outlet', 'Outlet Code', 'City',
    'Job Type', 'Priority', 'State', 'Internal/External',
    'Technician', 'Employee ID', 'Scheduled Start', 'Scheduled End',
    'Rating', 'Completion Outcome', 'Completion Type', 'Description',
  ];

  const rows = jobs.map((job) => [
    job.id,
    job.createdAt.toISOString(),
    `"${job.outlet.name}"`,
    job.outlet.code,
    job.outlet.city,
    job.jobType.name,
    job.priority,
    job.state,
    job.isExternal ? 'External' : 'Internal',
    `"${job.isExternal ? (job.externalTechnician?.name || 'N/A') : (job.technician?.name || 'Unassigned')}"`,
    job.technician?.employeeId || 'N/A',
    job.scheduledStart?.toISOString() || '',
    job.scheduledEnd?.toISOString() || '',
    job.rating?.toString() || '',
    job.completionOutcome || '',
    job.completionType || '',
    `"${(job.description || '').replace(/"/g, '""')}"`,
  ].join(','));

  const csv = [headers.join(','), ...rows].join('\n');

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="jobs_report_${new Date().toISOString().split('T')[0]}.csv"`,
    },
  });
}
