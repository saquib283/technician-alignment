import { withApiHandler, apiResponse } from '@/lib/api-auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const querySchema = z.object({
  status: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const GET = withApiHandler(
  async ({ query, session, request }) => {
    const { status, page, limit } = query;
    const skip = (page - 1) * limit;

    if (!session.user?.vendorId) {
      return apiResponse(null, 403, 'User is not associated with a vendor.');
    }

    const where = {
      vendorId: session.user.vendorId,
      ...(status ? { status: status as any } : {}),
    };

    const [amcs, total] = await Promise.all([
      prisma.aMCContract.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          outlets: { select: { id: true, name: true, city: true } },
          _count: { select: { jobs: true } }
        }
      }),
      prisma.aMCContract.count({ where }),
    ]);

    let finalAmcs = amcs;
    const cookies = request.headers.get('cookie') || '';
    const localeMatch = cookies.match(/NEXT_LOCALE=([^;]+)/);
    const targetLanguage = localeMatch ? localeMatch[1] : 'en';

    if (targetLanguage !== 'en') {
      const { translateData } = await import('@/lib/ai/translate-data');
      finalAmcs = await translateData(amcs, targetLanguage, ['contractName', 'description', 'termsAndConditions', 'name', 'city']);
    }

    console.log('Vendor AMC Route', { vendorId: session.user.vendorId, amcsCount: amcs.length, total });

    return apiResponse(finalAmcs, 200, {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  },
  {
    requireAuth: true,
    allowedRoles: ['vendor'],
    querySchema,
  }
);
