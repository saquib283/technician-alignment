import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

function toRad(degrees: number) { return degrees * Math.PI / 180; }

function bearing(lat1: number, lon1: number, lat2: number, lon2: number) {
  const y = Math.sin(toRad(lon2 - lon1)) * Math.cos(toRad(lat2));
  const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
            Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lon2 - lon1));
  return Math.atan2(y, x);
}

function distance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371e3;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

function crossTrackDistance(lat1: number, lon1: number, lat2: number, lon2: number, lat3: number, lon3: number) {
  const d13 = distance(lat1, lon1, lat3, lon3);
  const theta13 = bearing(lat1, lon1, lat3, lon3);
  const theta12 = bearing(lat1, lon1, lat2, lon2);
  const R = 6371e3;
  return Math.asin(Math.sin(d13/R) * Math.sin(theta13 - theta12)) * R;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { technicianId, pings } = body;

    if (!technicianId || !Array.isArray(pings) || pings.length === 0) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    // Prepare data for batch insert
    const now = Date.now();
    const dataToInsert = pings.map((ping: any) => {
      const recordedAt = ping.timestamp ? new Date(ping.timestamp) : new Date();
      // If ping is older than 5 minutes, it was cached offline
      const isCached = (now - recordedAt.getTime()) > 5 * 60000;
      
      return {
        userId: technicianId,
        jobId: ping.jobId || null,
        lat: ping.lat,
        long: ping.long,
        speed: ping.speed || null,
        accuracy: ping.accuracy || null,
        batteryLevel: ping.batteryLevel || null,
        activityType: ping.activityType || null,
        isTampered: ping.isTampered || false,
        isJailbroken: ping.isJailbroken || false,
        isVpnActive: ping.isVpnActive || false,
        isCached,
        recordedAt,
      };
    });

    // Batch insert
    await prisma.locationPing.createMany({
      data: dataToInsert,
      skipDuplicates: true, // Prevents errors if exact same id/unique fields
    });

    // Update the technician's last known location for quick access
    const latestPing = dataToInsert.reduce((latest, current) => {
      return current.recordedAt > latest.recordedAt ? current : latest;
    }, dataToInsert[0]);

    if (latestPing) {
      await prisma.user.update({
        where: { id: technicianId },
        data: {
          lastLocationLat: latestPing.lat,
          lastLocationLng: latestPing.long,
        }
      });
      
      // Fire Tamper Alert for Low Battery
      if (latestPing.batteryLevel !== null && latestPing.batteryLevel < 0.15 && latestPing.jobId) {
        // Find if we already alerted them recently
        const recentAlert = await prisma.notification.findFirst({
          where: {
            userId: technicianId,
            type: 'General',
            title: 'Critical Battery Level',
            createdAt: {
              gte: new Date(Date.now() - 30 * 60000) // within last 30 minutes
            }
          }
        });
        
        if (!recentAlert) {
          await prisma.notification.create({
            data: {
              userId: technicianId,
              type: 'General',
              title: 'Critical Battery Level',
              body: `Your battery is at ${Math.round(latestPing.batteryLevel * 100)}%. Please charge your device to ensure location tracking isn't interrupted.`,
              channel: 'in_app'
            }
          });
        }
      }

      // Feature 5: Battery Drain Velocity Analytics
      if (latestPing.batteryLevel !== null && latestPing.jobId) {
        const activeJob = await prisma.job.findUnique({ where: { id: latestPing.jobId }, include: { technician: true } });
        if (activeJob) {
          const oneHourAgo = new Date(Date.now() - 60 * 60000);
          const oldPing = await prisma.locationPing.findFirst({
            where: {
              userId: technicianId,
              batteryLevel: { not: null },
              recordedAt: {
                lte: new Date(oneHourAgo.getTime() + 15 * 60000), // up to 45 mins ago
                gte: new Date(oneHourAgo.getTime() - 15 * 60000), // down to 75 mins ago
              }
            },
            orderBy: { recordedAt: 'desc' }
          });

          if (oldPing && oldPing.batteryLevel !== null) {
            const drain = oldPing.batteryLevel - latestPing.batteryLevel;
            const timeDiffHours = (latestPing.recordedAt.getTime() - oldPing.recordedAt.getTime()) / 3600000;
            
            if (timeDiffHours > 0) {
              const drainVelocity = drain / timeDiffHours;
              
              if (drainVelocity > 0.30) {
                // > 30% per hour drain
                const recentDrainAlert = await prisma.notification.findFirst({
                  where: {
                    userId: activeJob.createdBy,
                    title: 'High Battery Drain Warning',
                    createdAt: { gte: new Date(Date.now() - 2 * 3600000) } // max once per 2 hrs
                  }
                });

                if (!recentDrainAlert) {
                  await prisma.notification.create({
                    data: {
                      userId: activeJob.createdBy,
                      type: 'General',
                      title: 'High Battery Drain Warning',
                      body: `Technician ${activeJob.technician?.name || technicianId} is experiencing high battery drain (${Math.round(drainVelocity * 100)}%/hr). Device may die before completing Job ${activeJob.id}.`,
                      channel: 'in_app'
                    }
                  });
                }
              }
            }
          }
        }
      }

      // Fire Tamper Alerts for VPN or Jailbreak
      if ((latestPing.isJailbroken || latestPing.isVpnActive || latestPing.isTampered) && latestPing.jobId) {
        const activeJob = await prisma.job.findUnique({ where: { id: latestPing.jobId } });
        if (activeJob) {
          const recentTamperAlert = await prisma.notification.findFirst({
            where: {
              userId: activeJob.createdBy,
              title: 'Spoofing/Tampering Detected',
              createdAt: { gte: new Date(Date.now() - 60 * 60000) } // once per hour
            }
          });

          if (!recentTamperAlert) {
            const reasons: string[] = [];
            if (latestPing.isJailbroken) reasons.push('Jailbroken/Rooted Device');
            if (latestPing.isVpnActive) reasons.push('Active VPN');
            if (latestPing.isTampered) reasons.push('Mocked Location');

            await prisma.notification.create({
              data: {
                userId: activeJob.createdBy,
                type: 'General',
                title: 'Spoofing/Tampering Detected',
                body: `Technician ${technicianId} triggered security flags: ${reasons.join(', ')}. Job ID: ${activeJob.id}.`,
                channel: 'in_app'
              }
            });
          }
        }
      }

      // Check for Geofence Auto Check-In and Abandonment
      if (latestPing.jobId) {
        const activeJob = await prisma.job.findUnique({
          where: { id: latestPing.jobId },
          include: { outlet: true }
        });

        if (activeJob && activeJob.outlet) {
          const R = 6371e3; // metres
          const p1 = latestPing.lat * Math.PI / 180;
          const p2 = activeJob.outlet.lat * Math.PI / 180;
          const dp = (activeJob.outlet.lat - latestPing.lat) * Math.PI / 180;
          const dl = (activeJob.outlet.long - latestPing.long) * Math.PI / 180;

          const a = Math.sin(dp / 2) * Math.sin(dp / 2) +
                    Math.cos(p1) * Math.cos(p2) *
                    Math.sin(dl / 2) * Math.sin(dl / 2);
          const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
          const distToOutlet = R * c;

          if (activeJob.state === 'InProgress' && distToOutlet > activeJob.outlet.geoFenceRadius + 50) {
            // Geofence Abandonment Alert (added 50m buffer to prevent GPS jitter alerts)
            await prisma.notification.create({
              data: {
                userId: activeJob.createdBy, // notify the dispatcher/creator
                type: 'General',
                title: 'Technician Left Site',
                body: `Technician has left the geofence for Job ${activeJob.id} while it is still In Progress.`,
                channel: 'in_app'
              }
            });
          } else if (activeJob.state === 'EnRoute') {
            // Feature 2: Deviated Route Analytics
            // Get the location where they started EnRoute
            const enRouteEvents = await prisma.jobEvent.findMany({
              where: { jobId: activeJob.id, eventType: 'StateChanged' },
              orderBy: { timestamp: 'desc' },
              take: 5
            });
            
            const enRouteEvent = enRouteEvents.find((e: any) => e.details?.to === 'EnRoute');
            if (enRouteEvent && enRouteEvent.lat && enRouteEvent.long) {
              const startLat = enRouteEvent.lat;
              const startLng = enRouteEvent.long;
              const destLat = activeJob.outlet.lat;
              const destLng = activeJob.outlet.long;
              
              const dXt = crossTrackDistance(startLat, startLng, destLat, destLng, latestPing.lat, latestPing.long);
              
              if (Math.abs(dXt) > 2000) {
                // Off Route by 2km
                const recentOffRouteAlert = await prisma.notification.findFirst({
                  where: {
                    userId: activeJob.createdBy,
                    title: 'Technician Off Route',
                    createdAt: { gte: new Date(Date.now() - 60 * 60000) } // max once per hr per job
                  }
                });

                if (!recentOffRouteAlert) {
                  await prisma.notification.create({
                    data: {
                      userId: activeJob.createdBy,
                      type: 'General',
                      title: 'Technician Off Route',
                      body: `Technician ${technicianId} has deviated by over 2km from the expected route for Job ${activeJob.id}.`,
                      channel: 'in_app'
                    }
                  });
                }
              }
            }
          }
        }
      }
    }

    return NextResponse.json({ success: true, count: dataToInsert.length });
  } catch (error: any) {
    console.error('Location sync error:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
