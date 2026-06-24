'use client';

import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { getTechnicianPayrollDetails } from '../actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Clock, Briefcase, Receipt, BadgeCheck } from 'lucide-react';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';

export default function TechnicianPayrollDetails() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const techId = params.techId as string;
  const startDateStr = searchParams.get('start') || new Date().toISOString();
  const endDateStr = searchParams.get('end') || new Date().toISOString();

  const [tech, setTech] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await getTechnicianPayrollDetails(techId, startDateStr, endDateStr);
        setTech(data);
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, [techId, startDateStr, endDateStr]);

  if (isLoading) {
    return <div className="p-8 text-center">Loading details...</div>;
  }

  if (!tech) {
    return <div className="p-8 text-center text-red-500">Technician not found</div>;
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">{tech.name} - Payroll Details</h1>
          <p className="text-muted-foreground mt-1">
            Pay Period: {format(new Date(startDateStr), 'MMM d, yyyy')} - {format(new Date(endDateStr), 'MMM d, yyyy')}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Attendance Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Punches</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{tech.punches.length}</div>
            <p className="text-xs text-muted-foreground">recorded in this period</p>
          </CardContent>
        </Card>

        {/* Jobs Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Job Timesheets</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{tech.jobTimeEntries.length}</div>
            <p className="text-xs text-muted-foreground">jobs actively worked on</p>
          </CardContent>
        </Card>

        {/* Expenses Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Reimbursable Expenses</CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              ${tech.expenses.reduce((s: number, e: any) => s + e.amount, 0)}
            </div>
            <p className="text-xs text-muted-foreground">{tech.expenses.length} approved expenses</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Punches Table */}
        <Card>
          <CardHeader>
            <CardTitle>Attendance Log</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[400px] overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Punch In</TableHead>
                    <TableHead>Punch Out</TableHead>
                    <TableHead>Duration</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tech.punches.map((p: any) => {
                    const diffMs = p.punchOutAt ? new Date(p.punchOutAt).getTime() - new Date(p.punchInAt).getTime() : 0;
                    const hrs = diffMs / (1000 * 60 * 60);
                    return (
                      <TableRow key={p.id}>
                        <TableCell>{format(new Date(p.punchInAt), 'MMM d')}</TableCell>
                        <TableCell>{format(new Date(p.punchInAt), 'p')}</TableCell>
                        <TableCell>{p.punchOutAt ? format(new Date(p.punchOutAt), 'p') : 'Active'}</TableCell>
                        <TableCell className="font-medium">{p.punchOutAt ? `${hrs.toFixed(1)}h` : '-'}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Jobs Table */}
        <Card>
          <CardHeader>
            <CardTitle>Job Time Entries</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[400px] overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Job</TableHead>
                    <TableHead>Time Range</TableHead>
                    <TableHead>Duration</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tech.jobTimeEntries.map((j: any) => {
                    const diffMs = j.endTime ? new Date(j.endTime).getTime() - new Date(j.startTime).getTime() : 0;
                    const hrs = j.durationMins ? (j.durationMins / 60).toFixed(1) : (diffMs / (1000 * 60 * 60)).toFixed(1);
                    return (
                      <TableRow key={j.id}>
                        <TableCell>{format(new Date(j.startTime), 'MMM d')}</TableCell>
                        <TableCell className="truncate max-w-[150px]">{j.job?.title || 'Unknown Job'}</TableCell>
                        <TableCell>
                          {format(new Date(j.startTime), 'p')} - {j.endTime ? format(new Date(j.endTime), 'p') : '?'}
                        </TableCell>
                        <TableCell className="font-medium">{hrs}h</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

    </div>
  );
}
