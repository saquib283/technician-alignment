'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Filter, BarChart3, TrendingUp, AlertTriangle, Loader2, Calendar, Store, User, Briefcase, CheckCircle2, Star, Clock, Users } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { DateRange } from 'react-day-picker';
import { OverviewTab } from '@/components/reports/OverviewTab';
import { OperationsTab } from '@/components/reports/OperationsTab';
import { FinancialTab } from '@/components/reports/FinancialTab';
import { AmcTab } from '@/components/reports/AmcTab';
import { WorkforceTab } from '@/components/reports/WorkforceTab';
import { DatePickerWithRange } from '@/components/ui/date-range-picker';

export default function ReportsPage() {
  const t = useTranslations('Reports');
  const [dateRange, setDateRange] = useState('this-month');
  const [customDates, setCustomDates] = useState<DateRange | undefined>(undefined);
  const [outletId, setOutletId] = useState('all');
  const [techId, setTechId] = useState('all');
  const [activeTab, setActiveTab] = useState('overview');

  const { data: stats, isLoading } = useQuery<any>({
    queryKey: ['reports', dateRange, outletId, techId, customDates],
    queryFn: () => {
      let url = `/reports?dateRange=${dateRange}&outletId=${outletId}&techId=${techId}`;
      if (dateRange === 'custom' && customDates?.from && customDates?.to) {
        url += `&startDate=${customDates.from.toISOString()}&endDate=${customDates.to.toISOString()}`;
      }
      return api.get(url);
    },
  });

  const exportCsv = () => {
    if (!stats?.techPerformance?.length) { toast.error(t('noDataToExport')); return; }
    const headers = [t('technicianName'), t('jobsCompleted'), t('avgRating'), t('unsatisfiedCount')];
    const rows = [headers.join(',')];
    stats.techPerformance.forEach((t: any) => {
      rows.push([`"${t.name}"`, t.completedJobs, t.avgRating, t.unsatisfiedCount].join(','));
    });

    // Add summary
    rows.push('');
    rows.push(t('summary'));
    rows.push(`${t('totalJobs')},${stats.totalJobs}`);
    rows.push(`${t('completedJobs')},${stats.completedJobs}`);
    rows.push(`${t('completionRate')},${stats.completionRate}%`);
    rows.push(`${t('averageRating')},${stats.avgRating}`);
    rows.push(`${t('unsatisfiedJobs')},${stats.unsatisfiedJobs}`);
    rows.push(`Turnaround Time,${stats.avgTurnaroundHours}h`);
    rows.push(`Internal Jobs,${stats.internalCount}`);
    rows.push(`External Jobs,${stats.externalCount}`);

    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `reports_${new Date().toISOString().split('T')[0]}.csv`;
    a.click(); URL.revokeObjectURL(url);
    toast.success(t('reportExported'));
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      className="space-y-6 max-w-7xl mx-auto pb-12"
    >
      <div className="relative mb-6 pb-6 pt-4">
        <div className="absolute inset-0 bg-gradient-to-r from-brand-50 via-white to-transparent rounded-2xl -z-10 border border-brand-100/50 shadow-sm" />
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 py-4 px-6">
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex h-12 w-12 rounded-xl bg-white border border-brand-100 shadow-sm items-center justify-center text-brand-600 shrink-0">
              <BarChart3 size={24} />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-semibold text-slate-800 tracking-tight">{t('reportsAnalytics')}</h1>
              <p className="text-slate-500 text-sm md:text-base mt-1 font-normal max-w-2xl">
                {t('reportsDesc')}
              </p>
            </div>
          </div>
          <Button 
            onClick={exportCsv}
            variant="outline"
            className="gap-2 bg-white text-slate-700 border-slate-200 hover:bg-slate-50 shadow-sm rounded-lg px-5 h-10 font-medium shrink-0"
          >
            <Download size={16} /> {t('exportCsvReport')}
          </Button>
        </div>
      </div>

      <div className="bg-white/80 backdrop-blur-md shadow-sm p-4 rounded-xl border border-slate-100 flex flex-wrap gap-4 items-end sticky top-4 z-20">
        <div className="flex items-center gap-2 me-2 mb-1.5 bg-slate-50 px-3 py-1.5 rounded-md text-slate-500">
          <Filter size={16} />
          <span className="text-[13px] font-semibold uppercase tracking-wide">{t('filters')}</span>
        </div>
        
        <div className="w-[180px]">
          <label className="text-xs font-medium text-slate-500 mb-1.5 block px-1">{t('dateRange')}</label>
          <Select value={dateRange} onValueChange={(v) => {
            setDateRange(v || 'all');
            if (v !== 'custom') setCustomDates(undefined);
          }}>
            <SelectTrigger className="bg-white border-slate-200 h-9 rounded-lg shadow-sm text-sm">
              <SelectValue placeholder={t('dateRange')} />
            </SelectTrigger>
            <SelectContent className="rounded-lg border-slate-200 shadow-md">
              <SelectItem value="today" className="text-sm">
                <div className="flex items-center gap-2"><Calendar className="w-3.5 h-3.5 text-slate-400" /> {t('today')}</div>
              </SelectItem>
              <SelectItem value="this-week" className="text-sm">
                <div className="flex items-center gap-2"><Calendar className="w-3.5 h-3.5 text-slate-400" /> {t('thisWeek')}</div>
              </SelectItem>
              <SelectItem value="this-month" className="text-sm">
                <div className="flex items-center gap-2"><Calendar className="w-3.5 h-3.5 text-slate-400" /> {t('thisMonth')}</div>
              </SelectItem>
              <SelectItem value="all" className="text-sm">
                <div className="flex items-center gap-2"><Calendar className="w-3.5 h-3.5 text-slate-400" /> {t('allTime')}</div>
              </SelectItem>
              <SelectItem value="custom" className="text-sm">
                <div className="flex items-center gap-2"><Calendar className="w-3.5 h-3.5 text-brand-600" /> Custom Range</div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {dateRange === 'custom' && (
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1.5 block px-1">Select Dates</label>
            <DatePickerWithRange date={customDates} setDate={setCustomDates} />
          </div>
        )}

        <div className="w-[180px]">
          <label className="text-xs font-medium text-slate-500 mb-1.5 block px-1">{t('allOutlets')}</label>
          <Select value={outletId} onValueChange={(v) => setOutletId(v || 'all')}>
            <SelectTrigger className="bg-white border-slate-200 h-9 rounded-lg shadow-sm text-sm">
              <SelectValue placeholder={t('allOutlets')} />
            </SelectTrigger>
            <SelectContent className="rounded-lg border-slate-200 shadow-md">
              <SelectItem value="all" className="text-sm">
                <div className="flex items-center gap-2"><Store className="w-3.5 h-3.5 text-slate-400" /> {t('allOutlets')}</div>
              </SelectItem>
              {stats?.outlets?.map((o: any) => (
                <SelectItem key={o.id} value={o.id} className="text-sm">
                  <div className="flex items-center gap-2"><Store className="w-3.5 h-3.5 text-slate-400" /> {o.name}</div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="w-[180px]">
          <label className="text-xs font-medium text-slate-500 mb-1.5 block px-1">{t('allTechs')}</label>
          <Select value={techId} onValueChange={(v) => setTechId(v || 'all')}>
            <SelectTrigger className="bg-white border-slate-200 h-9 rounded-lg shadow-sm text-sm">
              <SelectValue placeholder={t('allTechs')} />
            </SelectTrigger>
            <SelectContent className="rounded-lg border-slate-200 shadow-md">
              <SelectItem value="all" className="text-sm">
                <div className="flex items-center gap-2"><User className="w-3.5 h-3.5 text-slate-400" /> {t('allTechs')}</div>
              </SelectItem>
              {stats?.techList?.map((t: any) => (
                <SelectItem key={t.id} value={t.id} className="text-sm">
                  <div className="flex items-center gap-2"><User className="w-3.5 h-3.5 text-slate-400" /> {t.name}</div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex gap-2 mb-6 bg-slate-50 p-1.5 rounded-lg overflow-x-auto border border-slate-200 sticky top-24 z-10 shadow-sm mt-6">
        {['overview', 'operations', 'financial', 'amc', 'workforce'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex items-center gap-2.5 px-6 py-2.5 text-sm font-semibold rounded-md transition-all whitespace-nowrap capitalize ${
              activeTab === tab
                ? 'bg-white text-brand-700 shadow-sm border border-slate-200'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="min-h-[600px]">
        {activeTab === 'overview' && <OverviewTab stats={stats} isLoading={isLoading} />}
        {activeTab === 'operations' && <OperationsTab dateRange={dateRange} outletId={outletId} techId={techId} customDates={customDates} />}
        {activeTab === 'financial' && <FinancialTab dateRange={dateRange} outletId={outletId} techId={techId} customDates={customDates} />}
        {activeTab === 'amc' && <AmcTab dateRange={dateRange} outletId={outletId} customDates={customDates} />}
        {activeTab === 'workforce' && <WorkforceTab dateRange={dateRange} outletId={outletId} techId={techId} customDates={customDates} />}
      </div>
    </motion.div>
  );
}
