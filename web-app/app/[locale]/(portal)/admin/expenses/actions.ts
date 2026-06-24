'use server';

import { prisma as db } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { ExpenseStatus } from '@prisma/client';

export async function getExpenses() {
  try {
    const expenses = await db.expense.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, employeeId: true } },
        job: { select: { description: true, id: true } }
      }
    });
    return { success: true, expenses };
  } catch (error: any) {
    console.error('Error fetching expenses:', error);
    return { success: false, error: error.message };
  }
}

export async function approveExpense(expenseId: string, reviewerId: string, reviewNotes?: string) {
  try {
    await db.expense.update({
      where: { id: expenseId },
      data: {
        status: ExpenseStatus.Approved,
        reviewedBy: reviewerId,
        reviewNotes
      }
    });
    revalidatePath('/admin/expenses');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function rejectExpense(expenseId: string, reviewerId: string, reviewNotes?: string) {
  try {
    await db.expense.update({
      where: { id: expenseId },
      data: {
        status: ExpenseStatus.Rejected,
        reviewedBy: reviewerId,
        reviewNotes
      }
    });
    revalidatePath('/admin/expenses');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
