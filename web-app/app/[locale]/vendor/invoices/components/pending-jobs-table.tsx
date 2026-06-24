'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { VendorInvoiceModal } from './invoice-modal';
import { useTranslations } from 'next-intl';

interface Job {
  id: string;
  description: string;
  outlet: { name: string } | null;
}

interface Props {
  vendorId: string;
  completedJobs: Job[];
}

export function PendingJobsTable({ vendorId, completedJobs }: Props) {
  const t = useTranslations('VendorInvoices');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredJobs = completedJobs.filter(job => {
    const term = searchTerm.toLowerCase();
    return (
      (job.outlet?.name || '').toLowerCase().includes(term) ||
      job.description.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-end">
        <div className="relative w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input 
            type="text" 
            placeholder={t('searchPlaceholder')} 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 h-10 border-slate-200 bg-white rounded-lg shadow-sm focus-visible:ring-brand-500"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200/60 overflow-hidden flex flex-col relative">
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse min-w-[700px]">
            <thead className="bg-slate-50/90 border-b border-slate-200/60">
              <tr>
                <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-start w-48">{t('outlet')}</th>
                <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-start">{t('jobDescription')}</th>
                <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-end w-32">{t('action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-12 text-center text-slate-500 text-sm font-medium">
                    {searchTerm ? t('noJobsMatch') : t('noPendingJobs')}
                  </td>
                </tr>
              ) : (
                filteredJobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-6 font-semibold text-slate-900 text-sm">
                      {job.outlet?.name || t('unknownOutlet')}
                    </td>
                    <td className="py-4 px-6">
                      <p className="text-sm text-slate-600 line-clamp-2">{job.description}</p>
                    </td>
                    <td className="py-4 px-6 text-end">
                      <VendorInvoiceModal vendorId={vendorId} job={job} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
