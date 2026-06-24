import { withApiHandler, apiResponse } from '@/lib/api-auth';
import { prisma } from '@/lib/prisma';
import crypto from 'crypto';

export const POST = withApiHandler(
  async ({ params }) => {
    const { id } = params;

    const vendor = await prisma.vendor.findUnique({
      where: { id },
    });

    if (!vendor) {
      return apiResponse(null, 404, 'Vendor not found.');
    }

    // Generate a secure random token
    const token = crypto.randomBytes(32).toString('hex');

    const updatedVendor = await prisma.vendor.update({
      where: { id },
      data: { portalToken: token },
    });

    return apiResponse({ token: updatedVendor.portalToken }, 200, 'Vendor token generated successfully.');
  },
  {
    requireAuth: true,
    allowedRoles: ['admin', 'operations', 'sub_admin'],
  }
);

export const DELETE = withApiHandler(
  async ({ params }) => {
    const { id } = params;

    const vendor = await prisma.vendor.findUnique({
      where: { id },
    });

    if (!vendor) {
      return apiResponse(null, 404, 'Vendor not found.');
    }

    await prisma.vendor.update({
      where: { id },
      data: { portalToken: null },
    });

    return apiResponse(null, 200, 'Vendor token revoked successfully.');
  },
  {
    requireAuth: true,
    allowedRoles: ['admin', 'operations', 'sub_admin'],
  }
);
