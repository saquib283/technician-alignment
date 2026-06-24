'use server';

import { Prisma } from '@prisma/client';

import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { createAuditLog } from '@/lib/audit';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

export async function uploadInvoiceAction(jobId: string, formData: FormData) {
  const session = await auth();
  if (!session?.user) return { success: false, error: 'Unauthorized' };

  try {
    const file = formData.get('file') as File | null;
    const type = formData.get('type') as string || 'Other';
    const amountStr = formData.get('amount') as string | null;
    const amount = amountStr ? parseFloat(amountStr) : null;
    const vendorId = formData.get('vendorId') as string | null;
    const amcContractId = formData.get('amcContractId') as string | null;
    const description = formData.get('description') as string | null;

    if (!file || file.size === 0) {
      return { success: false, error: 'No file provided' };
    }

    const uploadDir = join(process.cwd(), 'public', 'uploads', 'invoices');
    await mkdir(uploadDir, { recursive: true });

    const bytes = await file.arrayBuffer();
    const fileName = `${Date.now()}-${file.name.replace(/\s/g, '_')}`;
    await writeFile(join(uploadDir, fileName), Buffer.from(bytes));
    
    const fileUrl = `/uploads/invoices/${fileName}`;

    const isVendor = session.user.role === 'vendor';

    const data: Prisma.InvoiceUncheckedCreateInput = {
      jobId,
      uploaderId: isVendor ? undefined : session.user.id,
      vendorId: isVendor ? (session.user as any).vendorId : (vendorId || undefined),
      amcContractId: amcContractId || undefined,
      fileUrl,
      type: type as any,
      amount: amount || undefined,
      description: description || undefined,
    };

    const invoice = await prisma.invoice.create({ data });

    await createAuditLog({
      actorId: session.user.id,
      action: 'InvoiceUploaded',
      targetType: 'Invoice',
      targetId: invoice.id,
      after: { jobId, type, fileUrl, amount },
    });

    revalidatePath(`/jobs/${jobId}`);
    return { success: true };
  } catch (error: any) {
    console.error('Error uploading invoice:', error);
    return { success: false, error: 'Failed to upload invoice' };
  }
}

export async function uploadPaymentDocumentAction(paymentId: string, formData: FormData) {
  const session = await auth();
  if (!session?.user) return { success: false, error: 'Unauthorized' };

  try {
    const file = formData.get('file') as File | null;
    if (!file || file.size === 0) {
      return { success: false, error: 'No file provided' };
    }

    const uploadDir = join(process.cwd(), 'public', 'uploads', 'payments');
    await mkdir(uploadDir, { recursive: true });

    const bytes = await file.arrayBuffer();
    const fileName = `${Date.now()}-${file.name.replace(/\s/g, '_')}`;
    await writeFile(join(uploadDir, fileName), Buffer.from(bytes));

    const fileUrl = `/uploads/payments/${fileName}`;

    await prisma.paymentDocument.create({
      data: {
        paymentId,
        fileName: file.name,
        fileUrl,
      },
    });

    return { success: true };
  } catch (error: any) {
    console.error('Error uploading payment document:', error);
    return { success: false, error: 'Failed to upload payment document' };
  }
}
