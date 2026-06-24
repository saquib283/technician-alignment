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

export async function GET(request: Request) {
  const user = authenticate(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const whereClause: any = user.role === 'outlet' 
      ? { OR: [{ isGlobal: true }, { outletId: user.outletId || undefined }] }
      : {};

    const vendors = await prisma.vendor.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { amcContracts: true, jobs: true }
        }
      }
    });

    return NextResponse.json({ success: true, vendors });
  } catch (error) {
    console.error('Error fetching mobile vendors:', error);
    return NextResponse.json({ error: 'Failed to fetch vendors' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = authenticate(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();

    const data = {
      name: body.name,
      contactPerson: body.contactPerson || null,
      email: body.email || null,
      phone: body.phone || null,
      address: body.address || null,
      gstNumber: body.gstNumber || null,
      active: true,
      isGlobal: user.role !== 'outlet',
      createdById: user.id,
      outletId: user.role === 'outlet' ? user.outletId : null,
    };

    const newVendor = await prisma.vendor.create({
      data,
    });

    return NextResponse.json({ success: true, vendor: newVendor });
  } catch (error) {
    console.error('Error creating mobile vendor:', error);
    return NextResponse.json({ error: 'Failed to create vendor' }, { status: 500 });
  }
}
