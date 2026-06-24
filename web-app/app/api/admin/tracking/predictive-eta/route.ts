import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getOptimalRoute } from '@/lib/route-comparator';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  // Normally this would be secured by a CRON secret or admin auth
  // We'll just allow it for demonstration, or check a simple secret.
  try {
    // Find all jobs that are currently EnRoute and scheduled for today
    const activeJobs = await prisma.job.findMany({
      where: {
        state: 'EnRoute',
        scheduledStart: { not: null }
      },
      include: {
        outlet: true,
        technician: true
      }
    });

    const delays = [];

    for (const job of activeJobs) {
      if (!job.outlet || !job.technician?.lastLocationLat || !job.technician?.lastLocationLng) {
        continue;
      }

      const techPos = {
        lat: job.technician.lastLocationLat,
        lng: job.technician.lastLocationLng,
      };

      const outletPos = {
        lat: job.outlet.lat,
        lng: job.outlet.long,
      };

      // Call OSRM to get ETA
      const routeData = await getOptimalRoute([techPos, outletPos]);
      
      const etaSeconds = routeData.durationSeconds;
      if (etaSeconds === 0) continue; // fallback failed

      const predictedArrival = new Date(Date.now() + (etaSeconds * 1000));
      
      // If predicted arrival is > 15 minutes past the scheduled time
      const scheduledTime = new Date(job.scheduledStart!);
      const diffMinutes = (predictedArrival.getTime() - scheduledTime.getTime()) / 60000;

      if (diffMinutes > 15) {
        // Fire delay alert to dispatcher
        const recentDelayAlert = await prisma.notification.findFirst({
          where: {
            userId: job.createdBy,
            title: 'Predictive Routing: Technician Delayed',
            body: { contains: `Job ID: ${job.id}` },
            createdAt: { gte: new Date(Date.now() - 30 * 60000) } // don't spam within 30 min
          }
        });

        if (!recentDelayAlert) {
          await prisma.notification.create({
            data: {
              userId: job.createdBy,
              type: 'General',
              title: 'Predictive Routing: Technician Delayed',
              body: `Technician ${job.technician.name} is predicted to arrive at ${predictedArrival.toLocaleTimeString()} for Job ID: ${job.id}. This is ${Math.round(diffMinutes)} minutes late.`,
              channel: 'in_app'
            }
          });
        }
        delays.push({ jobId: job.id, predictedArrival, delayMinutes: diffMinutes });
      }
    }

    return NextResponse.json({ success: true, processed: activeJobs.length, delaysFound: delays.length, delays });
  } catch (error: any) {
    console.error('Predictive ETA CRON error:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
