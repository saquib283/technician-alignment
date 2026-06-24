import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';
import { getUsers, getTechnicians, createUser } from '@/lib/db/users';
import { Role } from '@prisma/client';

const ALLOWED_ADMIN_ROLES = ['admin', 'sub_admin', 'operations'];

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

    if (!ALLOWED_ADMIN_ROLES.includes(decoded.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const roleParam = searchParams.get('role') as Role | null;
    const searchParam = searchParams.get('search') || undefined;
    const techniciansParam = searchParams.get('technicians') === 'true';
    const skillJobTypeId = searchParams.get('skillJobTypeId') || undefined;
    const scheduledStart = searchParams.get('scheduledStart');
    const scheduledEnd = searchParams.get('scheduledEnd');

    if (techniciansParam) {
      const techs = await getTechnicians({ skillJobTypeId });
      
      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      startOfWeek.setHours(0, 0, 0, 0);

      const reqStart = scheduledStart ? new Date(scheduledStart) : null;
      const reqEnd = scheduledEnd ? new Date(scheduledEnd) : null;

      const enriched = techs.map(tech => {
        const allJobs = tech.assignedJobs || [];
        const ratedJobs = allJobs.filter(j => j.rating !== null);
        const avgRating = ratedJobs.length > 0 
          ? ratedJobs.reduce((acc, j) => acc + (j.rating || 0), 0) / ratedJobs.length 
          : 0;

        const jobsInProgressToday = allJobs.filter(j => 
          j.state !== 'Completed' && j.state !== 'Created' && j.state !== 'Cancelled' && new Date(j.updatedAt) >= startOfDay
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

      return NextResponse.json({ users: enriched });
    }

    const { data } = await getUsers({
      role: roleParam || undefined,
      search: searchParam,
      take: 100
    });

    return NextResponse.json({ users: data });
  } catch (error) {
    console.error('Mobile GET users error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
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

    if (!ALLOWED_ADMIN_ROLES.includes(decoded.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const {
      name,
      email,
      phone,
      password,
      role,
      outletId,
      employeeId,
      homeBaseLat,
      homeBaseLong,
      skillJobTypeIds,
      scopedOutletIds
    } = body;

    if (!name || !email || !phone || !password || !role) {
      return NextResponse.json({ error: 'Missing required user fields' }, { status: 400 });
    }

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });
    if (existingUser) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 400 });
    }

    const user = await createUser({
      name,
      email: email.toLowerCase(),
      phone,
      password,
      role: role as Role,
      outletId: outletId || undefined,
      employeeId: employeeId || undefined,
      homeBaseLat: homeBaseLat ? parseFloat(homeBaseLat) : undefined,
      homeBaseLong: homeBaseLong ? parseFloat(homeBaseLong) : undefined,
      joiningDate: new Date(),
      skillJobTypeIds: skillJobTypeIds || [],
      scopedOutletIds: scopedOutletIds || []
    });

    // Create an audit log
    await prisma.auditLog.create({
      data: {
        actorId: decoded.id,
        action: 'UserCreated',
        targetType: 'User',
        targetId: user.id,
        after: { id: user.id, name: user.name, email: user.email, role: user.role } as any,
      },
    });

    return NextResponse.json({ success: true, user: { id: user.id, name: user.name, email: user.email, role: user.role } }, { status: 201 });
  } catch (error) {
    console.error('Mobile POST user error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
