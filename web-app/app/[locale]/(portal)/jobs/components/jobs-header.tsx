'use client';

import { RefreshCw, Briefcase } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

interface JobsHeaderProps {
  isOutlet: boolean;
  isFetching: boolean;
}

export function JobsHeader({ isOutlet, isFetching }: JobsHeaderProps) {
  const t = useTranslations('JobsBoard');

  return (
    <div className="relative flex items-start justify-between gap-4 z-10 w-full mb-6">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-slate-900 flex items-center justify-center shadow-md text-white shrink-0 mt-0.5">
          <Briefcase className="w-6 h-6" />
        </div>
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {isOutlet ? t('myJobs') : t('jobsDirectory')}
            </h1>
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase bg-emerald-50 text-emerald-700 border border-emerald-200/60 shadow-sm">
              <RefreshCw size={10} className={`${isFetching ? 'animate-spin' : ''}`} />
              {t('live')}
            </div>
          </div>
          <p className="text-sm text-slate-500 mt-1 max-w-sm">
            {isOutlet ? t('outletDescription') : t('reviewerDescription')}
          </p>
        </div>
      </div>
    </div>
  );
}
