import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';

export async function GET(req: Request) {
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

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        ratingAvg: true,
        joiningDate: true,
        profilePhotoUrl: true,
        skills: {
          select: {
            jobType: {
              select: { name: true }
            }
          }
        }
      }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Total Completed Jobs
    const totalJobsCompleted = await prisma.job.count({
      where: {
        technicianId: decoded.id,
        state: 'Completed'
      }
    });

    // Current Shift Status
    const activePunch = await prisma.punch.findFirst({
      where: {
        userId: decoded.id,
        punchOutAt: null
      },
      orderBy: { punchInAt: 'desc' }
    });

    const isPunchedIn = !!activePunch;
    const currentShiftTimeMins = activePunch 
      ? Math.round((new Date().getTime() - activePunch.punchInAt.getTime()) / 60000)
      : 0;

    return NextResponse.json({
      success: true,
      stats: {
        user: {
          name: user.name,
          role: user.role,
          email: user.email,
          phone: user.phone,
          profilePhotoUrl: user.profilePhotoUrl,
          ratingAvg: user.ratingAvg,
          joiningDate: user.joiningDate,
          skills: user.skills.map((s: any) => s.jobType.name),
        },
        totalJobsCompleted,
        shift: {
          isPunchedIn,
          currentShiftTimeMins,
          punchInAt: activePunch?.punchInAt || null
        }
      }
    });

  } catch (error) {
    console.error('Mobile profile stats error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
