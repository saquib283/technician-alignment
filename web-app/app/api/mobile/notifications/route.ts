import { NextResponse } from 'next/server';
import { verifyJwt } from '@/lib/jwt';
import { getUserNotifications, markNotificationsRead } from '@/lib/notifications';

/**
 * GET /api/mobile/notifications — Fetch notifications for mobile user
 */
export async function GET(req: Request) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const decoded = verifyJwt(authHeader.split(' ')[1]) as { id: string } | null;
  if (!decoded) {
    return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const unreadOnly = searchParams.get('unreadOnly') === 'true';
  const skip = parseInt(searchParams.get('skip') || '0', 10);
  const take = parseInt(searchParams.get('take') || '20', 10);

  const result = await getUserNotifications(decoded.id, { unreadOnly, skip, take });
  return NextResponse.json(result);
}

/**
 * PATCH /api/mobile/notifications — Mark notifications as read
 */
export async function PATCH(req: Request) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const decoded = verifyJwt(authHeader.split(' ')[1]) as { id: string } | null;
  if (!decoded) {
    return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
  }

  const body = await req.json();
  await markNotificationsRead(decoded.id, body.notificationIds);
  return NextResponse.json({ success: true });
}
