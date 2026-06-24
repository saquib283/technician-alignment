import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const amcs = await prisma.aMCContract.findMany();
  const vendors = await prisma.vendor.findMany();
  const users = await prisma.user.findMany({ where: { role: 'vendor' } });
  return NextResponse.json({ amcs, vendors, users });
}
