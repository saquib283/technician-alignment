'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Clock, CheckCircle2, TrendingUp, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export function OperationsTab({ dateRange, outletId, techId, customDates }: any) {
  const { data, isLoading } = useQuery<any>({
    queryKey: ['reports-operations', dateRange, outletId, techId, customDates],
    queryFn: () => {
      let url = `/reports/operations?dateRange=${dateRange}&outletId=${outletId}&techId=${techId}`;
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
        <p className="text-sm text-slate-500 font-medium animate-pulse">Analyzing Operations Data...</p>
      </div>
    );
  }

  const { avgTurnaround, turnaroundBuckets, peakHoursData, totalJobs, completedJobsCount } = data || {};

  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-3 relative z-10">
            <p className="text-[13px] font-medium text-slate-500 uppercase tracking-wide">Avg Turnaround</p>
            <div className="rounded-md p-2 border bg-indigo-50 text-indigo-500 border-indigo-100"><Clock size={18} /></div>
          </div>
          <h3 className="text-2xl font-bold text-slate-800 tracking-tight">{avgTurnaround}h</h3>
          <p className="text-xs text-slate-400 mt-2">Creation to completion</p>
        </motion.div>
        
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-3 relative z-10">
            <p className="text-[13px] font-medium text-slate-500 uppercase tracking-wide">Under 24h</p>
            <div className="rounded-md p-2 border bg-emerald-50 text-emerald-500 border-emerald-100"><CheckCircle2 size={18} /></div>
          </div>
          <h3 className="text-2xl font-bold text-slate-800 tracking-tight">{turnaroundBuckets?.under24h || 0}</h3>
          <p className="text-xs text-slate-400 mt-2">SLA Met</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-3 relative z-10">
            <p className="text-[13px] font-medium text-slate-500 uppercase tracking-wide">24h - 48h</p>
            <div className="rounded-md p-2 border bg-amber-50 text-amber-500 border-amber-100"><TrendingUp size={18} /></div>
          </div>
          <h3 className="text-2xl font-bold text-slate-800 tracking-tight">{turnaroundBuckets?.under48h || 0}</h3>
          <p className="text-xs text-slate-400 mt-2">SLA At Risk</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-3 relative z-10">
            <p className="text-[13px] font-medium text-slate-500 uppercase tracking-wide">Over 48h</p>
            <div className="rounded-md p-2 border bg-rose-50 text-rose-500 border-rose-100"><AlertTriangle size={18} /></div>
          </div>
          <h3 className="text-2xl font-bold text-slate-800 tracking-tight">{turnaroundBuckets?.over48h || 0}</h3>
          <p className="text-xs text-slate-400 mt-2">SLA Breached</p>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="lg:col-span-2">
          <Card className="rounded-lg border-slate-200 shadow-sm overflow-hidden h-full bg-white">
            <CardHeader className="bg-transparent border-b border-slate-100 pb-3 pt-5">
              <CardTitle className="flex items-center gap-2 text-[15px] font-bold text-slate-700">
                <div className="text-slate-400"><Clock size={16}/></div>
                Peak Creation Hours
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[300px] pt-4 px-2">
              {peakHoursData?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                  <BarChart data={peakHoursData} margin={{ top: 10, right: 20, left: -10, bottom: 30 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="hour" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }} angle={-45} textAnchor="end" dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }} />
                    <Tooltip 
                      cursor={{ fill: '#f8fafc' }}
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)', fontSize: '13px' }} 
                    />
                    <Bar dataKey="jobs" fill="#818cf8" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-2">
                  <Clock className="w-8 h-8" />
                  <p className="text-sm font-medium">No Data Available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
