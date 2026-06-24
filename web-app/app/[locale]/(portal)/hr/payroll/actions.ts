'use server';

import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function getPayrollSummary(startDateStr: string, endDateStr: string) {
  const sessionReq = await auth();
  const session = sessionReq?.user;
  if (!session || (session.role !== 'hr' && session.role !== 'admin' && session.role !== 'sub_admin')) {
    throw new Error('Unauthorized');
  }

  const startDate = new Date(startDateStr);
  const endDate = new Date(endDateStr);

  const technicians = await prisma.user.findMany({
    where: {
      role: 'internal_technician',
      active: true,
    },
    select: {
      id: true,
      name: true,
      email: true,
      hourlyRate: true,
      monthlyBaseSalary: true,
      payPeriod: true,
      punches: {
        where: {
          punchInAt: { gte: startDate, lte: endDate },
        },
      },
      jobTimeEntries: {
        where: {
          startTime: { gte: startDate, lte: endDate },
        },
      },
      expenses: {
        where: {
          createdAt: { gte: startDate, lte: endDate },
          status: 'Approved',
        },
      },
    },
  });

  const payrollData = technicians.map((tech) => {
    // 1. Calculate Attendance Hours
    let attendanceMinutes = 0;
    tech.punches.forEach((punch) => {
      if (punch.punchOutAt) {
        const diffMs = punch.punchOutAt.getTime() - punch.punchInAt.getTime();
        attendanceMinutes += Math.max(0, diffMs / (1000 * 60));
      }
    });
    const attendanceHours = attendanceMinutes / 60;

    // 2. Calculate Job Hours
    let jobMinutes = 0;
    tech.jobTimeEntries.forEach((entry) => {
      if (entry.durationMins) {
        jobMinutes += entry.durationMins;
      } else if (entry.endTime) {
        const diffMs = entry.endTime.getTime() - entry.startTime.getTime();
        jobMinutes += Math.max(0, diffMs / (1000 * 60));
      }
    });
    const jobHours = jobMinutes / 60;

    // 3. Calculate Expenses
    const totalExpenses = tech.expenses.reduce((sum, exp) => sum + exp.amount, 0);

    // 4. Compute Payout
    // This is a simple generic formula: Base Salary + (Hourly Rate * Job Hours) + Expenses
    // Depending on business logic, hourly rate could apply to attendance instead. 
    // We'll use Attendance Hours for Hourly compensation here.
    const base = tech.monthlyBaseSalary || 0;
    const hourly = tech.hourlyRate || 0;
    
    // Example formula: if monthly base exists, use it. Else use hourly * attendance.
    const earnedWages = base > 0 ? base : (attendanceHours * hourly);
    const totalPayout = earnedWages + totalExpenses;

    return {
      id: tech.id,
      name: tech.name,
      email: tech.email,
      baseSalary: base,
      hourlyRate: hourly,
      attendanceHours: Number(attendanceHours.toFixed(2)),
      jobHours: Number(jobHours.toFixed(2)),
      totalExpenses: Number(totalExpenses.toFixed(2)),
      earnedWages: Number(earnedWages.toFixed(2)),
      totalPayout: Number(totalPayout.toFixed(2)),
      punchCount: tech.punches.length,
      jobEntryCount: tech.jobTimeEntries.length,
    };
  });

  return payrollData;
}

export async function getTechnicianPayrollDetails(techId: string, startDateStr: string, endDateStr: string) {
  const sessionReq = await auth();
  const session = sessionReq?.user;
  if (!session || (session.role !== 'hr' && session.role !== 'admin' && session.role !== 'sub_admin')) {
    throw new Error('Unauthorized');
  }

  const startDate = new Date(startDateStr);
  const endDate = new Date(endDateStr);

  const tech = await prisma.user.findUnique({
    where: { id: techId },
    select: {
      id: true,
      name: true,
      email: true,
      hourlyRate: true,
      monthlyBaseSalary: true,
      punches: {
        where: { punchInAt: { gte: startDate, lte: endDate } },
        orderBy: { punchInAt: 'desc' },
      },
      jobTimeEntries: {
        where: { startTime: { gte: startDate, lte: endDate } },
        include: { job: { select: { description: true } } },
        orderBy: { startTime: 'desc' },
      },
      expenses: {
        where: { createdAt: { gte: startDate, lte: endDate }, status: 'Approved' },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!tech) throw new Error('Technician not found');

  return tech;
}
