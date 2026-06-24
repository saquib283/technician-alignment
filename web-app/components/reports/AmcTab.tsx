'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, FileText, CheckCircle2, AlertTriangle, TrendingUp } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#f43f5e'];

export function AmcTab({ dateRange, outletId, customDates }: any) {
  const { data, isLoading } = useQuery<any>({
    queryKey: ['reports-amc', dateRange, outletId, customDates],
    queryFn: () => {
      let url = `/reports/amc?dateRange=${dateRange}&outletId=${outletId}`;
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
        <p className="text-sm text-slate-500 font-medium animate-pulse">Checking Contracts...</p>
      </div>
    );
  }

  const { totalAmcs, activeAmcs, expiredAmcs, utilizationRate, vendorDistribution } = data || {};

  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-3 relative z-10">
            <p className="text-[13px] font-medium text-slate-500 uppercase tracking-wide">Total Contracts</p>
            <div className="rounded-md p-2 border bg-blue-50 text-blue-500 border-blue-100"><FileText size={18} /></div>
          </div>
          <h3 className="text-2xl font-bold text-slate-800 tracking-tight">{totalAmcs || 0}</h3>
        </motion.div>
        
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-3 relative z-10">
            <p className="text-[13px] font-medium text-slate-500 uppercase tracking-wide">Active AMCs</p>
            <div className="rounded-md p-2 border bg-emerald-50 text-emerald-500 border-emerald-100"><CheckCircle2 size={18} /></div>
          </div>
          <h3 className="text-2xl font-bold text-slate-800 tracking-tight">{activeAmcs || 0}</h3>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-3 relative z-10">
            <p className="text-[13px] font-medium text-slate-500 uppercase tracking-wide">Expired</p>
            <div className="rounded-md p-2 border bg-rose-50 text-rose-500 border-rose-100"><AlertTriangle size={18} /></div>
          </div>
          <h3 className="text-2xl font-bold text-slate-800 tracking-tight">{expiredAmcs || 0}</h3>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-3 relative z-10">
            <p className="text-[13px] font-medium text-slate-500 uppercase tracking-wide">Utilization</p>
            <div className="rounded-md p-2 border bg-amber-50 text-amber-500 border-amber-100"><TrendingUp size={18} /></div>
          </div>
          <h3 className="text-2xl font-bold text-slate-800 tracking-tight">{utilizationRate || 0}%</h3>
          <p className="text-xs text-slate-400 mt-2">Services consumed</p>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <Card className="rounded-lg border-slate-200 shadow-sm overflow-hidden h-full bg-white">
            <CardHeader className="bg-transparent border-b border-slate-100 pb-3 pt-5">
              <CardTitle className="flex items-center gap-2 text-[15px] font-bold text-slate-700">
                <div className="text-slate-400"><FileText size={16}/></div>
                Vendor Distribution
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[300px] pt-4 px-2">
              {vendorDistribution?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                  <PieChart>
                    <Pie
                      data={vendorDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={90}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {vendorDistribution.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)', fontSize: '13px' }} 
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-2">
                  <FileText className="w-8 h-8" />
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
