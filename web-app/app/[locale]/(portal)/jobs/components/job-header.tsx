import Link from 'next/link';
import { ArrowLeft, Activity } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { getTranslations } from 'next-intl/server';

function getPriorityColor(priority: string) {
  switch (priority) {
    case 'Urgent': return 'bg-red-50 text-red-700 border-red-200';
    case 'High': return 'bg-orange-50 text-orange-700 border-orange-200';
    case 'Medium': return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'Low': return 'bg-slate-50 text-slate-700 border-slate-200';
    default: return 'bg-slate-50 text-slate-700 border-slate-200';
  }
}

interface JobHeaderProps {
  job: any;
  backUrl?: string;
  backLabel?: string;
}

export async function JobHeader({ job, backUrl = '/jobs', backLabel }: JobHeaderProps) {
  const t = await getTranslations('JobDetails');
  const tState = await getTranslations('JobStates');

  return (
    <div className="rounded-lg border border-slate-300 shadow-sm bg-white p-6 sm:p-8 flex flex-col gap-6 shrink-0">
      <Link href={backUrl} className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors w-fit bg-white px-3 py-1.5 rounded-md border border-slate-200 shadow-sm hover:shadow-md z-10">
        <ArrowLeft size={14} className="rtl:rotate-180 me-1.5" /> {backLabel || t('backToDirectory')}
      </Link>
      
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 z-10">
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className={`text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-sm shadow-sm border ${getPriorityColor(job.priority)}`}>
              {job.priority} {t('priority')}
            </span>
            <span className="text-[11px] text-slate-600 font-mono font-medium px-2.5 py-1 bg-slate-100 rounded-sm border border-slate-200 shadow-sm">REF-#{job.id.slice(-6).toUpperCase()}</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-semibold font-heading tracking-tight text-slate-900 leading-tight mb-4">
            {job.jobType?.name || 'Job Details'}
          </h1>
          
          <div className="bg-slate-50 border-l-4 border-l-brand-600 border border-slate-200 rounded-r-md p-5 mt-4">
            <h3 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2 font-heading">Job Description</h3>
            <p className="text-slate-800 text-sm leading-relaxed">
              {job.description}
            </p>
          </div>
        </div>
        <div className="shrink-0 flex items-center gap-4 mt-4 md:mt-0">
          <div className="bg-slate-50 px-8 py-6 rounded-lg border border-slate-200 shadow-sm flex flex-col items-center justify-center min-w-[160px]">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5"><Activity size={14} className="text-slate-400" /> {t('currentStatus')}</span>
            <Badge variant="outline" className="text-sm font-semibold px-4 py-1.5 bg-white shadow-sm border-slate-300 text-slate-900 rounded-md">
              {job.state === 'Completed' && job.completionType === 'Partial' 
                ? 'Partially Completed' 
                : tState(job.state)}
            </Badge>
          </div>
        </div>
      </div>
    </div>
  );
}
