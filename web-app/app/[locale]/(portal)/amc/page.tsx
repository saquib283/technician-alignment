'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Plus, FileText, CalendarDays, Filter, Building2, ChevronRight, CheckCircle2, AlertCircle, LayoutGrid, List } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useTranslations } from 'next-intl';
import { CreateAmcModal } from '@/components/amc/create-modal';
import { format } from 'date-fns';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Link } from '@/i18n/routing';

export default function AmcPage() {
  const t = useTranslations('AMC');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  const { data: response, isLoading } = useQuery<any>({
    queryKey: ['amc', statusFilter],
    queryFn: () => api.get(`/amc${statusFilter ? `?status=${statusFilter}` : ''}`),
  });

  const amcs = Array.isArray(response) ? response : [];
  const statuses = ['', 'Active', 'Expired', 'Suspended', 'Cancelled'];

  return (
    <div className="space-y-10 animate-fade-in max-w-7xl mx-auto pb-12">
      {/* Header Section */}
      <div className="relative mb-8 pb-6 pt-4">
        <div className="absolute inset-0 bg-gradient-to-r from-brand-50 via-white to-transparent rounded-2xl -z-10 border border-brand-100/50 shadow-sm" />
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 py-4 px-6">
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex h-12 w-12 rounded-xl bg-white border border-brand-100 shadow-sm items-center justify-center text-brand-600 shrink-0">
              <FileText size={24} />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-semibold text-slate-800 tracking-tight">{t('title')}</h1>
              <p className="text-slate-500 text-sm md:text-base mt-1 font-normal max-w-2xl">
                {t('description')}
              </p>
            </div>
          </div>
          <Button 
            onClick={() => setIsModalOpen(true)}
            className="gap-2 bg-brand-600 hover:bg-brand-700 shadow-sm transition-all h-10 px-5 rounded-lg font-medium text-sm cursor-pointer border border-transparent shrink-0 text-white"
          >
            <Plus size={16} /> {t('createContract')}
          </Button>
        </div>
      </div>

      {/* Modern Status Filter & View Toggle */}
      <div className="flex flex-wrap sm:flex-nowrap justify-between gap-4">
        <div className="flex gap-2 flex-wrap bg-slate-50 p-1.5 rounded-lg border border-slate-200 w-fit">
          {statuses.map((s) => (
            <button
              key={s || 'all'}
              onClick={() => setStatusFilter(s)}
              className={`px-5 py-2 text-sm font-semibold rounded-lg transition-all ${
                statusFilter === s
                  ? 'bg-white text-brand-700 shadow-sm border border-slate-200/50'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'
              }`}
            >
              {s || 'All Contracts'}
            </button>
          ))}
        </div>

        <div className="flex bg-slate-50 p-1.5 rounded-lg border border-slate-200 w-fit h-fit shrink-0">
          <button 
            onClick={() => setViewMode('table')} 
            className={`p-2 rounded-lg transition-all ${viewMode === 'table' ? 'bg-white shadow-sm text-brand-600 border border-slate-200/50' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'}`}
            title="Table View"
          >
            <List size={18} />
          </button>
          <button 
            onClick={() => setViewMode('cards')} 
            className={`p-2 rounded-lg transition-all ${viewMode === 'cards' ? 'bg-white shadow-sm text-brand-600 border border-slate-200/50' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'}`}
            title="Card View"
          >
            <LayoutGrid size={18} />
          </button>
        </div>
      </div>

      {/* Content Area */}
      {viewMode === 'table' ? (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200/60">
              <tr>
                <th className="text-left px-6 py-4 font-bold text-slate-500 text-[11px] uppercase tracking-widest">Contract</th>
                <th className="text-left px-6 py-4 font-bold text-slate-500 text-[11px] uppercase tracking-widest">Status</th>
                <th className="text-left px-6 py-4 font-bold text-slate-500 text-[11px] uppercase tracking-widest">Vendor</th>
                <th className="text-left px-6 py-4 font-bold text-slate-500 text-[11px] uppercase tracking-widest">Duration</th>
                <th className="text-left px-6 py-4 font-bold text-slate-500 text-[11px] uppercase tracking-widest">Utilization</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {amcs.map((amc: any) => {
                const isExpired = new Date(amc.endDate) < new Date();
                const progress = Math.min(100, Math.round((amc.usedServices / amc.totalServices) * 100));
                const remaining = amc.totalServices - amc.usedServices;
                const isActive = amc.status === 'Active' && !isExpired;

                return (
                  <tr key={amc.id} className="hover:bg-brand-50/30 transition-colors group">
                    <td className="px-6 py-4">
                      <Link href={`/amc/${amc.id}`} className="font-bold text-slate-900 group-hover:text-brand-600 transition-colors block">
                        {amc.contractName || amc.vendor?.name || 'AMC Contract'}
                      </Link>
                      <p className="font-mono text-[10px] font-bold text-slate-400 tracking-wider mt-1">{amc.contractNumber}</p>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant="outline" className={`px-2.5 py-0.5 rounded-md text-xs font-semibold border flex w-fit items-center gap-1.5 transition-colors ${
                        isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        amc.status === 'Suspended' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                        amc.status === 'Expired' ? 'bg-red-50 text-red-700 border-red-200' :
                        'bg-slate-50 text-slate-600 border-slate-200'
                      }`}>
                        {isActive && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />}
                        {amc.status === 'Suspended' && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />}
                        {amc.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-slate-600 font-medium">{amc.vendor?.name || '—'}</span>
                    </td>
                    <td className="px-6 py-4 text-slate-500 font-medium">
                      {format(new Date(amc.startDate), 'MMM d, yy')} <span className="text-slate-300 mx-1">—</span> {format(new Date(amc.endDate), 'MMM d, yy')}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="relative h-2 w-24 bg-slate-200/60 rounded-full overflow-hidden">
                          <div className={`absolute top-0 left-0 h-full rounded-full ${
                            remaining <= 0 ? 'bg-red-500' : remaining <= 2 ? 'bg-amber-500' : 'bg-brand-500'
                          }`} style={{ width: `${progress}%` }} />
                        </div>
                        <span className={`text-xs font-bold ${remaining <= 0 ? 'text-red-500' : remaining <= 2 ? 'text-amber-600' : 'text-slate-500'}`}>
                          {amc.usedServices}/{amc.totalServices}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {amcs.length === 0 && (
            <div className="py-20 text-center text-slate-500 font-medium">No AMC contracts found.</div>
          )}
        </div>
      ) : (
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {amcs.map((amc: any) => {
          const isExpired = new Date(amc.endDate) < new Date();
          const progress = Math.min(100, Math.round((amc.usedServices / amc.totalServices) * 100));
          const remaining = amc.totalServices - amc.usedServices;
          const isActive = amc.status === 'Active' && !isExpired;

          return (
            <Link href={`/amc/${amc.id}`} key={amc.id} className="group">
              <div className="relative h-full flex flex-col bg-white border border-slate-200 rounded-lg overflow-hidden hover:shadow-md transition-all duration-300">
                {/* Top Accent Line */}
                <div className={`absolute top-0 inset-x-0 h-1.5 transition-colors duration-300 ${
                  isActive ? 'bg-gradient-to-r from-brand-500 to-emerald-400' :
                  amc.status === 'Suspended' ? 'bg-amber-400' : 
                  amc.status === 'Expired' ? 'bg-red-400' : 'bg-slate-300'
                }`} />
                
                <div className="p-7 flex-1 flex flex-col">
                  {/* Card Header */}
                  <div className="flex justify-between items-start mb-4">
                    <p className="font-mono text-[11px] font-bold text-slate-400 tracking-wider bg-slate-50 px-2 py-0.5 rounded border border-slate-100">{amc.contractNumber}</p>
                    <Badge variant="outline" className={`px-2.5 py-0.5 rounded-md text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                      isActive ? 'bg-emerald-50/80 text-emerald-700 border-emerald-200 group-hover:bg-emerald-100' :
                      amc.status === 'Suspended' ? 'bg-amber-50/80 text-amber-700 border-amber-200 group-hover:bg-amber-100' :
                      amc.status === 'Expired' ? 'bg-red-50/80 text-red-700 border-red-200 group-hover:bg-red-100' :
                      'bg-slate-50/80 text-slate-600 border-slate-200 group-hover:bg-slate-100'
                    }`}>
                      {isActive && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />}
                      {amc.status === 'Suspended' && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />}
                      {amc.status}
                    </Badge>
                  </div>

                  {/* Title Area */}
                  <div className="flex items-start gap-4 mb-5">
                    <div className="p-3 bg-slate-50 rounded-lg text-slate-400 transition-all duration-300 shadow-sm border border-slate-100 shrink-0">
                      <FileText size={20} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold font-heading text-lg text-slate-900 leading-tight truncate group-hover:text-brand-700 transition-colors">
                        {amc.contractName || amc.vendor?.name || 'AMC Contract'}
                      </h3>
                      <p className="text-sm font-medium text-slate-500 truncate mt-1">
                        {amc.isGlobal ? (
                          <span className="flex items-center gap-1.5 text-brand-600"><span className="w-1.5 h-1.5 rounded-full bg-brand-500 inline-block"></span> Global Contract</span>
                        ) : amc.outlets?.length > 0 ? (
                          amc.outlets.length === 1 ? amc.outlets[0].name : `${amc.outlets.length} Outlets`
                        ) : 'No Outlets Assigned'}
                      </p>
                    </div>
                  </div>

                  {/* Details Area */}
                  <div className="space-y-3 mt-auto">
                    {amc.vendor && (
                      <div className="flex items-center gap-2.5 text-sm text-slate-600 group-hover:text-slate-800 transition-colors">
                        <Building2 size={16} className="text-slate-400 shrink-0" />
                        <span className="truncate">{amc.vendor.name}</span>
                      </div>
                    )}
                    
                    <div className="flex items-center gap-2.5 text-sm text-slate-600 group-hover:text-slate-800 transition-colors">
                      <CalendarDays size={16} className="text-slate-400 shrink-0" />
                      <span className="font-medium">
                        {format(new Date(amc.startDate), 'MMM d, yy')} <span className="text-slate-300 mx-1">—</span> {format(new Date(amc.endDate), 'MMM d, yy')}
                      </span>
                    </div>

                    <div className="bg-slate-50 rounded-lg p-4 mt-6 border border-slate-100 group-hover:bg-white group-hover:border-brand-100 transition-colors relative overflow-hidden">
                      <div className="flex justify-between text-xs font-bold uppercase tracking-wider mb-2 z-10 relative">
                        <span className="text-slate-500">Utilization</span>
                        <span className={remaining <= 0 ? 'text-red-500' : remaining <= 2 ? 'text-amber-600' : 'text-brand-600'}>
                          {amc.usedServices} <span className="text-slate-400 font-medium lowercase">of</span> {amc.totalServices}
                        </span>
                      </div>
                      <div className="relative h-2.5 w-full bg-slate-200/60 rounded-full overflow-hidden z-10 relative">
                        <div className={`absolute top-0 left-0 h-full rounded-full transition-all duration-1000 ${
                          remaining <= 0 ? 'bg-red-500' : remaining <= 2 ? 'bg-amber-500' : 'bg-brand-500'
                        }`} style={{ width: `${progress}%` }} />
                      </div>
                      <p className="text-[10px] font-bold text-slate-400 text-right mt-2 uppercase tracking-wider z-10 relative">
                        {remaining} remaining
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}

        {amcs.length === 0 && !isLoading && (
          <div className="col-span-full py-24 flex flex-col items-center justify-center text-center border border-slate-200 rounded-lg bg-slate-50 shadow-sm relative overflow-hidden group">
            <div className="w-20 h-20 bg-white shadow-sm border border-slate-200 rounded-lg flex items-center justify-center mb-6 relative group-hover:-translate-y-1 transition-transform duration-300">
              <FileText className="w-10 h-10 text-brand-600 relative z-10" strokeWidth={1.5} />
            </div>
            
            <h3 className="text-2xl font-bold font-heading text-slate-800 tracking-tight">{t('noContracts')}</h3>
            <p className="text-slate-500 mt-3 max-w-md text-sm leading-relaxed font-medium">Create a new Annual Maintenance Contract to track prepaid services, monitor vendor utilization, and ensure compliance across your outlets.</p>
            
            <Button onClick={() => setIsModalOpen(true)} className="mt-8 rounded-xl px-6 h-11 text-sm font-semibold shadow-md shadow-brand-500/10 bg-brand-600 hover:bg-brand-700 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-brand-500/20 text-white border border-white/10">
              <Plus size={16} className="mr-2" strokeWidth={2.5} /> {t('createContract')}
            </Button>
          </div>
        )}
      </div>
      )}

      <CreateAmcModal 
        open={isModalOpen} 
        onOpenChange={setIsModalOpen} 
      />
    </div>
  );
}
