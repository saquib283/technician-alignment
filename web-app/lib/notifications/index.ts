import { prisma } from '@/lib/prisma';
import { NotificationType } from '@prisma/client';
import { sendEmail } from './providers/email';
import { sendSms } from './providers/sms';
import { sendPush } from './providers/push';

export type NotificationChannel = 'in_app' | 'email' | 'sms' | 'push';

interface SendNotificationParams {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  channels?: NotificationChannel[];
}

/**
 * Central notification dispatcher.
 * Always persists an in-app notification, then dispatches to additional channels.
 */
export async function sendNotification(params: SendNotificationParams) {
  const { userId, type, title, body, data, channels = ['in_app'] } = params;

  try {
    // Always create in-app notification
    await prisma.notification.create({
      data: {
        userId,
        type,
        title,
        body,
        data: data as any,
        channel: 'in_app',
      },
    });

    // Fetch user for email/phone/device tokens
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, phone: true, name: true, deviceTokens: { where: { active: true } } },
    });

    if (!user) return;

    // Dispatch to additional channels
    for (const channel of channels) {
      try {
        switch (channel) {
          case 'email':
            if (user.email) {
              await sendEmail({ to: user.email, subject: title, body, userName: user.name });
            }
            break;
          case 'sms':
            if (user.phone) {
              await sendSms({ to: user.phone, body: `${title}: ${body}` });
            }
            break;
          case 'push':
            for (const dt of user.deviceTokens) {
              await sendPush({ token: dt.token, title, body, data });
            }
            break;
        }
      } catch (channelError) {
        console.error(`Notification channel '${channel}' failed for user ${userId}:`, channelError);
        // Don't let channel failures block other channels
      }
    }
  } catch (error) {
    console.error('Failed to send notification:', error);
  }
}

/**
 * Send a notification to multiple users at once.
 */
export async function sendBulkNotification(
  userIds: string[],
  type: NotificationType,
  title: string,
  body: string,
  data?: Record<string, unknown>,
  channels?: NotificationChannel[]
) {
  await Promise.allSettled(
    userIds.map((userId) => sendNotification({ userId, type, title, body, data, channels }))
  );
}

/**
 * Get notifications for a user (paginated).
 */
export async function getUserNotifications(userId: string, options?: { unreadOnly?: boolean; skip?: number; take?: number }) {
  const where = {
    userId,
    ...(options?.unreadOnly ? { read: false } : {}),
  };

  const [data, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: options?.skip ?? 0,
      take: options?.take ?? 20,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, read: false } }),
  ]);

  return { data, total, unreadCount };
}

/**
 * Mark notification(s) as read.
 */
export async function markNotificationsRead(userId: string, notificationIds?: string[]) {
  if (notificationIds?.length) {
    await prisma.notification.updateMany({
      where: { id: { in: notificationIds }, userId },
      data: { read: true },
    });
  } else {
    // Mark all as read
    await prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    });
  }
}
