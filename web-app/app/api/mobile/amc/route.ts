import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_key';

function authenticate(request: Request) {
  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;

  const token = authHeader.substring(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    return decoded;
  } catch (err) {
    return null;
  }
}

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

export async function GET(request: Request) {
  const user = authenticate(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const whereClause: any = user.role === 'outlet'
      ? { outlets: { some: { id: user.outletId } } }
      : {};

    const amcs = await prisma.aMCContract.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      include: {
        vendor: true,
      }
    });

    return NextResponse.json({ success: true, amcs });
  } catch (error) {
    console.error('Error fetching mobile AMCs:', error);
    return NextResponse.json({ error: 'Failed to fetch AMC contracts' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = authenticate(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const contractNumber = await generateContractNumber();

    const amc = await prisma.aMCContract.create({
      data: {
        contractNumber,
        contractName: body.contractName || null,
        outlets: {
          connect: { id: user.outletId }
        },
        vendorId: body.vendorId || null,
        startDate: new Date(body.startDate),
        endDate: new Date(body.endDate),
        contractValue: body.contractValue ? parseFloat(body.contractValue) : null,
        totalServices: parseInt(body.totalServices, 10),
        terms: body.terms || null,
        notes: body.notes || null,
        status: 'Active',
        usedServices: 0,
        isGlobal: user.role !== 'outlet',
        createdById: user.id,
      },
    });

    return NextResponse.json({ success: true, amc });
  } catch (error) {
    console.error('Error creating mobile AMC:', error);
    return NextResponse.json({ error: 'Failed to create AMC contract' }, { status: 500 });
  }
}
