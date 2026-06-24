'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, DollarSign, Wallet, Receipt, CreditCard } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export function FinancialTab({ dateRange, outletId, techId, customDates }: any) {
  const { data, isLoading } = useQuery<any>({
    queryKey: ['reports-financial', dateRange, outletId, techId, customDates],
    queryFn: () => {
      let url = `/reports/financial?dateRange=${dateRange}&outletId=${outletId}&techId=${techId}`;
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
        <p className="text-sm text-slate-500 font-medium animate-pulse">Aggregating Financials...</p>
      </div>
    );
  }

  const { totalRevenue, pendingRevenue, totalExpenses, expenseBreakdown, trendData } = data || {};

  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-3 relative z-10">
            <p className="text-[13px] font-medium text-slate-500 uppercase tracking-wide">Total Revenue</p>
            <div className="rounded-md p-2 border bg-emerald-50 text-emerald-500 border-emerald-100"><DollarSign size={18} /></div>
          </div>
          <h3 className="text-2xl font-bold text-slate-800 tracking-tight">${totalRevenue?.toFixed(2) || '0.00'}</h3>
        </motion.div>
        
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-3 relative z-10">
            <p className="text-[13px] font-medium text-slate-500 uppercase tracking-wide">Pending Payments</p>
            <div className="rounded-md p-2 border bg-amber-50 text-amber-500 border-amber-100"><Receipt size={18} /></div>
          </div>
          <h3 className="text-2xl font-bold text-slate-800 tracking-tight">${pendingRevenue?.toFixed(2) || '0.00'}</h3>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-3 relative z-10">
            <p className="text-[13px] font-medium text-slate-500 uppercase tracking-wide">Total Expenses</p>
            <div className="rounded-md p-2 border bg-rose-50 text-rose-500 border-rose-100"><CreditCard size={18} /></div>
          </div>
          <h3 className="text-2xl font-bold text-slate-800 tracking-tight">${totalExpenses?.toFixed(2) || '0.00'}</h3>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-3 relative z-10">
            <p className="text-[13px] font-medium text-slate-500 uppercase tracking-wide">Net Profit</p>
            <div className="rounded-md p-2 border bg-indigo-50 text-indigo-500 border-indigo-100"><Wallet size={18} /></div>
          </div>
          <h3 className="text-2xl font-bold text-slate-800 tracking-tight">${((totalRevenue || 0) - (totalExpenses || 0)).toFixed(2)}</h3>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="lg:col-span-2">
          <Card className="rounded-lg border-slate-200 shadow-sm overflow-hidden h-full bg-white">
            <CardHeader className="bg-transparent border-b border-slate-100 pb-3 pt-5">
              <CardTitle className="flex items-center gap-2 text-[15px] font-bold text-slate-700">
                <div className="text-slate-400"><DollarSign size={16}/></div>
                Revenue vs Expenses Over Time
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[350px] pt-4 px-2">
              {trendData?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                  <AreaChart data={trendData} margin={{ top: 10, right: 20, left: 10, bottom: 10 }}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }} interval={trendData.length > 7 ? 4 : 0} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)', fontSize: '13px' }} 
                    />
                    <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
                    <Area type="monotone" dataKey="expenses" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#colorExpenses)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-2">
                  <DollarSign className="w-8 h-8" />
                  <p className="text-sm font-medium">No Trend Data Available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
