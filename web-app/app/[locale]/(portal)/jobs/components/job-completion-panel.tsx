import { CheckCircle2, ThumbsUp, ThumbsDown, Star, Activity } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { JobRating } from '@/components/ui/job-rating';

interface JobCompletionPanelProps {
  job: any;
  userRole: string;
}

export async function JobCompletionPanel({ job, userRole }: JobCompletionPanelProps) {
  const t = await getTranslations('JobDetails');

  if (job.state !== 'Completed') return null;

  return (
    <div className="space-y-6">
      {/* Rating Section — auto-shown with urgency for unhappy outcomes */}
      {job.rating === null && ['outlet', 'admin', 'sub_admin', 'operations'].includes(userRole) && (
        <div>
          {job.completionOutcome === 'unsatisfied' && (
            <div className="bg-red-50 border-l-4 border-red-600 border-y border-r border-red-200 rounded-r-md p-4 mb-4">
              <p className="text-sm font-semibold text-red-900 flex items-center gap-2">
                <ThumbsDown size={16} className="text-red-600" />
                Outlet reported unsatisfied — rating is required
              </p>
              <p className="text-xs text-red-700 mt-1">
                Please provide a rating and reason to help us improve service quality.
              </p>
            </div>
          )}
          <JobRating jobId={job.id} />
        </div>
      )}

      {/* Completion Details */}
      <div className="bg-white border border-slate-300 shadow-sm rounded-lg p-6 sm:p-8 border-t-4 border-t-emerald-600">
        
        <h3 className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider mb-6 flex items-center gap-2 font-heading">
          <CheckCircle2 size={16} className="text-emerald-600"/> {t('completionReport')}
        </h3>
        
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          <div className="bg-slate-50 p-4 rounded-md border border-slate-200">
            <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-2">{t('outcome')}</p>
            <p className="font-semibold text-slate-900 capitalize flex items-center gap-2 text-base">
              {job.completionOutcome === 'satisfied' ? <ThumbsUp size={16} className="text-emerald-600"/> : <ThumbsDown size={16} className="text-red-600"/>}
              {job.completionOutcome || 'N/A'}
            </p>
          </div>
          <div className="bg-slate-50 p-4 rounded-md border border-slate-200">
            <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-2">Duration</p>
            <p className="font-semibold text-slate-900 text-base">
              {job.actualDuration ? `${job.actualDuration} mins` : 'N/A'}
            </p>
          </div>
          {job.rating && (
            <div className="bg-slate-50 p-4 rounded-md border border-slate-200 col-span-2 lg:col-span-1">
              <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-2">{t('rating')}</p>
              <div className="flex items-center gap-1 text-yellow-500 mt-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} size={16} fill={i < job.rating! ? "currentColor" : "none"} strokeWidth={i < job.rating! ? 0 : 2} className={i < job.rating! ? "" : "text-slate-300"} />
                ))}
                <span className="ms-2 font-bold text-slate-900 text-base">{job.rating}/5</span>
              </div>
            </div>
          )}
        </div>
        
        {(job.completionNotes || job.ratingComment) && (
          <div className="bg-slate-50 p-5 rounded-md space-y-5 border border-slate-200">
            {job.completionNotes && (
              <div>
                <p className="text-[10px] uppercase font-semibold text-slate-500 tracking-wider mb-2 flex items-center gap-1.5"><Activity size={12}/> {t('techNotes')}</p>
                <p className="text-sm text-slate-800 leading-relaxed">{job.completionNotes}</p>
              </div>
            )}
            {job.ratingComment && (
              <div>
                <p className="text-[10px] uppercase font-semibold text-slate-500 tracking-wider mb-2 flex items-center gap-1.5"><Star size={12}/> {t('outletFeedback')}</p>
                <p className="text-sm text-slate-800 italic leading-relaxed">&quot;{job.ratingComment}&quot;</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
