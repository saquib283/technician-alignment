import { withApiHandler, apiResponse } from '@/lib/api-auth';
import { getJobs } from '@/lib/db/jobs';
import { z } from 'zod';
import { JobState, JobPriority } from '@prisma/client';

const querySchema = z.object({
  outletId: z.string().optional(),
  technicianId: z.string().optional(),
  vendorId: z.string().optional(),
  isExternal: z.enum(['true', 'false']).optional(),
  state: z.nativeEnum(JobState).optional(),
  priority: z.nativeEnum(JobPriority).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(500).default(50),
});

export const GET = withApiHandler(
  async ({ session, query }) => {
    let { outletId, technicianId } = query;
    const { isExternal, state, priority, page, limit } = query;
    const scopedIds = session.user.role === 'sub_admin' ? session.user.scopedOutletIds : undefined;

    // Security overrides
    if (session.user.role === 'outlet') {
      if (!session.user.outletId) throw new Error('No outlet assigned');
      outletId = session.user.outletId;
    }
    if (session.user.role === 'internal_technician') {
      technicianId = session.user.id;
    }
    
    let vendorId = query.vendorId;
    const user: any = session.user;
    if (user.role === 'vendor') {
      if (!user.vendorId) throw new Error('No vendor assigned');
      vendorId = user.vendorId;
    }

    const skip = (page - 1) * limit;

    const { data, total } = await getJobs({
      outletId,
      outletIds: scopedIds,
      technicianId,
      vendorId,
      isExternal: isExternal ? isExternal === 'true' : undefined,
      state,
      priority,
      skip,
      take: limit,
    });

    return apiResponse(data, 200, {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    });
  },
  {
    requireAuth: true,
    querySchema,
  }
);
