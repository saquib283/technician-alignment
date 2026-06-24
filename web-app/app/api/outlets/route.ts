import { withApiHandler, apiResponse } from '@/lib/api-auth';
import { getOutlets } from '@/lib/db/outlets';
import { z } from 'zod';

const querySchema = z.object({
  search: z.string().optional(),
  city: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(500).default(50),
});

export const GET = withApiHandler(
  async ({ session, query }) => {
    const { search, city, page, limit } = query;
    const skip = (page - 1) * limit;

    // Sub-admins only see their scoped outlets
    const scopedIds = session.user.role === 'sub_admin' ? session.user.scopedOutletIds : undefined;

    // Outlet users only see their own outlet
    if (session.user.role === 'outlet' && session.user.outletId) {
      const { data, total } = await getOutlets({ 
        ids: [session.user.outletId],
        skip,
        take: limit
      });
      return apiResponse(data, 200, { total, page, limit, totalPages: Math.ceil(total / limit) });
    }

    const { data, total } = await getOutlets({ 
      search, 
      city, 
      ids: scopedIds,
      skip,
      take: limit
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
