'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { join } from 'path';
import { mkdir, writeFile } from 'fs/promises';

async function generateContractNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `AMC-${year}-`;
  
  const lastContract = await prisma.aMCContract.findFirst({
    where: { contractNumber: { startsWith: prefix } },
    orderBy: { contractNumber: 'desc' },
    select: { contractNumber: true },
  });

  let nextNum = 1;
  if (lastContract) {
    const lastNum = parseInt(lastContract.contractNumber.replace(prefix, ''), 10);
    if (!isNaN(lastNum)) nextNum = lastNum + 1;
  }

  return `${prefix}${String(nextNum).padStart(4, '0')}`;
}

export async function createAmcContract(data: {
  outletId: string;
  vendorId?: string | null;
  contractName?: string;
  startDate: string;
  endDate: string;
  contractValue?: number | null;
  totalServices: number;
  terms?: string;
  notes?: string;
}) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'outlet'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const contractNumber = await generateContractNumber();

    const amc = await prisma.aMCContract.create({
      data: {
        contractNumber,
        contractName: data.contractName || null,
        outlets: {
          connect: { id: data.outletId }
        },
        vendorId: data.vendorId || null,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        contractValue: data.contractValue || null,
        totalServices: data.totalServices,
        terms: data.terms || null,
        notes: data.notes || null,
        status: 'Active',
        usedServices: 0,
        isGlobal: session.user.role !== 'outlet',
        createdById: session.user.id,
      },
    });

    await createAuditLog({
      actorId: session.user.id,
      action: 'AMCContractCreated',
      targetType: 'AMCContract',
      targetId: amc.id,
      after: { contractNumber, outletId: data.outletId, vendorId: data.vendorId, totalServices: data.totalServices },
    });

    revalidatePath('/amc');
    return { success: true, contractId: amc.id };
  } catch (error) {
    console.error('Create AMC Contract Error:', error);
    return { success: false, error: 'Failed to create AMC contract' };
  }
}

export async function updateAmcContract(id: string, data: {
  contractName?: string;
  vendorId?: string | null;
  startDate?: string;
  endDate?: string;
  contractValue?: number | null;
  totalServices?: number;
  terms?: string;
  notes?: string;
}) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'outlet'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const before = await prisma.aMCContract.findUnique({ 
      where: { id },
      include: { outlets: true }
    });
    if (!before) return { success: false, error: 'Contract not found' };

    const isAdmin = ['admin', 'sub_admin'].includes(session.user.role);
    const isOutletOwner = session.user.role === 'outlet' && before.createdById === session.user.id && !before.isGlobal;

    if (!isAdmin && !isOutletOwner) {
      return { success: false, error: 'Unauthorized' };
    }

    const updateData: any = {};
    if (data.contractName !== undefined) updateData.contractName = data.contractName;
    if (data.vendorId !== undefined) updateData.vendorId = data.vendorId || null;
    if (data.startDate) updateData.startDate = new Date(data.startDate);
    if (data.endDate) updateData.endDate = new Date(data.endDate);
    if (data.contractValue !== undefined) updateData.contractValue = data.contractValue;
    if (data.totalServices !== undefined) updateData.totalServices = data.totalServices;
    if (data.terms !== undefined) updateData.terms = data.terms;
    if (data.notes !== undefined) updateData.notes = data.notes;

    await prisma.aMCContract.update({
      where: { id },
      data: updateData,
    });

    await createAuditLog({
      actorId: session.user.id,
      action: 'AMCContractUpdated',
      targetType: 'AMCContract',
      targetId: id,
      before: { contractName: before.contractName, totalServices: before.totalServices },
      after: updateData,
    });

    revalidatePath('/amc');
    revalidatePath(`/amc/${id}`);
    return { success: true };
  } catch (error) {
    console.error('Update AMC Contract Error:', error);
    return { success: false, error: 'Failed to update AMC contract' };
  }
}

export async function suspendAmcContract(id: string) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'outlet'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const before = await prisma.aMCContract.findUnique({ where: { id } });
    if (!before) return { success: false, error: 'Contract not found' };

    const isAdmin = ['admin', 'sub_admin'].includes(session.user.role);
    const isOutletOwner = session.user.role === 'outlet' && before.createdById === session.user.id && !before.isGlobal;

    if (!isAdmin && !isOutletOwner) {
      return { success: false, error: 'Unauthorized' };
    }
    await prisma.aMCContract.update({
      where: { id },
      data: { status: 'Suspended' },
    });

    await createAuditLog({
      actorId: session.user.id,
      action: 'AMCContractSuspended',
      targetType: 'AMCContract',
      targetId: id,
    });

    revalidatePath('/amc');
    revalidatePath(`/amc/${id}`);
    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to suspend contract' };
  }
}

