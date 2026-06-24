import { prisma } from '@/lib/prisma';
import { hash } from 'bcryptjs';
import { Role } from '@prisma/client';

export async function getUsers(filters?: {
  role?: Role | string;
  active?: boolean;
  search?: string;
  outletId?: string;
  skip?: number;
  take?: number;
}) {
  const where: any = {
    ...(filters?.active !== undefined && { active: filters.active }),
    ...(filters?.search && {
      OR: [
        { name: { contains: filters.search, mode: 'insensitive' as const } },
        { email: { contains: filters.search, mode: 'insensitive' as const } },
      ],
    }),
  };

  if (filters?.outletId) {
    if (filters?.role === 'external_technician') {
      // External techs belong to vendors, check vendor's outlet or if vendor is global
      where.vendor = {
        OR: [
          { isGlobal: true },
          { outletId: filters.outletId }
        ]
      };
    } else {
      where.outletId = filters.outletId;
    }
  }

  if (filters?.role) {
    if (filters.role === 'technician') {
      where.role = { in: ['internal_technician', 'external_technician'] };
    } else {
      where.role = filters.role;
    }
  }

  const [data, total] = await Promise.all([
    prisma.user.findMany({
      where,
      ...(filters?.skip !== undefined && { skip: filters.skip }),
      ...(filters?.take !== undefined && { take: filters.take }),
      include: {
        outlet: { select: { id: true, name: true, code: true } },
        skills: { include: { jobType: { select: { id: true, name: true } } } },
        scopedOutlets: { include: { outlet: { select: { id: true, name: true, code: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.count({ where }),
  ]);

  return { data, total };
}

export async function getUserById(id: string) {
  return prisma.user.findUnique({
    where: { id },
    include: {
      outlet: { select: { id: true, name: true, code: true } },
      skills: { include: { jobType: { select: { id: true, name: true } } } },
      scopedOutlets: { include: { outlet: { select: { id: true, name: true, code: true } } } },
    },
  });
}

export async function getUserByEmail(email: string) {
  return prisma.user.findUnique({
    where: { email },
    include: {
      scopedOutlets: { select: { outletId: true } },
    },
  });
}

export async function createUser(data: {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: Role;
  outletId?: string;
  employeeId?: string;
  homeBaseLat?: number;
  homeBaseLong?: number;
  joiningDate?: Date;
  profilePhotoUrl?: string;
  idProofUrl?: string;
  skillJobTypeIds?: string[];
  scopedOutletIds?: string[];
}) {
  const passwordHash = await hash(data.password, 12);

  return prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      phone: data.phone,
      passwordHash,
      role: data.role,
      outletId: data.outletId,
      employeeId: data.employeeId,
      homeBaseLat: data.homeBaseLat,
      homeBaseLong: data.homeBaseLong,
      profilePhotoUrl: data.profilePhotoUrl,
      idProofUrl: data.idProofUrl,
      joiningDate: data.joiningDate,
      ...(data.skillJobTypeIds?.length && {
        skills: {
          create: data.skillJobTypeIds.map((jobTypeId) => ({ jobTypeId })),
        },
      }),
      ...(data.scopedOutletIds?.length && {
        scopedOutlets: {
          create: data.scopedOutletIds.map((outletId) => ({ outletId })),
        },
      }),
    },
  });
}

export async function updateUser(
  id: string,
  data: {
    name?: string;
    email?: string;
    phone?: string;
    role?: Role;
    active?: boolean;
    outletId?: string | null;
    employeeId?: string | null;
    homeBaseLat?: number | null;
    homeBaseLong?: number | null;
    joiningDate?: Date | null;
    profilePhotoUrl?: string | null;
    idProofUrl?: string | null;
    skillJobTypeIds?: string[];
    scopedOutletIds?: string[];
  }
) {
  const { skillJobTypeIds, scopedOutletIds, ...rest } = data;

  return prisma.$transaction(async (tx) => {
    // If skills changed, delete and re-create
    if (skillJobTypeIds !== undefined) {
      await tx.userSkill.deleteMany({ where: { userId: id } });
      if (skillJobTypeIds.length > 0) {
        await tx.userSkill.createMany({
          data: skillJobTypeIds.map((jobTypeId) => ({ userId: id, jobTypeId })),
        });
      }
    }

    // If scoped outlets changed, delete and re-create
    if (scopedOutletIds !== undefined) {
      await tx.subAdminOutlet.deleteMany({ where: { userId: id } });
      if (scopedOutletIds.length > 0) {
        await tx.subAdminOutlet.createMany({
          data: scopedOutletIds.map((outletId) => ({ userId: id, outletId })),
        });
      }
    }

    return tx.user.update({
      where: { id },
      data: rest,
    });
  });
}

export async function toggleUserActive(id: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id } });
  return prisma.user.update({
    where: { id },
    data: { active: !user.active },
  });
}

export async function getTechnicians(filters?: {
  skillJobTypeId?: string;
  available?: boolean;
  outletId?: string;
}) {
  return prisma.user.findMany({
    where: {
      role: Role.internal_technician,
      active: true,
      ...(filters?.outletId && { outletId: filters.outletId }),
      ...(filters?.skillJobTypeId && {
        skills: { some: { jobTypeId: filters.skillJobTypeId } },
      }),
    },
    include: {
      skills: { include: { jobType: { select: { id: true, name: true } } } },
      assignedJobs: {
        select: { 
          id: true, 
          state: true, 
          rating: true, 
          updatedAt: true,
          scheduledStart: true,
          scheduledEnd: true,
          description: true,
          outlet: { select: { name: true } },
          jobType: { select: { name: true } }
        },
      },
    },
    orderBy: { name: 'asc' },
  });
}
