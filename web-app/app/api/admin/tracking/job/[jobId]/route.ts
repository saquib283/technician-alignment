import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { calculateDistance, Coordinate } from '@/lib/route-comparator';

export async function GET(req: Request, { params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'operations', 'outlet'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      include: {
        outlet: { select: { lat: true, long: true, geoFenceRadius: true, name: true } },
        technician: { select: { id: true, name: true } },
        events: {
          orderBy: { timestamp: 'asc' },
          select: { id: true, eventType: true, timestamp: true, details: true, lat: true, long: true },
        },
        timeEntries: {
          orderBy: { startTime: 'asc' },
          select: { id: true, startTime: true, endTime: true, durationMins: true, remarks: true },
        },
      },
    });

    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    // Find the time window for this job (from first event to last event or now)
    const firstEvent = job.events[0];
    const lastEvent = job.events[job.events.length - 1];
    const windowStart = firstEvent ? new Date(firstEvent.timestamp) : new Date(job.createdAt);
    const windowEnd = ['Completed', 'AwaitingRating', 'Cancelled'].includes(job.state)
      ? (lastEvent ? new Date(lastEvent.timestamp) : new Date())
      : new Date();

    // Fetch location pings for this job (by jobId or by technician during the window)
    const whereClause: any = {
      OR: [
        { jobId: jobId },
        ...(job.technicianId ? [{
          userId: job.technicianId,
          recordedAt: { gte: windowStart, lte: windowEnd },
        }] : []),
      ],
    };

    const pings = await prisma.locationPing.findMany({
      where: whereClause,
      orderBy: { recordedAt: 'asc' },
      select: {
        id: true,
        lat: true,
        long: true,
        speed: true,
        accuracy: true,
        batteryLevel: true,
        activityType: true,
        isTampered: true,
        isVpnActive: true,
        isJailbroken: true,
        isCached: true,
        recordedAt: true,
      },
    });

    // Compute metrics
    const route: Coordinate[] = pings.map(p => ({ lat: p.lat, lng: p.long }));
    const totalDistanceMeters = route.length > 1 ? calculateDistance(route) : 0;

    // Calculate dwell time at the outlet
    let dwellTimeMins = 0;
    let firstPingInFence: any = null;
    let lastPingInFence: any = null;

    if (job.outlet) {
      pings.forEach(p => {
        const dist = calculateDistance([
          { lat: p.lat, lng: p.long },
          { lat: job.outlet!.lat, lng: job.outlet!.long },
        ]);
        if (dist <= (job.outlet!.geoFenceRadius || 100)) {
          if (!firstPingInFence) firstPingInFence = p;
          lastPingInFence = p;
        }
      });

      if (firstPingInFence && lastPingInFence) {
        const t1 = new Date(firstPingInFence.recordedAt).getTime();
        const t2 = new Date(lastPingInFence.recordedAt).getTime();
        dwellTimeMins = Math.round((t2 - t1) / 60000);
      }
    }

    // Calculate idle stops (>15 min stationary)
    const idleStops: { lat: number; lng: number; durationMins: number; startTime: string }[] = [];
    let currentIdleStart: any = null;

    for (let i = 0; i < pings.length; i++) {
      const ping = pings[i];
      const isStationary = ping.activityType === 'Stationary' || (!ping.activityType && (ping.speed || 0) < 1.5);

      if (isStationary) {
        if (!currentIdleStart) currentIdleStart = ping;
      } else {
        if (currentIdleStart && i > 0) {
          const t1 = new Date(currentIdleStart.recordedAt).getTime();
          const t2 = new Date(pings[i - 1].recordedAt).getTime();
          const durationMins = Math.round((t2 - t1) / 60000);
          if (durationMins >= 15) {
            idleStops.push({
              lat: currentIdleStart.lat,
              lng: currentIdleStart.long,
              durationMins,
              startTime: currentIdleStart.recordedAt.toISOString(),
            });
          }
        }
        currentIdleStart = null;
      }
    }
    // Trailing idle
    if (currentIdleStart && pings.length > 0) {
      const t1 = new Date(currentIdleStart.recordedAt).getTime();
      const t2 = new Date(pings[pings.length - 1].recordedAt).getTime();
      const durationMins = Math.round((t2 - t1) / 60000);
      if (durationMins >= 15) {
        idleStops.push({
          lat: currentIdleStart.lat,
          lng: currentIdleStart.long,
          durationMins,
          startTime: currentIdleStart.recordedAt.toISOString(),
        });
      }
    }

    // Battery start/end
    const pingsWithBattery = pings.filter(p => p.batteryLevel !== null);
    const batteryStart = pingsWithBattery.length > 0 ? pingsWithBattery[0].batteryLevel : null;
    const batteryEnd = pingsWithBattery.length > 0 ? pingsWithBattery[pingsWithBattery.length - 1].batteryLevel : null;

    // Tamper count
    const tamperCount = pings.filter(p => p.isTampered || p.isVpnActive || p.isJailbroken).length;

    // Logged work time from time entries
    const totalLoggedMins = job.timeEntries.reduce((sum, te) => sum + (te.durationMins || 0), 0);

    // State transition durations
    const stateTransitions: { from: string; to: string; durationMins: number }[] = [];
    const stateEvents = job.events.filter(e => e.eventType === 'StateChanged' || e.eventType === 'Created');
    for (let i = 1; i < stateEvents.length; i++) {
      const prev = stateEvents[i - 1];
      const curr = stateEvents[i];
      const durationMs = new Date(curr.timestamp).getTime() - new Date(prev.timestamp).getTime();
      const fromState = prev.eventType === 'Created' ? 'Created' : (prev.details as any)?.to || prev.eventType;
      const toState = curr.eventType === 'Created' ? 'Created' : (curr.details as any)?.to || curr.eventType;
      stateTransitions.push({
        from: fromState,
        to: toState,
        durationMins: Math.round(durationMs / 60000),
      });
    }

    return NextResponse.json({
      success: true,
      pings,
      events: job.events,
      timeEntries: job.timeEntries,
      outlet: job.outlet,
      metrics: {
        totalDistanceKm: Math.round((totalDistanceMeters / 1000) * 10) / 10,
        dwellTimeMins,
        totalLoggedMins,
        actualDuration: job.actualDuration,
        batteryStart,
        batteryEnd,
        tamperCount,
        pingCount: pings.length,
        idleStops,
        stateTransitions,
      },
    });
  } catch (error: any) {
    console.error('Job tracking fetch error:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
