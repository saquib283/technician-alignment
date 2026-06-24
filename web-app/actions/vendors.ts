'use server';

import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { createAuditLog, sanitizeForAudit } from '@/lib/audit';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

export async function createVendorAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'outlet'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const data = {
      name: formData.get('name') as string,
      contactPerson: formData.get('contactPerson') as string || null,
      email: formData.get('email') as string || null,
      phone: formData.get('phone') as string || null,
      address: formData.get('address') as string || null,
      gstNumber: formData.get('gstNumber') as string || null,
      active: formData.get('active') === 'true',
      isGlobal: session.user.role !== 'outlet',
      createdById: session.user.id,
      outletId: session.user.role === 'outlet' ? session.user.outletId : null,
    };

    const newVendor = await prisma.vendor.create({
      data,
    });

    await createAuditLog({
      actorId: session.user.id,
      action: 'VendorCreated',
      targetType: 'Vendor',
      targetId: newVendor.id,
      after: sanitizeForAudit(newVendor as any),
    });

    revalidatePath('/vendors');
    return { success: true, vendorId: newVendor.id };
  } catch (error: any) {
    console.error('Error creating vendor:', error);
    return { success: false, error: 'Failed to create vendor.' };
  }
}

export async function updateVendorAction(id: string, formData: FormData) {
  const session = await auth();
  if (!session?.user) return { success: false, error: 'Unauthorized' };
  
  const isSelfUpdate = session.user.role === 'vendor' && session.user.vendorId === id;
  const isAdmin = ['admin', 'sub_admin'].includes(session.user.role);

  try {
    const beforeVendor = await prisma.vendor.findUnique({ where: { id } });
    if (!beforeVendor) return { success: false, error: 'Vendor not found' };

    const isOutletOwner = session.user.role === 'outlet' && beforeVendor.outletId === session.user.outletId && !beforeVendor.isGlobal;

    if (!isAdmin && !isSelfUpdate && !isOutletOwner) {
      return { success: false, error: 'Unauthorized' };
    }

    const data = {
      name: formData.get('name') as string,
      contactPerson: formData.get('contactPerson') as string || null,
      email: formData.get('email') as string || null,
      phone: formData.get('phone') as string || null,
      address: formData.get('address') as string || null,
      gstNumber: formData.get('gstNumber') as string || null,
      active: formData.get('active') === 'true',
    };

    const updatedVendor = await prisma.vendor.update({
      where: { id },
      data,
    });

    await createAuditLog({
      actorId: session.user.id,
      action: 'VendorUpdated',
      targetType: 'Vendor',
      targetId: id,
      before: sanitizeForAudit(beforeVendor as any),
      after: sanitizeForAudit(updatedVendor as any),
    });

    revalidatePath('/vendors');
    revalidatePath(`/vendors/${id}`);
    return { success: true };
  } catch (error: any) {
    console.error('Error updating vendor:', error);
    return { success: false, error: 'Failed to update vendor.' };
  }
}

export async function toggleVendorActiveAction(id: string) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'outlet'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const beforeVendor = await prisma.vendor.findUnique({ where: { id } });
    if (!beforeVendor) return { success: false, error: 'Vendor not found' };

    const isAdmin = ['admin', 'sub_admin'].includes(session.user.role);
    const isOutletOwner = session.user.role === 'outlet' && beforeVendor.outletId === session.user.outletId && !beforeVendor.isGlobal;

    if (!isAdmin && !isOutletOwner) {
      return { success: false, error: 'Unauthorized' };
    }

    const updatedVendor = await prisma.vendor.update({
      where: { id },
      data: { active: !beforeVendor.active },
    });

    await createAuditLog({
      actorId: session.user.id,
      action: beforeVendor.active ? 'VendorDeactivated' : 'VendorReactivated',
      targetType: 'Vendor',
      targetId: id,
      before: { active: beforeVendor.active },
      after: { active: updatedVendor.active },
    });

    revalidatePath('/vendors');
    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to toggle vendor status' };
  }
}

export async function uploadVendorDocumentAction(vendorId: string, formData: FormData) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'outlet'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const beforeVendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
    if (!beforeVendor) return { success: false, error: 'Vendor not found' };

    const isAdmin = ['admin', 'sub_admin'].includes(session.user.role);
    const isOutletOwner = session.user.role === 'outlet' && beforeVendor.outletId === session.user.outletId && !beforeVendor.isGlobal;

    if (!isAdmin && !isOutletOwner) {
      return { success: false, error: 'Unauthorized' };
    }
    const file = formData.get('file') as File | null;
    const docType = formData.get('docType') as string || 'Other';

    if (!file || file.size === 0) {
      return { success: false, error: 'No file provided' };
    }

    const uploadDir = join(process.cwd(), 'public', 'uploads', 'vendors');
    await mkdir(uploadDir, { recursive: true });

    const bytes = await file.arrayBuffer();
    const fileName = `${Date.now()}-${file.name.replace(/\s/g, '_')}`;
    await writeFile(join(uploadDir, fileName), Buffer.from(bytes));

    const fileUrl = `/uploads/vendors/${fileName}`;

    await prisma.vendorDocument.create({
      data: {
        vendorId,
        fileName: file.name,
        fileUrl,
        docType,
      },
    });

    await createAuditLog({
      actorId: session.user.id,
      action: 'VendorDocumentUploaded',
      targetType: 'VendorDocument',
      targetId: vendorId,
      after: { fileName: file.name, docType },
    });

    revalidatePath(`/vendors/${vendorId}`);
    return { success: true };
  } catch (error: any) {
    console.error('Error uploading vendor document:', error);
    return { success: false, error: 'Failed to upload document' };
  }
}

export async function deleteVendorDocumentAction(docId: string) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'outlet'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const doc = await prisma.vendorDocument.findUnique({ 
      where: { id: docId },
      include: { vendor: true }
    });
    if (!doc) return { success: false, error: 'Document not found' };

    const isAdmin = ['admin', 'sub_admin'].includes(session.user.role);
    const isOutletOwner = session.user.role === 'outlet' && doc.vendor.outletId === session.user.outletId && !doc.vendor.isGlobal;

    if (!isAdmin && !isOutletOwner) {
      return { success: false, error: 'Unauthorized' };
    }

    await prisma.vendorDocument.delete({ where: { id: docId } });

    await createAuditLog({
      actorId: session.user.id,
      action: 'VendorDocumentDeleted',
      targetType: 'VendorDocument',
      targetId: docId,
      before: { fileName: doc.fileName, docType: doc.docType },
    });

    revalidatePath(`/vendors/${doc.vendorId}`);
    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to delete document' };
  }
}
