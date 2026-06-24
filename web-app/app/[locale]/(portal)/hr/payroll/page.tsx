'use client';

import { useState, useEffect, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { getPayrollSummary } from './actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Download, Calculator, Search } from 'lucide-react';
import Link from 'next/link';
import { format, subDays } from 'date-fns';

export default function PayrollDashboard() {
  const t = useTranslations();
  const [data, setData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [startDate, setStartDate] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [search, setSearch] = useState('');

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await getPayrollSummary(
        new Date(startDate).toISOString(),
        new Date(endDate).toISOString()
      );
      setData(res);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredData = data.filter(d => d.name.toLowerCase().includes(search.toLowerCase()) || d.email.toLowerCase().includes(search.toLowerCase()));

  const exportCSV = () => {
    const headers = ['Name', 'Email', 'Base Salary', 'Hourly Rate', 'Attendance (Hrs)', 'Job (Hrs)', 'Expenses', 'Total Payout'];
    const rows = filteredData.map(d => [
      d.name,
      d.email,
      d.baseSalary,
      d.hourlyRate,
      d.attendanceHours,
      d.jobHours,
      d.totalExpenses,
      d.totalPayout
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `payroll_export_${startDate}_${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Payroll & Attendance</h1>
          <p className="text-muted-foreground mt-1">Review timesheets, expenses, and compute salaries.</p>
        </div>
        <Button onClick={exportCSV} variant="outline" className="gap-2">
          <Download className="w-4 h-4" /> Export CSV
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pay Period & Filters</CardTitle>
          <CardDescription>Select a date range to aggregate hours and expenses.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 items-end flex-wrap">
            <div className="grid gap-2 w-full md:w-auto flex-1">
              <label className="text-sm font-medium">Start Date</label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="grid gap-2 w-full md:w-auto flex-1">
              <label className="text-sm font-medium">End Date</label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
            <div className="grid gap-2 w-full md:w-auto flex-1 md:col-span-2 relative">
              <label className="text-sm font-medium">Search Technician</label>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search name or email..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
            </div>
            <Button onClick={loadData} className="gap-2">
              <Calculator className="w-4 h-4" /> Recalculate
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Technician</TableHead>
              <TableHead className="text-right">Base / Hourly</TableHead>
              <TableHead className="text-right">Attendance Hrs</TableHead>
              <TableHead className="text-right">Job Hrs</TableHead>
              <TableHead className="text-right">Approved Expenses</TableHead>
              <TableHead className="text-right font-bold text-primary">Est. Payout</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">Loading payroll data...</TableCell>
              </TableRow>
            ) : filteredData.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">No records found for this period.</TableCell>
              </TableRow>
            ) : (
              filteredData.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>
                    <div className="font-medium">{d.name}</div>
                    <div className="text-xs text-muted-foreground">{d.email}</div>
                  </TableCell>
                  <TableCell className="text-right">
                    ${d.baseSalary} / ${d.hourlyRate}/hr
                  </TableCell>
                  <TableCell className="text-right">
                    {d.attendanceHours}h
                    <div className="text-xs text-muted-foreground">{d.punchCount} punches</div>
                  </TableCell>
                  <TableCell className="text-right">
                    {d.jobHours}h
                    <div className="text-xs text-muted-foreground">{d.jobEntryCount} jobs</div>
                  </TableCell>
                  <TableCell className="text-right text-orange-600 font-medium">
                    ${d.totalExpenses}
                  </TableCell>
                  <TableCell className="text-right font-bold text-primary text-lg">
                    ${d.totalPayout}
                  </TableCell>
                  <TableCell className="text-right">
                    <Link href={`/hr/payroll/${d.id}?start=${startDate}&end=${endDate}`}>
                      <Button variant="ghost" size="sm">Details</Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
