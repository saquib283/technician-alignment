'use server';

import { auth } from '@/lib/auth';
import { upsertSetting, getSettings } from '@/lib/db/settings';
import { revalidatePath } from 'next/cache';
import { createAuditLog } from '@/lib/audit';

export async function saveSettingsAction(
  prevState: { success: boolean; message: string; error: string },
  formData: FormData
) {
  const session = await auth();
  if (session?.user?.role !== 'admin') {
    return { success: false, message: '', error: 'Unauthorized. Admin access required.' };
  }

  try {
    // Capture before state for audit
    const beforeSettings = await getSettings();

    const entries = [
      { key: 'otpExpiry', value: formData.get('otpExpiry') as string, label: 'OTP Expiry (minutes)' },
      { key: 'otpCooldown', value: formData.get('otpCooldown') as string, label: 'OTP Resend Cooldown (seconds)' },
      { key: 'geoFenceRadius', value: formData.get('geoFenceRadius') as string, label: 'Default Geo-fence Radius (meters)' },
      { key: 'lowRatingThreshold', value: formData.get('lowRatingThreshold') as string, label: 'Low-Rating Alert Threshold' },
    ];

    for (const entry of entries) {
      if (entry.value) {
        await upsertSetting(entry.key, entry.value, entry.label);
      }
    }

    // Audit log with before/after
    const afterSettings = await getSettings();
    const before: Record<string, string> = {};
    const after: Record<string, string> = {};
    for (const entry of entries) {
      before[entry.key] = beforeSettings[entry.key]?.value || '';
      after[entry.key] = afterSettings[entry.key]?.value || '';
    }

    await createAuditLog({
      actorId: session.user.id,
      action: 'SettingsUpdated',
      targetType: 'SystemSetting',
      targetId: 'global',
      before,
      after,
    });

    revalidatePath('/settings');
    return { success: true, message: 'Settings saved successfully', error: '' };
  } catch (error) {
    return { success: false, message: '', error: 'Failed to save settings' };
  }
}