export async function cancelAmcContract(id: string) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'outlet'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const before = await prisma.aMCContract.findUnique({ where: { id } });
    if (!before) return { success: false, error: 'Contract not found' };

    const isAdmin = ['admin', 'sub_admin'].includes(session.user.role);
    const isOutletOwner = session.user.role === 'outlet' && before.createdById === session.user.id && !before.isGlobal;

    if (!isAdmin && !isOutletOwner) {
      return { success: false, error: 'Unauthorized' };
    }
    await prisma.aMCContract.update({
      where: { id },
      data: { status: 'Cancelled' },
    });

    await createAuditLog({
      actorId: session.user.id,
      action: 'AMCContractCancelled',
      targetType: 'AMCContract',
      targetId: id,
    });

    revalidatePath('/amc');
    revalidatePath(`/amc/${id}`);
    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to cancel contract' };
  }
}

export async function reactivateAmcContract(id: string) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'outlet'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const before = await prisma.aMCContract.findUnique({ where: { id } });
    if (!before) return { success: false, error: 'Contract not found' };

    const isAdmin = ['admin', 'sub_admin'].includes(session.user.role);
    const isOutletOwner = session.user.role === 'outlet' && before.createdById === session.user.id && !before.isGlobal;

    if (!isAdmin && !isOutletOwner) {
      return { success: false, error: 'Unauthorized' };
    }
    await prisma.aMCContract.update({
      where: { id },
      data: { status: 'Active' },
    });

    await createAuditLog({
      actorId: session.user.id,
      action: 'AMCContractReactivated',
      targetType: 'AMCContract',
      targetId: id,
    });

    revalidatePath('/amc');
    revalidatePath(`/amc/${id}`);
    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to reactivate contract' };
  }
}

export async function deleteAmcContract(id: string) {
  const session = await auth();
  if (!session?.user || !['admin'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    await prisma.aMCContract.delete({
      where: { id },
    });

    await createAuditLog({
      actorId: session.user.id,
      action: 'AMCContractDeleted',
      targetType: 'AMCContract',
      targetId: id,
    });

    revalidatePath('/amc');
    return { success: true };
  } catch (error) {
    console.error('Delete AMC Contract Error:', error);
    return { success: false, error: 'Failed to delete AMC contract' };
  }
}

export async function uploadAmcDocumentAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'outlet'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const file = formData.get('file') as File | null;

    if (!file || file.size === 0) {
      return { success: false, error: 'No file provided' };
    }

    const uploadDir = join(process.cwd(), 'public', 'uploads', 'amc');
    await mkdir(uploadDir, { recursive: true });

    const bytes = await file.arrayBuffer();
    const fileName = `${Date.now()}-${file.name.replace(/\s/g, '_')}`;
    await writeFile(join(uploadDir, fileName), Buffer.from(bytes));

    const fileUrl = `/uploads/amc/${fileName}`;

    return { success: true, url: fileUrl };
  } catch (error: any) {
    console.error('Error uploading amc document:', error);
    return { success: false, error: 'Failed to upload document' };
  }
}

export async function addDocumentToAmcContract(contractId: string, formData: FormData) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'operations', 'outlet'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const file = formData.get('file') as File | null;

    if (!file || file.size === 0) {
      return { success: false, error: 'No file provided' };
    }

    const uploadDir = join(process.cwd(), 'public', 'uploads', 'amc');
    await mkdir(uploadDir, { recursive: true });

    const bytes = await file.arrayBuffer();
    const fileName = `${Date.now()}-${file.name.replace(/\s/g, '_')}`;
    await writeFile(join(uploadDir, fileName), Buffer.from(bytes));

    const fileUrl = `/uploads/amc/${fileName}`;

    const amc = await prisma.aMCContract.findUnique({ where: { id: contractId }});
    if (!amc) return { success: false, error: 'Contract not found' };

    await prisma.aMCContract.update({
      where: { id: contractId },
      data: {
        documentUrls: {
          push: fileUrl
        }
      }
    });

    await createAuditLog({
      actorId: session.user.id,
      action: 'AMCContractDocumentAdded',
      targetType: 'AMCContract',
      targetId: contractId,
      after: { fileUrl },
    });

    revalidatePath(`/amc/${contractId}`);
    return { success: true, url: fileUrl };
  } catch (error: any) {
    console.error('Error uploading amc document:', error);
    return { success: false, error: 'Failed to upload document' };
  }
}

export async function deleteDocumentFromAmcContract(contractId: string, fileUrl: string) {
  const session = await auth();
  if (!session?.user || !['admin', 'sub_admin', 'operations'].includes(session.user.role)) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const amc = await prisma.aMCContract.findUnique({ where: { id: contractId }});
    if (!amc) return { success: false, error: 'Contract not found' };

    const newDocumentUrls = amc.documentUrls.filter((url: string) => url !== fileUrl);

    await prisma.aMCContract.update({
      where: { id: contractId },
      data: {
        documentUrls: newDocumentUrls
      }
    });

    await createAuditLog({
      actorId: session.user.id,
      action: 'AMCContractDocumentDeleted',
      targetType: 'AMCContract',
      targetId: contractId,
      before: { fileUrl },
    });

    revalidatePath(`/amc/${contractId}`);
    return { success: true };
  } catch (error: any) {
    console.error('Error deleting amc document:', error);
    return { success: false, error: 'Failed to delete document' };
  }
}
