'use server';

import { auth } from '@/lib/auth';
import { createOutlet, updateOutlet, toggleOutletActive } from '@/lib/db/outlets';
import { revalidatePath } from 'next/cache';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { createAuditLog, sanitizeForAudit } from '@/lib/audit';

export async function createOutletAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const operatingHours: Record<string, unknown> = {};
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    for (const day of days) {
      operatingHours[day] = {
        start: formData.get(`operatingHours.${day}.start`) as string || '09:00',
        end: formData.get(`operatingHours.${day}.end`) as string || '18:00',
        closed: formData.get(`operatingHours.${day}.closed`) === 'on',
      };
    }

    const outlet = await createOutlet({
      name: formData.get('name') as string,
      code: formData.get('code') as string,
      address: formData.get('address') as string,
      city: formData.get('city') as string,
      state: formData.get('state') as string,
      pincode: formData.get('pincode') as string,
      lat: Number(formData.get('lat')),
      long: Number(formData.get('long')),
      contactPerson: formData.get('contactPerson') as string,
      primaryPhone: formData.get('primaryPhone') as string,
      secondaryPhone: (formData.get('secondaryPhone') as string) || undefined,
      email: formData.get('email') as string,
      operatingHours: operatingHours as Prisma.InputJsonValue,
      geoFenceRadius: Number(formData.get('geoFenceRadius')) || 100,
    });

    await createAuditLog({
      actorId: session.user.id,
      action: 'OutletCreated',
      targetType: 'Outlet',
      targetId: outlet.id,
      after: sanitizeForAudit(outlet as any),
    });

    revalidatePath('/outlets');
    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to create outlet' };
  }
}

export async function updateOutletAction(id: string, formData: FormData) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }
  // Sub-Admin scope enforcement
  if (session.user.role === 'sub_admin') {
    const scopedIds = session.user.scopedOutletIds || [];
    if (scopedIds.length > 0 && !scopedIds.includes(id)) {
      return { success: false, error: 'You do not have permission to modify this outlet' };
    }
  }

  try {
    const beforeOutlet = await prisma.outlet.findUnique({ where: { id } });
    const operatingHours: Record<string, unknown> = {};
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    for (const day of days) {
      operatingHours[day] = {
        start: formData.get(`operatingHours.${day}.start`) as string || '09:00',
        end: formData.get(`operatingHours.${day}.end`) as string || '18:00',
        closed: formData.get(`operatingHours.${day}.closed`) === 'on',
      };
    }

    await updateOutlet(id, {
      name: formData.get('name') as string,
      code: formData.get('code') as string,
      address: formData.get('address') as string,
      city: formData.get('city') as string,
      state: formData.get('state') as string,
      pincode: formData.get('pincode') as string,
      lat: Number(formData.get('lat')),
      long: Number(formData.get('long')),
      contactPerson: formData.get('contactPerson') as string,
      primaryPhone: formData.get('primaryPhone') as string,
      secondaryPhone: (formData.get('secondaryPhone') as string) || null,
      email: formData.get('email') as string,
      operatingHours: operatingHours as Prisma.InputJsonValue,
      geoFenceRadius: Number(formData.get('geoFenceRadius')) || 100,
      active: formData.get('active') === 'true',
    });

    await createAuditLog({
      actorId: session.user.id,
      action: 'OutletUpdated',
      targetType: 'Outlet',
      targetId: id,
      before: sanitizeForAudit(beforeOutlet as any),
      after: { name: formData.get('name'), code: formData.get('code'), active: formData.get('active') },
    });

    revalidatePath('/outlets');
    revalidatePath(`/outlets/${id}`);
    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to update outlet' };
  }
}

export async function toggleOutletActiveAction(id: string) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  // Sub-Admin scope enforcement
  if (session.user.role === 'sub_admin') {
    const scopedIds = session.user.scopedOutletIds || [];
    if (scopedIds.length > 0 && !scopedIds.includes(id)) {
      return { success: false, error: 'You do not have permission to modify this outlet' };
    }
  }

  try {
    const beforeOutlet = await prisma.outlet.findUnique({ where: { id } });
    await toggleOutletActive(id);
    const afterOutlet = await prisma.outlet.findUnique({ where: { id } });

    await createAuditLog({
      actorId: session.user.id,
      action: beforeOutlet?.active ? 'OutletDeactivated' : 'OutletReactivated',
      targetType: 'Outlet',
      targetId: id,
      before: { active: beforeOutlet?.active },
      after: { active: afterOutlet?.active },
    });

    revalidatePath('/outlets');
    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to toggle outlet status' };
  }
}
