import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export async function getOutlets(filters?: {
  search?: string;
  city?: string;
  state?: string;
  active?: boolean;
  ids?: string[];
  skip?: number;
  take?: number;
}) {
  const where = {
    ...(filters?.active !== undefined && { active: filters.active }),
    ...(filters?.city && { city: { equals: filters.city, mode: 'insensitive' as const } }),
    ...(filters?.state && { state: { equals: filters.state, mode: 'insensitive' as const } }),
    ...(filters?.ids?.length && { id: { in: filters.ids } }),
    ...(filters?.search && {
      OR: [
        { name: { contains: filters.search, mode: 'insensitive' as const } },
        { code: { contains: filters.search, mode: 'insensitive' as const } },
      ],
    }),
  };

  const [data, total] = await Promise.all([
    prisma.outlet.findMany({
      where,
      ...(filters?.skip !== undefined && { skip: filters.skip }),
      ...(filters?.take !== undefined && { take: filters.take }),
      orderBy: { createdAt: 'desc' },
    }),
    prisma.outlet.count({ where }),
  ]);

  return { data, total };
}

export async function getOutletById(id: string) {
  return prisma.outlet.findUnique({ where: { id } });
}

export async function createOutlet(data: {
  name: string;
  code: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  lat: number;
  long: number;
  contactPerson: string;
  primaryPhone: string;
  secondaryPhone?: string;
  email: string;
  operatingHours: Prisma.InputJsonValue;
  geoFenceRadius?: number;
}) {
  return prisma.outlet.create({ data });
}

export async function updateOutlet(
  id: string,
  data: {
    name?: string;
    code?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    lat?: number;
    long?: number;
    contactPerson?: string;
    primaryPhone?: string;
    secondaryPhone?: string | null;
    email?: string;
    operatingHours?: Prisma.InputJsonValue;
    geoFenceRadius?: number;
    active?: boolean;
  }
) {
  return prisma.outlet.update({ where: { id }, data });
}

export async function toggleOutletActive(id: string) {
  const outlet = await prisma.outlet.findUniqueOrThrow({ where: { id } });
  return prisma.outlet.update({
    where: { id },
    data: { active: !outlet.active },
  });
}

export async function getOutletCities() {
  const outlets = await prisma.outlet.findMany({
    select: { city: true },
    distinct: ['city'],
    orderBy: { city: 'asc' },
  });
  return outlets.map((o) => o.city);
}
