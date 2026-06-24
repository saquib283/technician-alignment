'use server';

import { advanceExternalJobState, completeExternalTaskItem, getExternalJobByToken, skipExternalTaskItem } from '@/lib/db/external';
import { translateTextBatch } from '@/lib/ai/translator';
import { translateToEnglishAction } from '@/actions/ai';
import { JobState } from '@prisma/client';
import { revalidatePath } from 'next/cache';

export async function getExternalJobAction(token: string) {
  try {
    const record = await getExternalJobByToken(token);
    if (!record) {
      return { success: false, error: 'Invalid token' };
    }
    return { success: true, record };
  } catch (error) {
    return { success: false, error: 'Failed to retrieve job' };
  }
}

export async function updateExternalJobStateAction(
  token: string, 
  newState: JobState, 
  otp?: string,
  completionData?: { type: 'Partial' | 'Incomplete'; notes: string; mediaBase64?: string }
) {
  try {
    const jobData = await getExternalJobByToken(token);
    await advanceExternalJobState(token, newState, otp, completionData);
    
    if (jobData?.job) {
      if (newState === 'AwaitingConfirmation' && jobData.job.happyCode && jobData.job.unhappyCode && jobData.job.outletId) {
        import('@/lib/notifications/triggers').then(({ onCodesGenerated }) => {
          onCodesGenerated(jobData.job.id, jobData.job.outletId, jobData.job.happyCode!, jobData.job.unhappyCode!).catch(() => {});
        }).catch(() => {});
      }

      import('@/lib/ticket-sync').then(({ syncJobStateChange }) => {
        syncJobStateChange(jobData.job.id, jobData.job.state, newState, jobData.job.createdBy).catch(() => {});
      }).catch(() => {});
      
      if (newState === 'Completed') {
        import('@/lib/ticket-sync').then(({ syncJobCompletion }) => {
          syncJobCompletion(jobData.job.id, otp === jobData.job.happyCode ? 'satisfied' : 'unsatisfied', 5).catch(() => {});
        }).catch(() => {});
      }
    }
    
    revalidatePath(`/vendor-portal/${token}`);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error?.message || 'Failed to update job state' };
  }
}

export async function resendExternalOtpAction(token: string) {
  try {
    const record = await getExternalJobByToken(token);
    if (!record) return { success: false, error: 'Invalid token' };
    
    const { prisma } = await import('@/lib/prisma');
    
    // Generate new OTP codes
    const happyCode = Math.floor(1000 + Math.random() * 9000).toString();
    const unhappyCode = Math.floor(1000 + Math.random() * 9000).toString();
    const otpExpiresAt = new Date(Date.now() + 24 * 3600000);
    
    await prisma.job.update({
      where: { id: record.jobId },
      data: {
        happyCode,
        unhappyCode,
        otpExpiresAt,
      }
    });

    if (record.job.outletId) {
      const { onCodesGenerated } = await import('@/lib/notifications/triggers');
      await onCodesGenerated(record.job.id, record.job.outletId, happyCode, unhappyCode);
    }
    
    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to resend OTP' };
  }
}

export async function submitExternalTaskItemAction(
  token: string, 
  taskItemId: string, 
  notes?: string, 
  mediaBase64?: string
) {
  try {
    const jobData = await getExternalJobByToken(token);
    await completeExternalTaskItem(token, taskItemId, notes, mediaBase64);
    
    if (jobData?.job) {
      const task = jobData.job.tasks.find((t: any) => t.id === taskItemId);
      if (task) {
        import('@/lib/ticket-sync').then(({ syncTaskCompletion }) => {
          syncTaskCompletion(jobData.job.id, task.title, notes).catch(() => {});
        }).catch(() => {});
      }
    }
    
    revalidatePath(`/vendor-portal/${token}`);
    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to complete task item' };
  }
}

export async function skipExternalTaskItemAction(
  token: string, 
  taskItemId: string, 
  notes: string, 
  mediaBase64: string,
  englishNotes?: string | null
) {
  try {
    const finalEnglishNotes = englishNotes || await translateToEnglishAction(notes);
    const jobData = await getExternalJobByToken(token);
    await skipExternalTaskItem(token, taskItemId, finalEnglishNotes, mediaBase64);
    
    if (jobData?.job) {
      const task = jobData.job.tasks.find((t: any) => t.id === taskItemId);
      if (task) {
        import('@/lib/ticket-sync').then(({ syncTaskCompletion }) => {
          // You might want a different sync function for skip, but reusing syncTaskCompletion with notes works for now.
          syncTaskCompletion(jobData.job.id, task.title, `SKIPPED: ${finalEnglishNotes}`).catch(() => {});
        }).catch(() => {});
      }
    }
    
    revalidatePath(`/vendor-portal/${token}`);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error?.message || 'Failed to skip task item' };
  }
}

