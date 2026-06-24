'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, Receipt, CheckCircle, XCircle } from "lucide-react";
import { Button } from '@/components/ui/button';
import { getExpenses, approveExpense, rejectExpense } from './actions';
import { format } from 'date-fns';

export default function ExpensesAdminPage() {
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    const res = await getExpenses();
    if (res.success && res.expenses) setExpenses(res.expenses);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleApprove = async (id: string) => {
    // Hardcoding reviewerId for demo. In production, get from session.
    await approveExpense(id, "admin-reviewer-id");
    fetchData();
  };

  const handleReject = async (id: string) => {
    await rejectExpense(id, "admin-reviewer-id", "Rejected by admin");
    fetchData();
  };

  if (loading) {
    return <div className="flex h-[calc(100vh-80px)] items-center justify-center"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>;
  }

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      <div className="relative mb-6 pb-6 pt-4">
        <div className="absolute inset-0 bg-gradient-to-r from-brand-50 via-white to-transparent rounded-2xl -z-10 border border-brand-100/50 shadow-sm" />
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 py-4 px-6">
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex h-12 w-12 rounded-xl bg-white border border-brand-100 shadow-sm items-center justify-center text-brand-600 shrink-0">
              <Receipt size={24} />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-semibold text-slate-800 tracking-tight">Expense Management</h1>
              <p className="text-slate-500 text-sm md:text-base mt-1 font-normal max-w-2xl">
                Review and approve technician out-of-pocket expenses.
              </p>
            </div>
          </div>
        </div>
      </div>

      <Card className="shadow-md">
        <CardHeader>
          <CardTitle>Submitted Expenses</CardTitle>
          <CardDescription>All pending and historical expense reports.</CardDescription>
        </CardHeader>
        <CardContent>
          {expenses.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground flex flex-col items-center">
              <Receipt className="h-10 w-10 mb-2 opacity-20" />
              <p>No expenses found.</p>
            </div>
          ) : (
            <div className="rounded-md border overflow-hidden">
              <Table>
                <TableHeader className="bg-slate-50 dark:bg-slate-900">
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Technician</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expenses.map((expense) => (
                    <TableRow key={expense.id}>
                      <TableCell>{format(new Date(expense.createdAt), 'MMM d, yyyy')}</TableCell>
                      <TableCell className="font-medium">{expense.user?.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{expense.category}</Badge>
                      </TableCell>
                      <TableCell className="font-semibold text-emerald-600">
                        ${expense.amount.toFixed(2)}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate" title={expense.reason}>
                        {expense.reason}
                      </TableCell>
                      <TableCell>
                        {expense.status === 'Pending' && <Badge className="bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 border-0 shadow-none">Pending</Badge>}
                        {expense.status === 'Approved' && <Badge className="bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 border-0 shadow-none">Approved</Badge>}
                        {expense.status === 'Rejected' && <Badge className="bg-red-500/10 text-red-600 hover:bg-red-500/20 border-0 shadow-none">Rejected</Badge>}
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        {expense.status === 'Pending' && (
                          <>
                            <Button size="sm" variant="outline" className="text-emerald-600 border-emerald-200 hover:bg-emerald-50" onClick={() => handleApprove(expense.id)}>
                              <CheckCircle className="w-4 h-4 mr-1" /> Approve
                            </Button>
                            <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => handleReject(expense.id)}>
                              <XCircle className="w-4 h-4 mr-1" /> Reject
                            </Button>
                          </>
                        )}
                        {expense.proofUrl && (
                          <a href={expense.proofUrl} target="_blank" rel="noreferrer" className="text-sm text-blue-500 hover:underline inline-block ml-2">
                            View Receipt
                          </a>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
