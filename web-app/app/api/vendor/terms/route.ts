import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== 'vendor') {
      return NextResponse.json({ success: false, error: { message: 'Unauthorized' } }, { status: 401 });
    }

    const vendorId = (session.user as any).vendorId;
    if (!vendorId) {
      return NextResponse.json({ success: false, error: { message: 'Vendor ID missing' } }, { status: 400 });
    }

    await prisma.vendor.update({
      where: { id: vendorId },
      data: { termsAccepted: true }
    });

    return NextResponse.json({ success: true, message: 'Terms accepted' });
  } catch (error: any) {
    console.error('Terms acceptance error:', error);
    return NextResponse.json({ success: false, error: { message: 'Internal server error' } }, { status: 500 });
  }
}
