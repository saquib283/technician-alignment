import { withApiHandler, apiResponse, apiError } from '@/lib/api-auth';
import { prisma } from '@/lib/prisma';

function extractId(request: Request): string {
  const url = new URL(request.url);
  const segments = url.pathname.split('/');
  return segments[segments.length - 1];
}

export const GET = withApiHandler(
  async ({ request }) => {
    const id = extractId(request);
    const vendor = await prisma.vendor.findUnique({
      where: { id },
      include: {
        documents: { orderBy: { uploadedAt: 'desc' } },
        users: {
          where: { role: 'external_technician' },
          select: { id: true, name: true, phone: true, email: true, active: true, profilePhotoUrl: true },
        },
        amcContracts: {
          orderBy: { createdAt: 'desc' },
          include: {
            outlets: { select: { name: true } },
          },
        },
        _count: {
          select: { users: true, amcContracts: true, jobs: true, documents: true, invoices: true },
        },
      },
    });

    if (!vendor) {
      return apiError('Vendor not found', 'NOT_FOUND', 404);
    }

    return apiResponse(vendor, 200);
  },
  {
    requireAuth: true,
  }
);
