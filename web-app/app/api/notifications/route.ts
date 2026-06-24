import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getUserNotifications, markNotificationsRead } from '@/lib/notifications';

/**
 * GET /api/notifications — Fetch notifications for the logged-in user (web portal)
 */
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const unreadOnly = searchParams.get('unreadOnly') === 'true';
  const skip = parseInt(searchParams.get('skip') || '0', 10);
  const take = parseInt(searchParams.get('take') || '20', 10);

  const result = await getUserNotifications(session.user.id, { unreadOnly, skip, take });
  return NextResponse.json(result);
}

/**
 * PATCH /api/notifications — Mark notification(s) as read
 */
export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { notificationIds } = body; // optional: array of IDs, or omit to mark all

  await markNotificationsRead(session.user.id, notificationIds);
  return NextResponse.json({ success: true });
}
