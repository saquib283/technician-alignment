import { NextResponse } from 'next/server';
import { prisma as db } from '@/lib/prisma';

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    const user = await db.user.findFirst({ where: { refreshToken: token } });
    if (!user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const jobId = searchParams.get('jobId');

    const expenses = await db.expense.findMany({
      where: {
        userId: user.id,
        ...(jobId ? { jobId } : {})
      },
      orderBy: { createdAt: 'desc' },
      include: { job: { select: { description: true, id: true } } }
    });

    return NextResponse.json({ expenses });
  } catch (error) {
    console.error('Fetch expenses error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    const user = await db.user.findFirst({ where: { refreshToken: token } });
    if (!user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const body = await req.json();
    const { amount, category, reason, proofUrl, jobId } = body;

    if (!amount || !category || !reason) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const expense = await db.expense.create({
      data: {
        userId: user.id,
        amount: parseFloat(amount),
        category,
        reason,
        proofUrl,
        ...(jobId ? { jobId } : {})
      }
    });

    return NextResponse.json({ expense });
  } catch (error) {
    console.error('Submit expense error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
