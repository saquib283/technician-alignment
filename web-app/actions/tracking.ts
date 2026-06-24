'use server';

import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function getTechnicianLocations() {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'operations', 'outlet'].includes(session.user.role)) {
    return { error: 'Unauthorized' };
  }

  const isOutlet = session.user.role === 'outlet';
  const outletId = session.user.outletId;

  if (isOutlet && !outletId) {
    return { error: 'Unauthorized: No outlet assigned' };
  }

  try {
    const technicians = await prisma.user.findMany({
      where: {
        role: 'internal_technician',
        ...(isOutlet && outletId ? {
          assignedJobs: {
            some: {
              outletId: outletId,
              state: { in: ['Assigned', 'QRIssued', 'Onboarded', 'EnRoute', 'OnSite', 'InProgress'] }
            }
          }
        } : {})
      },
      select: {
        id: true,
        name: true,
        phone: true,
        homeBaseLat: true,
        homeBaseLong: true,
        lastLocationLat: true,
        lastLocationLng: true,
        updatedAt: true,
        profilePhotoUrl: true,
        assignedJobs: {
          where: {
            state: {
              in: ['Assigned', 'QRIssued', 'Onboarded', 'EnRoute', 'OnSite', 'InProgress'],
            },
            ...(isOutlet && outletId ? { outletId: outletId } : {})
          },
          include: {
            outlet: {
              select: { name: true, city: true, lat: true, long: true },
            },
            jobType: {
              select: { name: true },
            },
            tasks: {
              orderBy: { sortOrder: 'asc' },
              select: {
                id: true,
                title: true,
                isMandatory: true,
                status: true,
              },
            },
          },
          take: 1, // Get current active job
        },
        jobEvents: {
          where: {
            lat: { not: null },
            long: { not: null },
          },
          orderBy: {
            timestamp: 'desc',
          },
          take: 1, // Get last known location update
          select: {
            lat: true,
            long: true,
            timestamp: true,
          },
        },
      },
    });

    return { technicians, isOutlet };
  } catch (error: any) {
    console.error('Failed to fetch technician locations:', error);
    return { error: 'Failed to fetch tracking data' };
  }
}

export async function getTechnicianTimeline(techId: string, startDate: Date, endDate: Date) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'operations'].includes(session.user.role)) {
    return { error: 'Unauthorized' };
  }

  try {
    const pings = await prisma.locationPing.findMany({
      where: {
        userId: techId,
        recordedAt: {
          gte: startDate,
          lte: endDate,
        }
      },
      orderBy: { recordedAt: 'asc' }
    });

    const jobs = await prisma.job.findMany({
      where: {
        technicianId: techId,
        scheduledStart: {
           gte: startDate,
           lte: endDate,
        }
      },
      include: {
        outlet: true,
        jobType: true,
      }
    });

    let timeStoppedMins = 0;
    let totalDistanceKm = 0;

    function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
      const R = 6371; 
      const dLat = deg2rad(lat2-lat1);
      const dLon = deg2rad(lon2-lon1); 
      const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * 
        Math.sin(dLon/2) * Math.sin(dLon/2)
        ; 
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
      const d = R * c; 
      return d;
    }
    function deg2rad(deg: number) { return deg * (Math.PI/180) }

    for (let i = 1; i < pings.length; i++) {
        const prev = pings[i-1];
        const curr = pings[i];
        const dist = getDistanceFromLatLonInKm(prev.lat, prev.long, curr.lat, curr.long);
        totalDistanceKm += dist;

        const timeDiffMins = (curr.recordedAt.getTime() - prev.recordedAt.getTime()) / 60000;
        if (dist < 0.05 && timeDiffMins > 0) {
            timeStoppedMins += timeDiffMins;
        }
    }

    return {
       pings,
       jobs,
       analytics: {
          timeStoppedMins: Math.round(timeStoppedMins),
          totalDistanceKm: parseFloat(totalDistanceKm.toFixed(2))
       }
    };
  } catch (error: any) {
    console.error('Failed to fetch timeline:', error);
    return { error: 'Failed to fetch timeline data' };
  }
}

