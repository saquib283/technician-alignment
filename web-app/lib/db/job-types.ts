import { prisma } from '@/lib/prisma';
import { Role } from '@prisma/client';

export async function getJobTypes() {
  return prisma.jobType.findMany({
    include: {
      _count: { select: { jobs: true } },
    },
    orderBy: { name: 'asc' },
  });
}

export async function getJobTypeById(id: string) {
  return prisma.jobType.findUnique({
    where: { id },
  });
}

export async function createJobType(data: {
  name: string;
  description: string;
}) {
  return prisma.jobType.create({ data });
}

export async function updateJobType(
  id: string,
  data: {
    name?: string;
    description?: string;
  }
) {
  return prisma.jobType.update({ where: { id }, data });
}
