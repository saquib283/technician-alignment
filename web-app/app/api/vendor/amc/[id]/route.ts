import { withApiHandler, apiResponse } from '@/lib/api-auth';
import { prisma } from '@/lib/prisma';

export const GET = withApiHandler(
  async ({ params, session }) => {
    const { id } = params;

    if (!session.user?.vendorId) {
      return apiResponse(null, 403, 'User is not associated with a vendor.');
    }

    const amc = await prisma.aMCContract.findFirst({
      where: {
        id,
        vendorId: session.user.vendorId,
      },
      include: {
        outlets: true,
        consumptions: {
          include: {
            job: {
              select: {
                id: true,
                outlet: { select: { name: true } },
                jobType: { select: { name: true } },
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        },
        jobs: {
          take: 5,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            jobType: { select: { name: true } },
            state: true,
            createdAt: true,
          }
        }
      }
    });

    if (!amc) {
      return apiResponse(null, 404, 'AMC Contract not found.');
    }

    return apiResponse(amc);
  },
  {
    requireAuth: true,
    allowedRoles: ['vendor'],
  }
);
