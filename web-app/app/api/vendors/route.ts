import { withApiHandler, apiResponse } from '@/lib/api-auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const querySchema = z.object({
  search: z.string().optional(),
  active: z.string().optional(),
  outletId: z.string().optional(),
  ownOnly: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(500).default(50),
});

export const GET = withApiHandler(
  async ({ query, session }) => {
    const { search, active, page, limit, outletId, ownOnly } = query;
    const skip = (page - 1) * limit;

    const outletIdFilter = outletId || (session.user.role === 'outlet' ? session.user.outletId : undefined);
    
    const where: any = {};
    
    if (active !== undefined) {
      where.active = active === 'true';
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' as const } },
        { contactPerson: { contains: search, mode: 'insensitive' as const } },
        { email: { contains: search, mode: 'insensitive' as const } },
      ];
    }

    if (outletIdFilter) {
      const vendorOr = ownOnly === 'true' 
        ? [{ outletId: outletIdFilter }] 
        : [{ isGlobal: true }, { outletId: outletIdFilter }];
        
      if (where.OR) {
        where.AND = [
          { OR: where.OR },
          { OR: vendorOr }
        ];
        delete where.OR;
      } else {
        where.OR = vendorOr;
      }
    }

    const [vendors, total] = await Promise.all([
      prisma.vendor.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          contactPerson: true,
          phone: true,
          email: true,
          address: true,
          gstNumber: true,
          active: true,
          createdAt: true,
          _count: {
            select: { users: true, amcContracts: true, jobs: true, documents: true },
          },
        },
      }),
      prisma.vendor.count({ where }),
    ]);

    return apiResponse(vendors, 200, {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  },
  {
    requireAuth: true,
    querySchema,
  }
);