export async function uploadExternalInvoiceAction(token: string, formData: FormData) {
  try {
    const record = await getExternalJobByToken(token);
    if (!record) return { success: false, error: 'Invalid token' };

    const file = formData.get('file') as File;
    const amount = formData.get('amount') as string;
    const description = formData.get('description') as string;
    const type = formData.get('type') as string || 'MaterialInvoice';

    if (!file || !amount || parseFloat(amount) <= 0) {
      return { success: false, error: 'Valid amount and file are required' };
    }

    const { mkdir, writeFile } = await import('fs/promises');
    const { join } = await import('path');
    
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadDir = join(process.cwd(), 'public', 'uploads', 'invoices');
    await mkdir(uploadDir, { recursive: true });

    const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    await writeFile(join(uploadDir, fileName), buffer);
    const fileUrl = `/uploads/invoices/${fileName}`;

    const { prisma } = await import('@/lib/prisma');
    
    // Create the invoice
    await prisma.invoice.create({
      data: {
        jobId: record.jobId,
        uploaderId: record.job.technicianId || record.job.createdBy,
        vendorId: record.job.vendorId,
        amcContractId: record.job.amcContractId,
        fileUrl,
        type: type as any,
        amount: parseFloat(amount),
        description: description || 'Vendor uploaded invoice',
      }
    });

    import('@/lib/ticket-sync').then(({ syncTechnicianUpdate }) => {
      syncTechnicianUpdate(record.jobId, 'Invoice Uploaded', `Vendor uploaded a ${type} invoice for amount ${amount}. Description: ${description}`, [file]).catch(() => {});
    }).catch(() => {});

    revalidatePath(`/vendor-portal/${token}`);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error?.message || 'Failed to upload invoice' };
  }
}

export async function recordExternalPaymentAction(token: string, formData: FormData) {
  try {
    const record = await getExternalJobByToken(token);
    if (!record) return { success: false, error: 'Invalid token' };

    const amount = parseFloat(formData.get('amount') as string);
    const paymentMethod = formData.get('paymentMethod') as string;
    const paidBy = formData.get('paidBy') as string;
    const referenceNumber = formData.get('referenceNumber') as string;
    const remarks = formData.get('remarks') as string;

    if (!amount || amount <= 0) return { success: false, error: 'Valid amount is required' };
    if (!paymentMethod) return { success: false, error: 'Payment method is required' };

    const { prisma } = await import('@/lib/prisma');

    await prisma.$transaction(async (tx) => {
      await tx.payment.create({
        data: {
          jobId: record.jobId,
          amount,
          paymentMethod,
          paidBy: paidBy || undefined,
          referenceNumber: referenceNumber || undefined,
          remarks: remarks || undefined,
        }
      });
      
      // If payment is recorded, log it as an event
      const techName = record.job.externalTechnician?.name || 'External Technician';
      await tx.jobEvent.create({
        data: {
          jobId: record.jobId,
          actorId: record.job.createdBy,
          eventType: 'PaymentRecorded',
          details: { amount, paymentMethod, recordedBy: techName },
        }
      });
    });

    import('@/lib/ticket-sync').then(({ syncTechnicianUpdate }) => {
      syncTechnicianUpdate(record.jobId, 'Payment Recorded', `Recorded payment of ${amount} via ${paymentMethod}. Remarks: ${remarks || 'None'}`, []).catch(() => {});
    }).catch(() => {});

    revalidatePath(`/vendor-portal/${token}`);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error?.message || 'Failed to record payment' };
  }
}

export async function translateExternalJobDetailsAction(
  contentToTranslate: Record<string, string>,
  targetLanguage: string
) {
  try {
    const translated = await translateTextBatch(contentToTranslate, targetLanguage);
    return { success: true, translated };
  } catch (error: any) {
    console.error('Action Translation Error:', error);
    return { success: false, error: 'Translation failed' };
  }
}
