'use server';

import { auth } from '@/lib/auth';
import { createJobType, updateJobType } from '@/lib/db/job-types';
import { Role } from '@prisma/client';
import { revalidatePath } from 'next/cache';

export async function createJobTypeAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    await createJobType({
      name: formData.get('name') as string,
      description: formData.get('description') as string,
    });

    revalidatePath('/job-types');
    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to create job type' };
  }
}

export async function updateJobTypeAction(id: string, formData: FormData) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    await updateJobType(id, {
      name: formData.get('name') as string,
      description: formData.get('description') as string,
    });

    revalidatePath('/job-types');
    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to update job type' };
  }
}
