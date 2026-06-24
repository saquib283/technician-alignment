'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart3, TrendingUp, AlertTriangle, Loader2, Briefcase, Star, Clock, Users, CheckCircle2 } from 'lucide-react';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const STATE_COLORS: Record<string, string> = {
  Created: '#94a3b8', Assigned: '#60a5fa', EnRoute: '#38bdf8', OnSite: '#2dd4bf',
  InProgress: '#fbbf24', AwaitingConfirmation: '#a78bfa', Completed: '#34d399',
  QRIssued: '#818cf8', Onboarded: '#6ee7b7', AwaitingRating: '#f472b6',
};

const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#f43f5e'];

const METRIC_COLORS = {
  total: { bg: 'bg-blue-50', text: 'text-blue-500', border: 'border-blue-100' },
  completion: { bg: 'bg-emerald-50', text: 'text-emerald-500', border: 'border-emerald-100' },
  rating: { bg: 'bg-amber-50', text: 'text-amber-500', border: 'border-amber-100' },
  completed: { bg: 'bg-indigo-50', text: 'text-indigo-500', border: 'border-indigo-100' },
  unsatisfied: { bg: 'bg-rose-50', text: 'text-rose-500', border: 'border-rose-100' },
  turnaround: { bg: 'bg-cyan-50', text: 'text-cyan-500', border: 'border-cyan-100' },
  workforce: { bg: 'bg-violet-50', text: 'text-violet-500', border: 'border-violet-100' },
};

const MetricCard = ({ title, value, subText, icon: Icon, color, trendIcon: TrendIcon, delay }: any) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4, delay }}
    className={cn(
      "relative overflow-hidden rounded-lg bg-white p-5 shadow-sm border border-slate-200 transition-all hover:shadow-md"
    )}
  >
    <div className="flex items-center justify-between mb-3 relative z-10">
      <p className="text-[13px] font-medium text-slate-500 uppercase tracking-wide">{title}</p>
      <div className={cn("rounded-md p-2 border", color.bg, color.text, color.border)}>
        <Icon size={18} />
      </div>
    </div>
    <div className="relative z-10">
      <h3 className="text-2xl font-bold text-slate-800 tracking-tight">
        {value}
      </h3>
      {subText && (
        <div className={cn("mt-2 flex items-center gap-1.5 text-xs font-medium", color.text)}>
          {TrendIcon && <TrendIcon size={14} />}
          {subText}
        </div>
      )}
    </div>
  </motion.div>
);

