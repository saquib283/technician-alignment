import { NextResponse } from 'next/server';
import { prisma as db } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    const decoded = verifyJwt(token) as { id: string } | null;
    if (!decoded) {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
    }
    
    const user = await db.user.findUnique({ where: { id: decoded.id } });
    if (!user) {
      return NextResponse.json({ error: 'Invalid token user' }, { status: 401 });
    }

    const conversations = await db.conversation.findMany({
      where: {
        participants: {
          some: { userId: user.id },
        },
      },
      include: {
        participants: {
          include: {
            user: { select: { id: true, name: true, profilePhotoUrl: true, role: true } },
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return NextResponse.json(conversations);
  } catch (error) {
    console.error('Fetch conversations error:', error);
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
    const decoded = verifyJwt(token) as { id: string } | null;
    if (!decoded) {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
    }

    const user = await db.user.findUnique({ where: { id: decoded.id } });
    if (!user) {
      return NextResponse.json({ error: 'Invalid token user' }, { status: 401 });
    }

    const { targetUserId, title, type, jobId } = await req.json();

    if (type === 'Direct') {
      if (!targetUserId) {
        return NextResponse.json({ error: 'targetUserId is required for Direct conversations' }, { status: 400 });
      }

      // Ensure permission:
      const targetUser = await db.user.findUnique({ where: { id: targetUserId } });
      if (!targetUser) return NextResponse.json({ error: 'Target user not found' }, { status: 404 });

      // Rules:
      // 1. Techs cannot message other Techs unless on the same job (we will just enforce no direct tech-to-tech for now).
      const isTechToTech = 
        ['internal_technician', 'external_technician'].includes(user.role) && 
        ['internal_technician', 'external_technician'].includes(targetUser.role);
        
      if (isTechToTech) {
        return NextResponse.json({ error: 'Technicians cannot message each other directly.' }, { status: 403 });
      }

      // Check if direct conversation already exists
      const existing = await db.conversation.findFirst({
        where: {
          type: 'Direct',
          AND: [
            { participants: { some: { userId: user.id } } },
            { participants: { some: { userId: targetUserId } } },
          ],
        },
        include: {
          participants: { include: { user: { select: { id: true, name: true, profilePhotoUrl: true } } } },
          messages: { orderBy: { createdAt: 'desc' }, take: 1 },
        },
      });

      if (existing) {
        return NextResponse.json(existing);
      }

      // Create new
      const newConversation = await db.conversation.create({
        data: {
          type: 'Direct',
          participants: {
            create: [
              { userId: user.id },
              { userId: targetUserId },
            ],
          },
        },
        include: {
          participants: { include: { user: { select: { id: true, name: true, profilePhotoUrl: true } } } },
          messages: { orderBy: { createdAt: 'desc' }, take: 1 },
        },
      });

      return NextResponse.json(newConversation);
    }

    // Handle JobBased or Group
    if (type === 'JobBased' && jobId) {
      const existing = await db.conversation.findFirst({ where: { type: 'JobBased', jobId }});
      if (existing) return NextResponse.json(existing);

      const job = await db.job.findUnique({ where: { id: jobId }});
      if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

      const participants = [{ userId: user.id }];
      if (job.technicianId && job.technicianId !== user.id) participants.push({ userId: job.technicianId });
      // Outlet user could be added here later.

      const newConversation = await db.conversation.create({
        data: {
          type: 'JobBased',
          jobId,
          title: title || `Job #${jobId.substring(0, 6)}`,
          participants: { create: participants },
        },
      });
      return NextResponse.json(newConversation);
    }

    return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 });

  } catch (error) {
    console.error('Create conversation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
