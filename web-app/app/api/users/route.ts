import { withApiHandler, apiResponse } from '@/lib/api-auth';
import { getUsers, getTechnicians } from '@/lib/db/users';
import { Role } from '@prisma/client';
import { z } from 'zod';

const querySchema = z.object({
  role: z.nativeEnum(Role).nullable().optional(),
  search: z.string().optional(),
  technicians: z.enum(['true', 'false']).optional(),
  skillJobTypeId: z.string().optional(),
  outletId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(500).default(50),
  scheduledStart: z.string().optional(),
  scheduledEnd: z.string().optional(),
});

export const GET = withApiHandler(
  async ({ session, query }) => {
    let { outletId } = query;
    const { role, search, technicians, skillJobTypeId, page, limit, scheduledStart, scheduledEnd } = query;

    // Security override for outlet users
    if (session.user.role === 'outlet') {
      if (!session.user.outletId) throw new Error('No outlet assigned');
      outletId = session.user.outletId;
    }

    const isTechnicians = technicians === 'true';
    const skip = (page - 1) * limit;

    if (isTechnicians) {
      // NOTE: getTechnicians does not have pagination implemented yet, but keeping structure for future
      const techs = await getTechnicians({ skillJobTypeId, outletId });
      
      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      startOfWeek.setHours(0, 0, 0, 0);

      const reqStart = scheduledStart ? new Date(scheduledStart) : null;
      const reqEnd = scheduledEnd ? new Date(scheduledEnd) : null;

      const enrichedTechnicians = techs.map(tech => {
        const allJobs = tech.assignedJobs || [];
        const ratedJobs = allJobs.filter(j => j.rating !== null);
        const avgRating = ratedJobs.length > 0 
          ? ratedJobs.reduce((acc, j) => acc + (j.rating || 0), 0) / ratedJobs.length 
          : 0;

        const jobsInProgressToday = allJobs.filter(j => 
          j.state !== 'Completed' && j.state !== 'Created' && new Date(j.updatedAt) >= startOfDay
        ).length;

        const completedThisWeek = allJobs.filter(j => 
          j.state === 'Completed' && new Date(j.updatedAt) >= startOfWeek
        ).length;

        const schedule = allJobs
          .filter(j => j.state !== 'Completed' && j.state !== 'Cancelled')
          .map(j => ({
            id: j.id,
            state: j.state,
            scheduledStart: j.scheduledStart,
            scheduledEnd: j.scheduledEnd,
            outletName: j.outlet?.name,
            jobTypeName: j.jobType?.name,
            description: j.description
          }));

        let hasConflict = false;
        let conflictDetails: any[] = [];

        if (reqStart && reqEnd) {
          const conflictingJobs = allJobs.filter(j => 
            j.state !== 'Completed' && 
            j.state !== 'Cancelled' && 
            j.scheduledStart && 
            j.scheduledEnd && 
            new Date(j.scheduledStart) < reqEnd && 
            new Date(j.scheduledEnd) > reqStart
          );

          if (conflictingJobs.length > 0) {
            hasConflict = true;
            conflictDetails = conflictingJobs.map(j => ({
              id: j.id,
              state: j.state,
              scheduledStart: j.scheduledStart,
              scheduledEnd: j.scheduledEnd,
              outletName: j.outlet?.name,
              jobTypeName: j.jobType?.name,
              description: j.description
            }));
          }
        }

        const { assignedJobs, ...techWithoutJobs } = tech;

        return {
          ...techWithoutJobs,
          avgRating: Number(avgRating.toFixed(1)),
          jobsInProgressToday,
          completedThisWeek,
          ratingCount: ratedJobs.length,
          schedule,
          hasConflict,
          conflictDetails
        };
      });

      return apiResponse(enrichedTechnicians, 200, { total: enrichedTechnicians.length, page: 1, limit: enrichedTechnicians.length, totalPages: 1 });
    }

    const { data, total } = await getUsers({
      role: role || undefined,
      search: search || undefined,
      outletId,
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
    allowedRoles: ['admin', 'sub_admin', 'operations', 'outlet'],
    querySchema,
  }
);