export function OverviewTab({ stats, isLoading }: { stats: any, isLoading: boolean }) {
  const t = useTranslations('Reports');

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-slate-300 mb-3" />
        <p className="text-sm text-slate-500 font-medium animate-pulse">{t('compilingReports')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3">
        <div className="col-span-1">
          <MetricCard 
            title={t('totalJobs')} 
            value={stats?.totalJobs ?? 0} 
            subText={t('lifetimeActiveJobs')}
            icon={Briefcase} 
            color={METRIC_COLORS.total} 
            trendIcon={TrendingUp} 
            delay={0.1} 
          />
        </div>
        <div className="col-span-1">
          <MetricCard 
            title={t('completionRate')} 
            value={`${stats?.completionRate ?? 0}%`} 
            icon={BarChart3} 
            color={METRIC_COLORS.completion} 
            delay={0.2} 
          />
        </div>
        <div className="col-span-1">
          <MetricCard 
            title={t('avgRating')} 
            value={`${stats?.avgRating ?? 'N/A'}/5`} 
            icon={Star} 
            color={METRIC_COLORS.rating} 
            delay={0.3} 
          />
        </div>
        <div className="col-span-1">
          <MetricCard 
            title={t('unsatisfiedJobs')} 
            value={stats?.unsatisfiedJobs ?? 0} 
            subText={t('requiresAttention')}
            icon={AlertTriangle} 
            color={METRIC_COLORS.unsatisfied} 
            trendIcon={AlertTriangle} 
            delay={0.4} 
          />
        </div>
        <div className="col-span-1">
          <MetricCard 
            title={t('avgTurnaround')} 
            value={`${stats?.avgTurnaroundHours ?? 0}h`} 
            subText={t('fromCreationToCompletion')}
            icon={Clock} 
            color={METRIC_COLORS.turnaround} 
            trendIcon={TrendingUp} 
            delay={0.5} 
          />
        </div>
        <div className="col-span-1">
          <MetricCard 
            title={t('workforceSplit')} 
            value={`${stats?.internalCount ?? 0} / ${stats?.externalCount ?? 0}`} 
            subText={t('internalVsExternal')}
            icon={Users} 
            color={METRIC_COLORS.workforce} 
            delay={0.6} 
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="lg:col-span-1">
          <Card className="rounded-lg border-slate-200 shadow-sm overflow-hidden h-full bg-white">
            <CardHeader className="bg-transparent border-b border-slate-100 pb-3 pt-5">
              <CardTitle className="flex items-center gap-2 text-[15px] font-bold text-slate-700">
                <div className="text-slate-400"><BarChart3 size={16}/></div>
                {t('jobTypesBreakdown')}
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[280px] pt-4 px-2">
              {stats?.jobTypesBreakdown?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                  <PieChart>
                    <Pie
                      data={stats.jobTypesBreakdown}
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={90}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {stats.jobTypesBreakdown.map((entry: any, index: number) => (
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
                  <BarChart3 className="w-8 h-8" />
                  <p className="text-sm font-medium">{t('noData')}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="lg:col-span-2">
          <Card className="rounded-lg border-slate-200 shadow-sm overflow-hidden h-full bg-white">
            <CardHeader className="bg-transparent border-b border-slate-100 pb-3 pt-5">
              <CardTitle className="flex items-center gap-2 text-[15px] font-bold text-slate-700">
                <div className="text-slate-400"><BarChart3 size={16}/></div>
                {t('jobsByStatus')}
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[280px] pt-4 px-2">
              {stats?.byStateData?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                  <BarChart data={stats.byStateData} margin={{ top: 10, right: 20, left: -10, bottom: 30 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }} angle={-45} textAnchor="end" dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }} />
                    <Tooltip 
                      cursor={{ fill: '#f8fafc' }}
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)', fontSize: '13px' }} 
                    />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={40}>
                      {stats.byStateData.map((entry: any, index: number) => (
                        <rect key={index} fill={STATE_COLORS[entry.name] || '#cbd5e1'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-2">
                  <BarChart3 className="w-8 h-8" />
                  <p className="text-sm font-medium">{t('noJobData')}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 gap-6 mt-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <Card className="rounded-lg border-slate-200 shadow-sm overflow-hidden bg-white">
            <CardHeader className="bg-transparent border-b border-slate-100 pb-3 pt-5">
              <CardTitle className="flex items-center gap-2 text-[15px] font-bold text-slate-700">
                <div className="text-slate-400"><TrendingUp size={16}/></div>
                {t('jobsOverTime')} <span className="text-xs font-normal text-slate-400">{t('basedOnRange')}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[280px] pt-4 px-2">
              {stats?.trendData?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                  <AreaChart data={stats.trendData} margin={{ top: 10, right: 20, left: -10, bottom: 10 }}>
                    <defs>
                      <linearGradient id="colorJobsTrend" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#94a3b8" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }} interval={stats.trendData.length > 7 ? 4 : 0} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)', fontSize: '13px' }} 
                    />
                    <Area type="monotone" dataKey="jobs" stroke="#94a3b8" strokeWidth={2} fillOpacity={1} fill="url(#colorJobsTrend)" activeDot={{ r: 4, fill: '#64748b', stroke: '#fff', strokeWidth: 2 }} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-2">
                  <TrendingUp className="w-8 h-8" />
                  <p className="text-sm font-medium">{t('noTrendData')}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
        <Card className="rounded-lg border-slate-200 shadow-sm overflow-hidden mt-6 bg-white">
          <CardHeader className="bg-transparent border-b border-slate-100 pb-3 pt-5">
            <CardTitle className="flex items-center gap-2 text-[15px] font-bold text-slate-700">
              <div className="text-slate-400"><Users size={16}/></div>
              {t('techLeaderboard')}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50 hover:bg-slate-50/50 border-slate-100">
                  <TableHead className="font-medium text-slate-500 text-[11px] uppercase tracking-wider py-3 px-5">{t('technicianName')}</TableHead>
                  <TableHead className="font-medium text-slate-500 text-[11px] uppercase tracking-wider py-3">{t('jobsCompleted')}</TableHead>
                  <TableHead className="font-medium text-slate-500 text-[11px] uppercase tracking-wider py-3">{t('avgRating')}</TableHead>
                  <TableHead className="font-medium text-slate-500 text-[11px] uppercase tracking-wider py-3 text-end px-5">{t('unsatisfiedCount')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats?.techPerformance?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center text-slate-400 text-sm font-medium border-slate-100">
                      {t('noTechData')}
                    </TableCell>
                  </TableRow>
                )}
                {stats?.techPerformance?.map((tech: any, i: number) => (
                  <TableRow key={i} className="group hover:bg-slate-50/50 transition-colors border-slate-100">
                    <TableCell className="font-medium text-slate-800 py-3 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 font-bold text-xs shadow-sm">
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
                          {t('perfect')}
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
