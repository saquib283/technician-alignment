import { withApiHandler, apiResponse } from '@/lib/api-auth';
import { getAMCs } from '@/lib/db/amc';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';

const querySchema = z.object({
  search: z.string().optional(),
  outletId: z.string().optional(),
  vendorId: z.string().optional(),
  status: z.enum(['Active', 'Expired', 'Suspended', 'Cancelled']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(500).default(50),
});

const createSchema = z.object({
  isGlobal: z.boolean().default(false),
  outletIds: z.array(z.string()).default([]),
  vendorId: z.string().min(1, 'Vendor is required'),
  contractName: z.string().min(1, 'Contract name is required'),
  startDate: z.string().transform(str => new Date(str)),
  endDate: z.string().transform(str => new Date(str)),
  contractValue: z.number().min(0, 'Contract value cannot be negative'),
  totalServices: z.number().int().min(1),
  terms: z.string().min(1, 'Terms are required'),
  notes: z.string().optional(),
  documentUrls: z.array(z.string()).optional(),
}).refine(data => data.isGlobal || data.outletIds.length > 0, {
  message: "Either make the contract global, or select at least one outlet",
  path: ["outletIds"],
});

async function generateContractNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `AMC-${year}-`;
  
  const lastContract = await prisma.aMCContract.findFirst({
    where: { contractNumber: { startsWith: prefix } },
    orderBy: { contractNumber: 'desc' },
    select: { contractNumber: true },
  });

  let nextNum = 1;
  if (lastContract) {
    const lastNum = parseInt(lastContract.contractNumber.replace(prefix, ''), 10);
    if (!isNaN(lastNum)) nextNum = lastNum + 1;
  }

  return `${prefix}${String(nextNum).padStart(4, '0')}`;
}

export const GET = withApiHandler(
  async ({ session, query }) => {
    const { search, page, limit, outletId, vendorId, status } = query;
    const skip = (page - 1) * limit;

    let targetOutletId = outletId;
    if (session.user.role === 'outlet') {
      targetOutletId = session.user.outletId || undefined;
    }

    const { data, total } = await getAMCs({
      outletId: targetOutletId,
      vendorId,
      status,
      search,
      skip,
      take: limit,
    });

    return apiResponse(data, 200, {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  },
  {
    requireAuth: true,
    querySchema,
  }
);

export const POST = withApiHandler(
  async ({ body, session }) => {
    const contractNumber = await generateContractNumber();
    
    // Enforce outlet specific rules
    const isOutletUser = session.user.role === 'outlet';
    const isGlobal = isOutletUser ? false : body.isGlobal;
    const outletIds = isOutletUser 
      ? (session.user.outletId ? [session.user.outletId] : [])
      : body.outletIds;

    const amc = await prisma.aMCContract.create({
      data: {
        contractNumber,
        contractName: body.contractName || null,
        isGlobal,
        outlets: {
          connect: outletIds.map((id: string) => ({ id }))
        },
        vendorId: body.vendorId || null,
        startDate: body.startDate,
        endDate: body.endDate,
        contractValue: body.contractValue || null,
        totalServices: body.totalServices,
        terms: body.terms || null,
        notes: body.notes || null,
        documentUrls: body.documentUrls || [],
        status: 'Active',
        createdById: session.user.id,
      },
    });
    return apiResponse(amc, 201);
  },
  {
    requireAuth: true,
    bodySchema: createSchema,
    allowedRoles: ['admin', 'sub_admin', 'outlet'],
  }
);
