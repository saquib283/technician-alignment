import { Activity, ThumbsUp, ThumbsDown } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

interface JobVerificationActionsProps {
  job: any;
}

export async function JobVerificationActions({ job }: JobVerificationActionsProps) {
  const tBoard = await getTranslations('JobsBoard');

  const showOtp = ((job.state === 'OnSite' && !job.isExternal) || (job.isExternal && job.state === 'Onboarded')) && !!job.startOtp;
  const showSignOff = (job.state === 'AwaitingConfirmation' || job.state === 'Completed') && (job.happyCode || job.unhappyCode);
  
  if (!showOtp && !showSignOff) return null;

  return (
    <div className="bg-white rounded-lg border border-slate-300 shadow-sm p-6 relative overflow-hidden border-t-4 border-t-amber-600">
      
      <h3 className="text-[11px] font-semibold text-slate-800 uppercase tracking-wider mb-5 flex items-center gap-2 relative z-10 font-heading">
        <Activity size={16} className="text-amber-600" /> {tBoard('requiredVerificationActions')}
      </h3>
      
      <div className="flex flex-col gap-4 relative z-10">
        {showOtp && (
          <div className="flex bg-slate-50 rounded-md p-4 border border-slate-200 justify-between items-center shadow-sm">
            <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">{tBoard('startWorkOtp')}</span>
            <span className="text-xl font-mono font-bold tracking-widest text-slate-900">{job.startOtp}</span>
          </div>
        )}
        {showSignOff && (
          <div className="flex flex-col gap-3">
            <div className="flex bg-slate-50 rounded-md p-4 border border-emerald-200 justify-between items-center shadow-sm">
              <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">{tBoard('signOffCode')}</span>
              <span className="text-base font-mono font-bold text-emerald-700 flex items-center gap-2">
                <ThumbsUp size={16} className="text-emerald-600" /> {job.happyCode || '----'}
              </span>
            </div>
            <div className="flex bg-slate-50 rounded-md p-4 border border-red-200 justify-between items-center shadow-sm">
              <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">{tBoard('rejectCode')}</span>
              <span className="text-base font-mono font-bold text-red-700 flex items-center gap-2">
                <ThumbsDown size={16} className="text-red-600" /> {job.unhappyCode || '----'}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
