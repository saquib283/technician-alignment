'use server';

import { auth } from '@/lib/auth';
import { createUser, updateUser, toggleUserActive } from '@/lib/db/users';
import { Role } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { prisma } from '@/lib/prisma';
import { createAuditLog, sanitizeForAudit } from '@/lib/audit';

export async function createUserAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const skillIds = formData.getAll('skills') as string[];
    const scopedOutletIds = formData.getAll('scopedOutletIds') as string[];

    const profilePhoto = formData.get('profilePhoto') as File | null;
    const idProof = formData.get('idProof') as File | null;
    let profilePhotoUrl = undefined;
    let idProofUrl = undefined;
    const uploadDir = join(process.cwd(), 'public', 'uploads');
    
    if (profilePhoto && profilePhoto.size > 0) {
      await mkdir(uploadDir, { recursive: true });
      const bytes = await profilePhoto.arrayBuffer();
      const fileName = `${Date.now()}-${profilePhoto.name.replace(/\s/g, '_')}`;
      await writeFile(join(uploadDir, fileName), Buffer.from(bytes));
      profilePhotoUrl = `/uploads/${fileName}`;
    }

    if (idProof && idProof.size > 0) {
      await mkdir(uploadDir, { recursive: true });
      const bytes = await idProof.arrayBuffer();
      const fileName = `${Date.now()}-${idProof.name.replace(/\s/g, '_')}`;
      await writeFile(join(uploadDir, fileName), Buffer.from(bytes));
      idProofUrl = `/uploads/${fileName}`;
    }

    const newUser = await createUser({
      name: formData.get('name') as string,
      email: formData.get('email') as string,
      phone: formData.get('phone') as string,
      password: formData.get('password') as string || 'Default@123',
      role: formData.get('role') as Role,
      outletId: (formData.get('outletId') as string) || undefined,
      employeeId: (formData.get('employeeId') as string) || undefined,
      homeBaseLat: formData.get('homeBaseLat') ? Number(formData.get('homeBaseLat')) : undefined,
      homeBaseLong: formData.get('homeBaseLong') ? Number(formData.get('homeBaseLong')) : undefined,
      joiningDate: formData.get('joiningDate') ? new Date(formData.get('joiningDate') as string) : undefined,
      profilePhotoUrl,
      idProofUrl,
      skillJobTypeIds: skillIds.length > 0 ? skillIds : undefined,
      scopedOutletIds: scopedOutletIds.length > 0 ? scopedOutletIds : undefined,
    });

    // Audit log
    await createAuditLog({
      actorId: session.user.id,
      action: 'UserCreated',
      targetType: 'User',
      targetId: newUser.id,
      after: sanitizeForAudit(newUser as any),
    });

    revalidatePath('/users');
    return { success: true };
  } catch (error: any) {
    console.error('Error creating user:', error);
    if (error?.code === 'P2002') {
      return { success: false, error: 'A user with this email already exists. Please use a different email.' };
    }
    return { success: false, error: 'An unexpected error occurred while creating the user.' };
  }
}

export async function updateUserAction(id: string, formData: FormData) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    // Fetch before-state for audit
    const beforeUser = await prisma.user.findUnique({ where: { id } });

    const skillIds = formData.getAll('skills') as string[];
    const scopedOutletIds = formData.getAll('scopedOutletIds') as string[];

    const profilePhoto = formData.get('profilePhoto') as File | null;
    const idProof = formData.get('idProof') as File | null;
    let profilePhotoUrl = undefined;
    let idProofUrl = undefined;
    const uploadDir = join(process.cwd(), 'public', 'uploads');
    
    if (profilePhoto && profilePhoto.size > 0) {
      await mkdir(uploadDir, { recursive: true });
      const bytes = await profilePhoto.arrayBuffer();
      const fileName = `${Date.now()}-${profilePhoto.name.replace(/\s/g, '_')}`;
      await writeFile(join(uploadDir, fileName), Buffer.from(bytes));
      profilePhotoUrl = `/uploads/${fileName}`;
    }

    if (idProof && idProof.size > 0) {
      await mkdir(uploadDir, { recursive: true });
      const bytes = await idProof.arrayBuffer();
      const fileName = `${Date.now()}-${idProof.name.replace(/\s/g, '_')}`;
      await writeFile(join(uploadDir, fileName), Buffer.from(bytes));
      idProofUrl = `/uploads/${fileName}`;
    }

    await updateUser(id, {
      name: formData.get('name') as string,
      email: formData.get('email') as string,
      phone: formData.get('phone') as string,
      role: formData.get('role') as Role,
      active: formData.get('active') === 'true',
      outletId: (formData.get('outletId') as string) || null,
      employeeId: (formData.get('employeeId') as string) || null,
      homeBaseLat: formData.get('homeBaseLat') ? Number(formData.get('homeBaseLat')) : null,
      homeBaseLong: formData.get('homeBaseLong') ? Number(formData.get('homeBaseLong')) : null,
      joiningDate: formData.get('joiningDate') ? new Date(formData.get('joiningDate') as string) : null,
      profilePhotoUrl: profilePhotoUrl !== undefined ? profilePhotoUrl : undefined,
      idProofUrl: idProofUrl !== undefined ? idProofUrl : undefined,
      skillJobTypeIds: skillIds,
      scopedOutletIds: scopedOutletIds,
    });

    // Audit log
    const afterUser = await prisma.user.findUnique({ where: { id } });
    await createAuditLog({
      actorId: session.user.id,
      action: 'UserUpdated',
      targetType: 'User',
      targetId: id,
      before: sanitizeForAudit(beforeUser as any),
      after: sanitizeForAudit(afterUser as any),
    });

    revalidatePath('/users');
    revalidatePath(`/users/${id}`);
    return { success: true };
  } catch (error: any) {
    console.error('Error updating user:', error);
    if (error?.code === 'P2002') {
      return { success: false, error: 'A user with this email already exists. Please use a different email.' };
    }
    return { success: false, error: 'An unexpected error occurred while updating the user.' };
  }
}

export async function toggleUserActiveAction(id: string) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const beforeUser = await prisma.user.findUnique({ where: { id } });
    await toggleUserActive(id);
    const afterUser = await prisma.user.findUnique({ where: { id } });

    await createAuditLog({
      actorId: session.user.id,
      action: beforeUser?.active ? 'UserSuspended' : 'UserReactivated',
      targetType: 'User',
      targetId: id,
      before: { active: beforeUser?.active },
      after: { active: afterUser?.active },
    });

    revalidatePath('/users');
    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to toggle user status' };
  }
}

export async function resetUserPasswordAction(id: string, newPassword: string) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const bcrypt = await import('bcryptjs');
    const passwordHash = await bcrypt.hash(newPassword, 12);
    
    await prisma.user.update({
      where: { id },
      data: { passwordHash },
    });

    await createAuditLog({
      actorId: session.user.id,
      action: 'PasswordReset',
      targetType: 'User',
      targetId: id,
    });

    return { success: true };
  } catch (error) {
    console.error('Password reset error:', error);
    return { success: false, error: 'Failed to reset password' };
  }
}
