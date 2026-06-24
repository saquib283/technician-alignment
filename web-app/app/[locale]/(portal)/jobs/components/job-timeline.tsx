import { Clock, MapPin, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';
import { getTranslations } from 'next-intl/server';

interface JobTimelineProps {
  job: any;
}

function formatDuration(mins: number): string {
  if (mins < 1) return '< 1 min';
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export async function JobTimeline({ job }: JobTimelineProps) {
  const t = await getTranslations('JobDetails');
  const tState = await getTranslations('JobStates');

  const getPrevStateEvent = (events: any[], currentIndex: number) => {
    for (let j = currentIndex - 1; j >= 0; j--) {
      const e = events[j];
      if (e.eventType === 'StateChanged' || e.eventType === 'Created') {
        return e;
      }
    }
    return null;
  };

  return (
    <div className="bg-white rounded-lg border border-slate-300 shadow-sm p-6 sm:p-8">
      <h3 className="text-[11px] font-semibold text-slate-800 font-heading uppercase tracking-wider mb-6 flex items-center gap-2">
        <Clock size={16} className="text-slate-500" /> {t('eventTimeline')}
      </h3>
      <div className="relative border-l-2 border-slate-200 ml-[9px] space-y-6">
        {job.events?.map((evt: any, i: number) => {
          const prevStateEvt = getPrevStateEvent(job.events || [], i);
          const diffMins = prevStateEvt
            ? Math.max(0, Math.round((new Date(evt.timestamp).getTime() - new Date(prevStateEvt.timestamp).getTime()) / 60000))
            : null;

          return (
            <div key={evt.id} className="relative pl-6 group">
              <span className={`absolute -left-[9px] top-1 h-[16px] w-[16px] rounded-full ring-[4px] ring-white shadow-sm ${i === 0 ? 'bg-slate-800' : 'bg-slate-300'}`} />
              
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="text-[13px] font-semibold text-slate-900 group-hover:text-slate-600 transition-colors">
                  {evt.eventType === 'StateChanged' && evt.details?.to
                    ? tState(evt.details.to)
                    : evt.eventType === 'Created'
                      ? tState('Created')
                      : evt.eventType}
                </p>
                
                {(() => {
                  const details = typeof evt.details === 'string' ? JSON.parse(evt.details) : (evt.details || {});
                  const authorName = details.updatedBy || details.recordedBy || evt.actor?.name;
                  return authorName ? (
                    <span className="text-[10px] text-slate-400">
                      by {authorName}
                    </span>
                  ) : null;
                })()}

                {evt.eventType === 'StateChanged' && diffMins !== null && diffMins > 0 && (
                  <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-md">
                    took {formatDuration(diffMins)}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3 mt-1.5">
                <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  {format(new Date(evt.timestamp), 'MMM d, yyyy • h:mm a')}
                </p>

                {evt.lat && evt.long && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${evt.lat},${evt.long}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-[10px] font-bold text-brand-600 hover:text-brand-700 transition-colors uppercase tracking-wider"
                  >
                    <MapPin size={10} /> Map <ExternalLink size={8} />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
