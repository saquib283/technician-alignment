import { withApiHandler, apiResponse, apiError } from '@/lib/api-auth';
import { getAdminStats, getOpsStats, getOutletStats, getTechnicianStats } from '@/lib/db/dashboard';

export const GET = withApiHandler(
  async ({ session, request }) => {
    const role = session.user.role;
    const scopedIds = role === 'sub_admin' ? session.user.scopedOutletIds : undefined;

    if (role === 'admin' || role === 'sub_admin') {
      const stats = await getAdminStats(scopedIds);
      return apiResponse({ role, stats });
    }

    if (role === 'operations') {
      const stats = await getOpsStats();
      return apiResponse({ role, stats });
    }

    if (role === 'outlet') {
      if (!session.user.outletId) {
        return apiError('Outlet user must have an assigned outlet', 'BAD_REQUEST', 400);
      }
      const stats = await getOutletStats(session.user.outletId);
      return apiResponse({ role, stats });
    }

    if (role === 'internal_technician') {
      if (!session.user.id) {
        return apiError('User ID is missing', 'BAD_REQUEST', 400);
      }
      const stats = await getTechnicianStats(session.user.id);
      return apiResponse({ role, stats });
    }

    if (role === 'vendor') {
      const user: any = session.user;
      if (!user.vendorId) {
        return apiError('User is not associated with a vendor', 'BAD_REQUEST', 400);
      }
      const { getVendorStats } = await import('@/lib/db/dashboard');
      let stats = await getVendorStats(user.vendorId);
      
      const cookies = request.headers.get('cookie') || '';
      const localeMatch = cookies.match(/NEXT_LOCALE=([^;]+)/);
      const targetLanguage = localeMatch ? localeMatch[1] : 'en';

      if (targetLanguage !== 'en') {
        const { translateData } = await import('@/lib/ai/translate-data');
        stats = await translateData(stats, targetLanguage, ['name', 'description']);
      }

      return apiResponse({ role, stats });
    }

    if (role === 'external_technician') {
      const { getExternalTechnicianStats } = await import('@/lib/db/dashboard');
      const stats = await getExternalTechnicianStats(session.user.id!);
      return apiResponse({ role, stats });
    }

    return apiError('Role not supported for dashboard stats', 'BAD_REQUEST', 400);
  },
  {
    requireAuth: true,
  }
);
