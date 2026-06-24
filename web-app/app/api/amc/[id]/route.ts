import { withApiHandler, apiResponse, apiError } from '@/lib/api-auth';
import { getAMCById } from '@/lib/db/amc';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

function extractId(request: Request): string {
  const url = new URL(request.url);
  const segments = url.pathname.split('/');
  return segments[segments.length - 1];
}

export const GET = withApiHandler(
  async ({ request }) => {
    const id = extractId(request);
    const amc = await getAMCById(id);
    if (!amc) {
      return apiError('AMC contract not found', 'NOT_FOUND', 404);
    }
    let finalAmc = amc;
    const cookies = request.headers.get('cookie') || '';
    const localeMatch = cookies.match(/NEXT_LOCALE=([^;]+)/);
    const targetLanguage = localeMatch ? localeMatch[1] : 'en';

    if (targetLanguage !== 'en') {
      const { translateData } = await import('@/lib/ai/translate-data');
      finalAmc = await translateData(amc, targetLanguage, ['contractName', 'description', 'termsAndConditions', 'name', 'city']);
    }

    return apiResponse(finalAmc, 200);
  },
  {
    requireAuth: true,
  }
);

const updateSchema = z.object({
  contractName: z.string().optional(),
  vendorId: z.string().optional().nullable(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  contractValue: z.number().optional().nullable(),
  totalServices: z.number().int().min(1).optional(),
  terms: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(['Active', 'Expired', 'Suspended', 'Cancelled']).optional(),
});

export const PATCH = withApiHandler(
  async ({ request, body }) => {
    const id = extractId(request);
    const updateData: any = { ...body };
    if (body.startDate) updateData.startDate = new Date(body.startDate);
    if (body.endDate) updateData.endDate = new Date(body.endDate);

    const amc = await prisma.aMCContract.update({
      where: { id },
      data: updateData,
    });
    return apiResponse(amc, 200);
  },
  {
    requireAuth: true,
    bodySchema: updateSchema,
    allowedRoles: ['admin', 'sub_admin'],
  }
);
