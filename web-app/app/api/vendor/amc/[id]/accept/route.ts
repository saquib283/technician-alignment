import { withApiHandler, apiResponse } from '@/lib/api-auth';
import { prisma } from '@/lib/prisma';

export const POST = withApiHandler(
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
    });

    if (!amc) {
      return apiResponse(null, 404, 'AMC Contract not found.');
    }

    if (amc.isAccepted) {
      return apiResponse(null, 400, 'AMC Contract is already accepted.');
    }

    const updatedAmc = await prisma.aMCContract.update({
      where: { id },
      data: {
        isAccepted: true,
        acceptedAt: new Date(),
        acceptedBy: session.user.id,
      }
    });

    return apiResponse(updatedAmc, 200, 'AMC Contract accepted successfully.');
  },
  {
    requireAuth: true,
    allowedRoles: ['vendor'],
  }
);
