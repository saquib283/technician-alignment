import { ListTodo, CheckCircle2 } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

interface JobChecklistPanelProps {
  job: any;
}

export async function JobChecklistPanel({ job }: JobChecklistPanelProps) {
  const t = await getTranslations('JobDetails');

  if (!job.tasks || job.tasks.length === 0) return null;

  return (
    <div className="bg-white rounded-lg border border-slate-300 shadow-sm overflow-hidden flex flex-col">
      <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50">
        <h3 className="text-[13px] font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-2 font-heading">
          <ListTodo size={16} className="text-slate-500"/> {t('checklistProgress')}
        </h3>
        <span className="text-[11px] font-semibold px-2.5 py-1 bg-white rounded-sm text-slate-700 border border-slate-300 shadow-sm">
          {job.tasks.filter((t: any) => t.status === 'completed').length} / {job.tasks.length} {t('completed')}
        </span>
      </div>
      
      <div className="p-0 divide-y divide-slate-200">
        {job.tasks.map((task: any) => {
          const isCompleted = task.status === 'completed';
          return (
            <div key={task.id} className="p-5 sm:p-6 flex items-start gap-4 hover:bg-slate-50/50 transition-colors">
              {isCompleted ? (
                <CheckCircle2 size={20} className="text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <div className="w-[20px] h-[20px] rounded-full border-[2px] border-slate-300 shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <p className={`font-semibold text-base leading-tight ${isCompleted ? 'text-slate-900' : 'text-slate-800'}`}>{task.title}</p>
                {task.description && (
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{task.description}</p>
                )}
                
                {task.notes && (
                  <div className="mt-4 p-4 bg-slate-50 rounded-md border-l-4 border-slate-300 border-y border-r">
                    <p className="text-sm text-slate-700 italic">&quot;{task.notes}&quot;</p>
                  </div>
                )}
                
                {task.mediaAssets && task.mediaAssets.length > 0 && (
                  <div className="flex gap-3 mt-4">
                    {task.mediaAssets.map((asset: any) => (
                      <div key={asset.id} className="h-16 w-16 rounded-md overflow-hidden border border-slate-300 shadow-sm bg-slate-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={asset.url} alt={t('taskProof')} className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
