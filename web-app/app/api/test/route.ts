import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const users = await prisma.user.findMany({ select: { id: true, name: true, role: true, email: true, lastLocationLat: true, lastLocationLng: true } });
  return NextResponse.json({ users });
}
