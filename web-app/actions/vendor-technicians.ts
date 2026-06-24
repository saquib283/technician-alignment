'use server';

import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { createAuditLog } from '@/lib/audit';

import { hash } from 'bcryptjs';

export async function addVendorTechnicianAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || session.user.role !== 'vendor' || !session.user.vendorId) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const name = formData.get('name') as string;
    const phone = formData.get('phone') as string || '';
    const emailInput = formData.get('email') as string || null;
    const notes = formData.get('notes') as string || null;

    if (!name) return { success: false, error: 'Name is required' };
    if (!phone) return { success: false, error: 'Phone is required for login' };

    // Default email if not provided
    const email = emailInput || `tech-${Date.now()}@example.com`;

    // Hash the password (using phone number as default password)
    const passwordHash = await hash(phone, 12);

    // Create the User first
    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        phone,
        passwordHash,
        role: 'external_technician',
      }
    });

    // Create the ExternalTechnician and link it
    const newTech = await prisma.externalTechnician.create({
      data: {
        vendorId: session.user.vendorId,
        userId: newUser.id,
        name,
        phone,
        email,
        notes,
      },
    });

    await createAuditLog({
      actorId: session.user.id,
      action: 'ExternalTechnicianAddedByVendor',
      targetType: 'ExternalTechnician',
      targetId: newTech.id,
      after: { name, phone, email, userId: newUser.id },
    });

    revalidatePath('/vendor/technicians');
    return { success: true };
  } catch (error: any) {
    console.error('Error adding external technician:', error);
    if (error.code === 'P2002') {
      return { success: false, error: 'Email or phone already exists.' };
    }
    return { success: false, error: 'Failed to add technician.' };
  }
}

export async function updateVendorTechnicianAction(id: string, formData: FormData) {
  const session = await auth();
  if (!session?.user || session.user.role !== 'vendor' || !session.user.vendorId) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const tech = await prisma.externalTechnician.findUnique({ where: { id } });
    if (!tech || tech.vendorId !== session.user.vendorId) {
      return { success: false, error: 'Technician not found or unauthorized' };
    }

    const data = {
      name: formData.get('name') as string,
      phone: formData.get('phone') as string || '',
      email: formData.get('email') as string || null,
      notes: formData.get('notes') as string || null,
    };

    if (!data.name) return { success: false, error: 'Name is required' };

    const updatedTech = await prisma.$transaction(async (tx) => {
      const updated = await tx.externalTechnician.update({
        where: { id },
        data,
      });

      if (tech.userId) {
        // Also update the User record if it exists
        await tx.user.update({
          where: { id: tech.userId },
          data: {
            name: data.name,
            phone: data.phone,
            ...(data.email ? { email: data.email } : {}),
          }
        });
      }

      return updated;
    });

    await createAuditLog({
      actorId: session.user.id,
      action: 'ExternalTechnicianUpdatedByVendor',
      targetType: 'ExternalTechnician',
      targetId: id,
      before: { name: tech.name, phone: tech.phone },
      after: { name: updatedTech.name, phone: updatedTech.phone },
    });

    revalidatePath('/vendor/technicians');
    return { success: true };
  } catch (error: any) {
    console.error('Error updating external technician:', error);
    return { success: false, error: 'Failed to update technician.' };
  }
}
