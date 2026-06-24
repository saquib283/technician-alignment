import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';

export async function getAMCs({
  outletId,
  vendorId,
  status,
  search,
  skip = 0,
  take = 50,
}: {
  outletId?: string;
  vendorId?: string;
  status?: string;
  search?: string;
  skip?: number;
  take?: number;
}) {
  const where: Prisma.AMCContractWhereInput = {
    ...(outletId ? {
      OR: [
        { isGlobal: true },
        { outlets: { some: { id: outletId } } }
      ]
    } : {}),
    ...(vendorId ? { vendorId } : {}),
    ...(status ? { status: status as any } : {}),
    ...(search ? {
      OR: [
        { contractNumber: { contains: search, mode: 'insensitive' } },
        { contractName: { contains: search, mode: 'insensitive' } },
        { vendor: { name: { contains: search, mode: 'insensitive' } } },
        { outlets: { some: { name: { contains: search, mode: 'insensitive' } } } },
      ]
    } : {}),
  };

  const [data, total] = await Promise.all([
    prisma.aMCContract.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        outlets: { select: { id: true, name: true } },
        vendor: { select: { id: true, name: true, phone: true } },
        _count: { select: { consumptions: true, jobs: true } },
      },
    }),
    prisma.aMCContract.count({ where }),
  ]);

  return { data, total };
}

export async function getAMCById(id: string) {
  return prisma.aMCContract.findUnique({
    where: { id },
    include: {
      outlets: { select: { id: true, name: true, code: true } },
      vendor: { select: { id: true, name: true, phone: true, email: true } },
      consumptions: {
        orderBy: { createdAt: 'desc' },
        include: {
          job: { select: { id: true, description: true, state: true, createdAt: true } },
        },
      },
      invoices: {
        orderBy: { createdAt: 'desc' },
        include: {
          uploader: { select: { name: true } },
        },
      },
      _count: { select: { jobs: true, consumptions: true } },
    },
  });
}

export async function createAMC(data: {
  contractNumber: string;
  contractName?: string;
  isGlobal?: boolean;
  outletIds?: string[];
  vendorId?: string | null;
  startDate: Date;
  endDate: Date;
  contractValue?: number | null;
  totalServices: number;
  terms?: string;
  notes?: string;
}) {
  return prisma.aMCContract.create({
    data: {
      contractNumber: data.contractNumber,
      contractName: data.contractName,
      isGlobal: data.isGlobal || false,
      outlets: {
        connect: data.outletIds?.map(id => ({ id })) || []
      },
      vendorId: data.vendorId || null,
      startDate: data.startDate,
      endDate: data.endDate,
      contractValue: data.contractValue || null,
      totalServices: data.totalServices,
      terms: data.terms,
      notes: data.notes,
      status: 'Active',
    },
  });
}

export async function updateAMC(id: string, data: Partial<Prisma.AMCContractUpdateInput>) {
  return prisma.aMCContract.update({
    where: { id },
    data,
  });
}

export async function deleteAMC(id: string) {
  return prisma.aMCContract.delete({
    where: { id },
  });
}

// ─── AMC Service Consumption Engine ──────────────────────────

/**
 * Validates an AMC contract is eligible for service deduction.
 * Returns the contract if valid, or null with an error message.
 */
export async function validateAMCForDeduction(amcContractId: string): Promise<{
  valid: boolean;
  error?: string;
  contract?: any;
}> {
  const contract = await prisma.aMCContract.findUnique({
    where: { id: amcContractId },
    include: { vendor: { select: { name: true } } },
  });

  if (!contract) {
    return { valid: false, error: 'AMC contract not found' };
  }

  if (contract.status !== 'Active') {
    return { valid: false, error: `AMC contract is ${contract.status}` };
  }

  if (new Date() > contract.endDate) {
    return { valid: false, error: 'AMC contract has expired' };
  }

  if (contract.usedServices >= contract.totalServices) {
    return { valid: false, error: 'AMC contract services exhausted' };
  }

  return { valid: true, contract };
}

/**
 * Deducts a service from an AMC contract and creates a consumption record.
 * This is done in a transaction to ensure atomicity.
 */
export async function deductAMCService({
  amcContractId,
  jobId,
  technicianId,
  vendorId,
  remarks,
}: {
  amcContractId: string;
  jobId: string;
  technicianId?: string;
  vendorId?: string;
  remarks?: string;
}) {
  return prisma.$transaction(async (tx) => {
    // Lock and check the contract
    const contract = await tx.aMCContract.findUnique({
      where: { id: amcContractId },
    });

    if (!contract || contract.status !== 'Active') {
      throw new Error('AMC contract is not active');
    }

    if (contract.usedServices >= contract.totalServices) {
      throw new Error('AMC contract services exhausted');
    }

    // Atomic increment using updateMany to prevent race conditions
    const updateResult = await tx.aMCContract.updateMany({
      where: { 
        id: amcContractId,
        usedServices: { lt: contract.totalServices }
      },
      data: { usedServices: { increment: 1 } },
    });

    if (updateResult.count === 0) {
      throw new Error('AMC contract services exhausted concurrently');
    }

    // Create consumption record
    const consumption = await tx.aMCServiceConsumption.create({
      data: {
        amcContractId,
        jobId,
        technicianId,
        vendorId,
        servicesUsed: 1,
        remarks,
      },
    });

    return consumption;
  });
}

/**
 * Get consumption history for an AMC contract.
 */
export async function getAMCConsumptionHistory(amcContractId: string) {
  return prisma.aMCServiceConsumption.findMany({
    where: { amcContractId },
    orderBy: { createdAt: 'desc' },
    include: {
      job: {
        select: {
          id: true,
          description: true,
          state: true,
          outlet: { select: { name: true } },
          technician: { select: { name: true } },
          externalTechnician: { select: { name: true } },
        },
      },
    },
  });
}
