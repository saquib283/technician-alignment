import { withApiHandler, apiResponse } from '@/lib/api-auth';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';

export const GET = withApiHandler(
  async ({ request, session }) => {
    const { searchParams } = new URL(request.url);
    const dateRange = searchParams.get('dateRange') || 'all';
    const outletId = searchParams.get('outletId') || 'all';
    const techId = searchParams.get('techId') || 'all';
    
    // Support custom dates if dateRange = "custom"
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const scopedIds = session.user.role === 'sub_admin' ? session.user.scopedOutletIds : undefined;
    
    const where: Prisma.InvoiceWhereInput = {};

    // 1. Outlet Filter (Invoices are linked to Jobs which are linked to Outlets)
    if (outletId !== 'all') {
      if (scopedIds?.length && !scopedIds.includes(outletId)) {
        return apiResponse({ error: 'Unauthorized outlet' }, 403);
      }
      where.job = { outletId };
    } else if (scopedIds?.length) {
      where.job = { outletId: { in: scopedIds } };
    }

    // 2. Date Filter
    const now = new Date();
    if (dateRange === 'today') {
      where.createdAt = { gte: new Date(now.setHours(0, 0, 0, 0)) };
    } else if (dateRange === 'this-week') {
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      startOfWeek.setHours(0, 0, 0, 0);
      where.createdAt = { gte: startOfWeek };
    } else if (dateRange === 'this-month') {
      where.createdAt = { gte: new Date(now.getFullYear(), now.getMonth(), 1) };
    } else if (dateRange === 'custom' && startDate && endDate) {
      where.createdAt = { gte: new Date(startDate), lte: new Date(endDate) };
    }

    // Total Invoiced Amount
    const invoices = await prisma.invoice.findMany({
      where,
      select: { amount: true, createdAt: true },
    });

    let totalRevenue = 0;
    const pendingRevenue = 0;
    
    invoices.forEach(inv => {
      const amt = inv.amount || 0;
      totalRevenue += amt;
      // Invoices currently don't have a status field in the schema
      // pendingRevenue += amt; 
    });

    // Expenses
    const expenseWhere: Prisma.ExpenseWhereInput = {};
    if (outletId !== 'all') {
      // Expenses are linked to jobs too
      expenseWhere.job = { outletId };
    } else if (scopedIds?.length) {
      expenseWhere.job = { outletId: { in: scopedIds } };
    }
    
    if (where.createdAt) {
      expenseWhere.createdAt = where.createdAt as Prisma.ExpenseWhereInput['createdAt'];
    }

    const expenses = await prisma.expense.findMany({
      where: expenseWhere,
      select: { amount: true, category: true },
    });

    let totalExpenses = 0;
    let materialExpenses = 0;
    let travelExpenses = 0;
    let otherExpenses = 0;

    expenses.forEach(exp => {
      totalExpenses += exp.amount;
      if (exp.category === 'Material') materialExpenses += exp.amount;
      else if (exp.category === 'Travel') travelExpenses += exp.amount;
      else otherExpenses += exp.amount;
    });

    // Trend Data
    let daysToTrack = 30;
    if (dateRange === 'this-week') daysToTrack = 7;
    else if (dateRange === 'today') daysToTrack = 1;
    
    const financialTrend: Record<string, { revenue: number, expenses: number }> = {};
    for (let i = daysToTrack - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      financialTrend[d.toISOString().split('T')[0]] = { revenue: 0, expenses: 0 };
    }
    
    invoices.forEach(inv => {
      const key = inv.createdAt.toISOString().split('T')[0];
      if (financialTrend[key]) financialTrend[key].revenue += (inv.amount || 0);
    });
    // For expenses, we need dates
    const detailedExpenses = await prisma.expense.findMany({ where: expenseWhere, select: { amount: true, createdAt: true } });
    detailedExpenses.forEach(exp => {
      const key = exp.createdAt.toISOString().split('T')[0];
      if (financialTrend[key]) financialTrend[key].expenses += exp.amount;
    });

    const trendData = Object.entries(financialTrend).map(([date, data]) => ({
      date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      revenue: data.revenue,
      expenses: data.expenses,
    }));

    return apiResponse({
      totalRevenue,
      pendingRevenue,
      totalExpenses,
      expenseBreakdown: { materialExpenses, travelExpenses, otherExpenses },
      trendData,
    });
  },
  {
    requireAuth: true,
    allowedRoles: ['admin', 'sub_admin', 'operations'],
  }
);
