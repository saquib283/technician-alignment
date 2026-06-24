interface PushParams {
  token: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

/**
 * Push notification provider via Firebase Cloud Messaging (FCM).
 * 
 * Requires FIREBASE_SERVICE_ACCOUNT env var with path to service account JSON
 * or FCM_SERVER_KEY for legacy HTTP API.
 * 
 * Falls back to console logging if not configured.
 */
export async function sendPush(params: PushParams): Promise<void> {
  const { token, title, body, data } = params;
  const fcmServerKey = process.env.FCM_SERVER_KEY;

  if (!fcmServerKey) {
    console.log(`[PUSH] Token: ${token.substring(0, 20)}... | Title: ${title} | Body: ${body}`);
    return;
  }

  try {
    const response = await fetch('https://fcm.googleapis.com/fcm/send', {
      method: 'POST',
      headers: {
        'Authorization': `key=${fcmServerKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: token,
        notification: { title, body },
        data: data ? { ...data, click_action: 'FLUTTER_NOTIFICATION_CLICK' } : undefined,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`FCM push failed: ${error}`);
    }
  } catch (error) {
    console.error('[PUSH] Failed to send push notification:', error);
  }
}
