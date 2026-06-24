'use server';

import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { createAuditLog } from '@/lib/audit';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

export async function updateInvoiceAction(invoiceId: string, formData: FormData) {
  const session = await auth();
  if (!session?.user) return { success: false, error: 'Unauthorized' };

  try {
    const existingInvoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
    });

    if (!existingInvoice) {
      return { success: false, error: 'Invoice not found' };
    }

    const isVendor = session.user.role === 'vendor';
    if (isVendor && existingInvoice.vendorId !== (session.user as any).vendorId) {
       return { success: false, error: 'Unauthorized' };
    }

    const file = formData.get('file') as File | null;
    const amountStr = formData.get('amount') as string | null;
    const amount = amountStr ? parseFloat(amountStr) : existingInvoice.amount;
    const description = formData.get('description') as string | null || existingInvoice.description;

    let fileUrl = existingInvoice.fileUrl;

    if (file && file.size > 0) {
      const uploadDir = join(process.cwd(), 'public', 'uploads', 'invoices');
      await mkdir(uploadDir, { recursive: true });

      const bytes = await file.arrayBuffer();
      const fileName = `${Date.now()}-${file.name.replace(/\s/g, '_')}`;
      await writeFile(join(uploadDir, fileName), Buffer.from(bytes));
      
      fileUrl = `/uploads/invoices/${fileName}`;
    }

    const updatedInvoice = await prisma.invoice.update({
      where: { id: invoiceId },
      data: {
        amount,
        description,
        fileUrl,
      },
    });

    await createAuditLog({
      actorId: session.user.id,
      action: 'InvoiceUpdated',
      targetType: 'Invoice',
      targetId: invoiceId,
      after: { amount, description, fileUrl },
    });

    revalidatePath(`/vendor/invoices`);
    return { success: true };
  } catch (error: any) {
    console.error('Error updating invoice:', error);
    return { success: false, error: 'Failed to update invoice' };
  }
}
