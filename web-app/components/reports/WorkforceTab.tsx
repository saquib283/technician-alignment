'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Users, Star, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function WorkforceTab({ dateRange, outletId, techId, customDates }: any) {
  const { data, isLoading } = useQuery<any>({
    queryKey: ['reports-workforce', dateRange, outletId, techId, customDates],
    queryFn: () => {
      let url = `/reports/workforce?dateRange=${dateRange}&outletId=${outletId}&techId=${techId}`;
      if (dateRange === 'custom' && customDates?.from && customDates?.to) {
        url += `&startDate=${customDates.from.toISOString()}&endDate=${customDates.to.toISOString()}`;
      }
      return api.get(url);
    },
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-slate-300 mb-3" />
        <p className="text-sm text-slate-500 font-medium animate-pulse">Loading Workforce Stats...</p>
      </div>
    );
  }

  const { totalTechs, avgTechRating, techPerformance } = data || {};

  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-3 relative z-10">
            <p className="text-[13px] font-medium text-slate-500 uppercase tracking-wide">Internal Techs</p>
            <div className="rounded-md p-2 border bg-blue-50 text-blue-500 border-blue-100"><Users size={18} /></div>
          </div>
          <h3 className="text-2xl font-bold text-slate-800 tracking-tight">{totalTechs || 0}</h3>
        </motion.div>
        
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-3 relative z-10">
            <p className="text-[13px] font-medium text-slate-500 uppercase tracking-wide">Avg Rating</p>
            <div className="rounded-md p-2 border bg-amber-50 text-amber-500 border-amber-100"><Star size={18} /></div>
          </div>
          <h3 className="text-2xl font-bold text-slate-800 tracking-tight">{avgTechRating || '0.0'}/5</h3>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <Card className="rounded-lg border-slate-200 shadow-sm overflow-hidden mt-6 bg-white">
          <CardHeader className="bg-transparent border-b border-slate-100 pb-3 pt-5">
            <CardTitle className="flex items-center gap-2 text-[15px] font-bold text-slate-700">
              <div className="text-slate-400"><Users size={16}/></div>
              Detailed Performance
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50 hover:bg-slate-50/50 border-slate-100">
                  <TableHead className="font-medium text-slate-500 text-xs uppercase tracking-wider py-3 px-5">Technician Name</TableHead>
                  <TableHead className="font-medium text-slate-500 text-xs uppercase tracking-wider py-3">Jobs Completed</TableHead>
                  <TableHead className="font-medium text-slate-500 text-xs uppercase tracking-wider py-3">Avg Rating</TableHead>
                  <TableHead className="font-medium text-slate-500 text-xs uppercase tracking-wider py-3 text-end px-5">Unsatisfied Count</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {techPerformance?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center text-slate-400 text-sm font-medium border-slate-100">
                      No Data Available
                    </TableCell>
                  </TableRow>
                )}
                {techPerformance?.map((tech: any, i: number) => (
                  <TableRow key={i} className="group hover:bg-slate-50/50 transition-colors border-slate-100">
                    <TableCell className="font-medium text-slate-800 py-3 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-md bg-slate-100 flex items-center justify-center text-slate-600 font-bold text-xs border border-slate-200 shadow-sm">
                          {tech.name.charAt(0)}
                        </div>
                        <span className="text-sm font-semibold">{tech.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="inline-flex items-center justify-center text-slate-600 text-sm font-semibold">
                        {tech.completedJobs}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 font-semibold text-amber-500 text-sm">
                        <Star size={14} className="fill-amber-500" />
                        {tech.avgRating}
                      </div>
                    </TableCell>
                    <TableCell className="text-end px-5">
                      {tech.unsatisfiedCount > 0 ? (
                        <div className="inline-flex items-center gap-1 font-semibold text-rose-500 text-sm bg-rose-50 px-2 py-0.5 rounded-md border border-rose-100">
                          <AlertTriangle size={14} />
                          {tech.unsatisfiedCount}
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1 font-semibold text-emerald-500 text-sm bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                          <CheckCircle2 size={14} />
                          Perfect
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
