import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';
import { JobState } from '@prisma/client';

// Valid state transitions for internal technicians (spec-aligned)
const VALID_TRANSITIONS: Record<string, string[]> = {
  Assigned: ['Accepted', 'Cancelled'],
  Accepted: ['EnRoute', 'Cancelled'],
  EnRoute: ['OnSite', 'Cancelled'],
  OnSite: ['InProgress', 'Cancelled'],
  InProgress: ['AwaitingConfirmation', 'OnHold', 'Cancelled'],
  OnHold: ['InProgress', 'AwaitingConfirmation', 'Cancelled'],
  AwaitingConfirmation: ['Completed'],
};

// Terminal states — no outbound transitions
const TERMINAL_STATES = ['Completed', 'Cancelled'];

// Haversine formula to calculate distance in meters
function getDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // metres
  const p1 = lat1 * Math.PI / 180;
  const p2 = lat2 * Math.PI / 180;
  const dp = (lat2 - lat1) * Math.PI / 180;
  const dl = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(dp / 2) * Math.sin(dp / 2) +
            Math.cos(p1) * Math.cos(p2) *
            Math.sin(dl / 2) * Math.sin(dl / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing or invalid authorization header' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyJwt(token) as any;

    if (!decoded || !decoded.id) {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { status, lat, lng, otp, reason, overdueReason } = body;

    if (!status) {
      return NextResponse.json({ error: 'Missing status' }, { status: 400 });
    }

    // Validate if the job belongs to this technician
    const job = await prisma.job.findUnique({
      where: { id },
      select: {
        technicianId: true,
        state: true,
        happyCode: true,
        unhappyCode: true,
        startOtp: true,
        otpExpiresAt: true,
        amcContractId: true,
        vendorId: true,
        outletId: true,
        outlet: {
          select: {
            lat: true,
            long: true,
            geoFenceRadius: true,
          }
        },
        tasks: {
          select: { id: true, status: true, isMandatory: true },
        }
      },
    });

    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    const isManager = decoded.role === 'admin' || decoded.role === 'sub_admin' || decoded.role === 'operations';
    if (!isManager && job.technicianId !== decoded.id) {
      return NextResponse.json({ error: 'Unauthorized to update this job' }, { status: 403 });
    }

    // Terminal state guard
    if (TERMINAL_STATES.includes(job.state)) {
      return NextResponse.json(
        { error: `Job is already in terminal state '${job.state}'. No further updates allowed.` },
        { status: 400 }
      );
    }

    // Validate state transition
    const allowed = VALID_TRANSITIONS[job.state];
    if (!allowed || !allowed.includes(status)) {
      return NextResponse.json(
        { error: `Invalid state transition from '${job.state}' to '${status}'` },
        { status: 400 }
      );
    }

    // Geofencing validation for checking in (EnRoute → OnSite)
    if (status === 'OnSite') {
      if (!lat || !lng) {
        return NextResponse.json({ error: 'Location coordinates required to Check In.' }, { status: 400 });
      }
      
      if (job.outlet) {
        const distance = getDistance(
          parseFloat(lat), 
          parseFloat(lng), 
          job.outlet.lat, 
          job.outlet.long
        );

        if (distance > job.outlet.geoFenceRadius && process.env.NODE_ENV !== 'development') {
          return NextResponse.json({ 
            error: 'You are too far from the outlet. Please move closer to Check In.'
          }, { status: 400 });
        }
      }
    }

    // OTP validation to start working (OnSite → InProgress)
    if (status === 'InProgress' && job.state === 'OnSite') {
      if (job.startOtp) {
        if (!otp) {
          return NextResponse.json({ error: 'Start OTP is required to start work. Ask the outlet for the code.' }, { status: 400 });
        }
        // Check OTP expiry
        if (job.otpExpiresAt && new Date() > job.otpExpiresAt) {
          return NextResponse.json({ error: 'OTP has expired. Please request a new one.' }, { status: 400 });
        }
        if (otp !== job.startOtp) {
          return NextResponse.json({ error: 'Invalid Start OTP' }, { status: 400 });
        }
      }
    }

    // Task validation before finishing work
    if (status === 'AwaitingConfirmation') {
      const incompleteMandatory = job.tasks.some(
        (t: any) => t.isMandatory && t.status === 'pending'
      );
      if (incompleteMandatory) {
        return NextResponse.json(
          { error: 'All mandatory tasks must be addressed (completed or skipped) before finishing work' },
          { status: 400 }
        );
      }
    }

    // OTP validation for completion (AwaitingConfirmation → Completed)
    // Technician must enter either the happyCode or unhappyCode from the outlet
    let completionOutcome: string | undefined;
    if (status === 'Completed') {
      if (!otp) {
        return NextResponse.json(
          { error: 'Completion OTP is required. Ask the outlet for their satisfaction or rejection code.' },
          { status: 400 }
        );
      }
      if (otp === job.happyCode) {
        completionOutcome = 'satisfied';
      } else if (otp === job.unhappyCode) {
        completionOutcome = 'unsatisfied';
      } else {
        return NextResponse.json({ error: 'Invalid completion OTP' }, { status: 400 });
      }
    }

    // Calculate ETA when going EnRoute
    let estimatedTravelTimeMins: number | undefined;
    if (status === 'EnRoute' && lat && lng && job.outlet.lat && job.outlet.long) {
      // Calculate Haversine distance
      const R = 6371; // km
      const dLat = (job.outlet.lat - parseFloat(lat)) * Math.PI / 180;
      const dLon = (job.outlet.long - parseFloat(lng)) * Math.PI / 180;
      const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(parseFloat(lat) * Math.PI / 180) * Math.cos(job.outlet.lat * Math.PI / 180) * 
        Math.sin(dLon/2) * Math.sin(dLon/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      const distanceKm = R * c;
      
      // Assume 30 km/h average speed in city
      estimatedTravelTimeMins = Math.max(10, Math.round((distanceKm / 30) * 60));
    }

    // Handle JobTimeEntry Tracking
    let durationToAdd = 0;
    
    // Close open entry if we are leaving a tracked state
    if ((job.state === 'InProgress' || job.state === 'EnRoute') && status !== job.state) {
      const openEntry = await prisma.jobTimeEntry.findFirst({
        where: { jobId: id, technicianId: decoded.id, endTime: null },
        orderBy: { startTime: 'desc' },
      });
      
      if (openEntry) {
        const endTime = new Date();
        const durationMins = Math.max(1, Math.round((endTime.getTime() - openEntry.startTime.getTime()) / 60000));
        
        // Only increment the job's total actualDuration for work time
        if (job.state === 'InProgress') {
          durationToAdd = durationMins;
        }
        
        await prisma.jobTimeEntry.update({
          where: { id: openEntry.id },
          data: { endTime, durationMins },
        });
      }
    }

    // Open new entry if entering a tracked state
    if ((status === 'InProgress' || status === 'EnRoute') && status !== job.state) {
      await prisma.jobTimeEntry.create({
        data: {
          jobId: id,
          technicianId: decoded.id,
          remarks: status === 'EnRoute' ? 'Travel Time' : 'Work Time'
        }
      });
    }

    // Generate OTPs if going EnRoute
    let generatedStartOtp: string | undefined;
    let generatedHappyCode: string | undefined;
    let generatedUnhappyCode: string | undefined;
    let newOtpExpiresAt: Date | undefined;

    if (status === 'EnRoute' && job.state !== 'EnRoute') {
      const { getSettingValue } = await import('@/lib/db/settings');
      generatedStartOtp = Math.floor(1000 + Math.random() * 9000).toString();
      generatedHappyCode = Math.floor(1000 + Math.random() * 9000).toString();
      generatedUnhappyCode = Math.floor(1000 + Math.random() * 9000).toString();
      
      const otpExpiryMin = parseInt((await getSettingValue('otpExpiry')) || '10', 10);
      newOtpExpiresAt = new Date(Date.now() + otpExpiryMin * 60000);
      
      // Fire notifications
      const { onOtpGenerated, onCodesGenerated } = await import('@/lib/notifications/triggers');
      await onOtpGenerated(id, job.outletId, generatedStartOtp).catch(() => {});
      await onCodesGenerated(id, job.outletId, generatedHappyCode, generatedUnhappyCode).catch(() => {});
    }

    let completionType: string | undefined;
    if (status === 'Completed') {
      const hasSkipped = job.tasks.some((t: any) => t.status === 'skipped');
      const hasPending = job.tasks.some((t: any) => t.status === 'pending');
      completionType = (hasSkipped || hasPending) ? 'Partial' : 'Full';
    }

    // Update job status
    const updatedJob = await prisma.job.update({
      where: { id },
      data: {
        state: status as JobState,
        ...(completionOutcome ? { completionOutcome } : {}),
        ...(completionType ? { completionType: completionType as any } : {}),
        ...(durationToAdd > 0 ? { actualDuration: { increment: durationToAdd } } : {}),
        ...(estimatedTravelTimeMins ? { estimatedTravelTimeMins } : {}),
        ...(overdueReason ? { overdueReason } : {}),
        ...(generatedStartOtp ? { startOtp: generatedStartOtp } : {}),
        ...(generatedHappyCode ? { happyCode: generatedHappyCode } : {}),
        ...(generatedUnhappyCode ? { unhappyCode: generatedUnhappyCode } : {}),
        ...(newOtpExpiresAt ? { otpExpiresAt: newOtpExpiresAt } : {}),
      },
    });

    // Create an event
    await prisma.jobEvent.create({
      data: {
        jobId: id,
        actorId: decoded.id,
        eventType: status === 'Cancelled' ? 'Cancelled' : 'StateChanged',
        details: { from: job.state, to: status, ...(reason ? { reason } : {}) },
        lat: lat ? parseFloat(lat) : null,
        long: lng ? parseFloat(lng) : null,
      },
    });

    // Sync state change to external ticketing system (fire-and-forget)
    import('@/lib/ticket-sync').then(({ syncJobStateChange }) => {
      syncJobStateChange(id, job.state, status, decoded.id).catch(() => {});
    }).catch(() => {});

    // AMC auto-deduction on completion (Audit #12)
    // When a job with an AMC contract is completed, deduct 1 service
    if (status === 'Completed' && job.amcContractId) {
      try {
        await prisma.$transaction([
          prisma.aMCContract.update({
            where: { id: job.amcContractId },
            data: { usedServices: { increment: 1 } },
          }),
          prisma.aMCServiceConsumption.create({
            data: {
              amcContractId: job.amcContractId,
              jobId: id,
              technicianId: job.technicianId,
              vendorId: job.vendorId,
              servicesUsed: 1,
              remarks: `Auto-deducted on job completion (${completionOutcome || 'completed'})`,
            },
          }),
        ]);
        
        // Sync AMC usage to ticketing system
        import('@/lib/ticket-sync').then(({ syncAmcUsage }) => {
          syncAmcUsage(id, job.amcContractId!).catch(() => {});
        }).catch(() => {});
      } catch (amcError) {
        // Log but don't fail the completion
        console.error('AMC auto-deduction failed:', amcError);
      }
    }
    
    if (status === 'Completed') {
      import('@/lib/ticket-sync').then(({ syncJobCompletion }) => {
        syncJobCompletion(id, completionOutcome || 'completed', 5).catch(() => {});
      }).catch(() => {});
    }

    return NextResponse.json({ success: true, job: updatedJob });
  } catch (error) {
    console.error('Mobile status update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
