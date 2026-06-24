import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { getJobById } from '@/lib/db/jobs';
import { ArrowLeft, Clock, MapPin, Navigation } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { getTranslations } from 'next-intl/server';
import { ExternalTechJobActions } from './components/external-tech-job-actions';
import { ExternalTechTaskChecklist } from './components/external-tech-task-checklist';

function getPriorityColor(priority: string) {
  switch (priority) {
    case 'Urgent': return 'bg-red-50 text-red-700 ring-red-600/20';
    case 'High': return 'bg-orange-50 text-orange-700 ring-orange-600/20';
    case 'Medium': return 'bg-blue-50 text-blue-700 ring-blue-600/20';
    case 'Low': return 'bg-slate-50 text-slate-700 ring-slate-600/20';
    default: return 'bg-slate-50 text-slate-700 ring-slate-600/20';
  }
}

export default async function ExternalTechJobDetailPage(props: { params: Promise<{ id: string }> }) {
  const t = await getTranslations('JobDetails');
  const tState = await getTranslations('JobStates');
  const params = await props.params;
  const session = await auth();
  if (!session?.user) redirect('/login');

  const job = await getJobById(params.id);
  if (!job) redirect('/external-tech/jobs');

  return (
    <div className="flex flex-col h-full bg-slate-50 animate-fade-in pb-32">
      {/* Premium Full-bleed Map/Location Header Placeholder */}
      <div className="w-full h-48 md:h-64 bg-slate-200 relative shrink-0">
        <div className="absolute inset-0 bg-[url('https://maps.googleapis.com/maps/api/staticmap?center=0,0&zoom=15&size=600x300&maptype=roadmap')] bg-cover bg-center opacity-40 mix-blend-multiply" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent" />
        
        {/* Back Button */}
        <Link href="/external-tech/jobs" className="absolute top-4 left-4 w-10 h-10 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white hover:bg-white/30 transition-colors z-10">
          <ArrowLeft size={20} className="rtl:rotate-180" />
        </Link>
        
        {/* Title overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-5 pb-6">
          <div className="flex items-center gap-3 mb-2">
            <span className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-md bg-white/90 shadow-sm ${getPriorityColor(job.priority)}`}>
              {job.priority}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-md bg-white/90 text-slate-800 shadow-sm">
              {tState(job.state)}
            </span>
          </div>
          <h1 className="text-2xl font-black text-white leading-tight drop-shadow-md">{job.outlet?.name}</h1>
          <p className="text-sm font-semibold text-slate-200 mt-1 line-clamp-1 drop-shadow-sm">{job.description}</p>
        </div>
      </div>

      {/* Main Content Sections (Mobile Card Style) */}
      <div className="flex-1 w-full max-w-lg mx-auto">
        
        {/* Location & Time Section */}
        <div className="bg-white p-5 border-b border-slate-200">
          <div className="flex gap-4">
            <div className="flex-1">
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5"><MapPin size={14}/> Destination</h3>
              <p className="text-sm font-bold text-slate-900 leading-tight">{job.outlet?.address}</p>
              <p className="text-xs text-slate-500 mt-0.5">{job.outlet?.city}</p>
            </div>
            <div className="w-12 h-12 bg-brand-50 text-brand-600 rounded-full flex items-center justify-center shrink-0">
              <Navigation size={20} />
            </div>
          </div>
          <div className="mt-5 pt-5 border-t border-slate-100 flex gap-4">
            <div className="flex-1">
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 flex items-center gap-1.5"><Clock size={14}/> Schedule</h3>
              <p className="text-sm font-bold text-slate-900">
                {job.scheduledStart ? format(new Date(job.scheduledStart), 'MMM d, h:mm a') : 'TBD'}
              </p>
            </div>
          </div>
        </div>

        {/* Task Checklist */}
        <div className="mt-2 bg-white border-y border-slate-200 p-5">
          <ExternalTechTaskChecklist 
            jobId={job.id} 
            tasks={job.tasks?.map((t: any) => ({
              id: t.id,
              title: t.title,
              description: t.description,
              isMandatory: t.isMandatory,
              requiredMedia: t.requiredMedia,
              sortOrder: t.sortOrder,
              status: t.status,
              notes: t.notes,
              completedAt: t.completedAt?.toISOString() ?? null,
              mediaAssets: t.mediaAssets?.map((m: any) => ({ id: m.id, url: m.url, type: m.type })) ?? [],
            })) ?? []}
          />
        </div>

        {/* Timeline */}
        <div className="mt-2 bg-white border-y border-slate-200 p-5">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Service Timeline</h3>
          <div className="relative border-s-2 border-slate-100 ms-3 space-y-6 pb-2">
            {job.events && job.events.length > 0 ? (
              job.events.map((evt: any) => (
                <div key={evt.id} className="relative ps-6">
                  <span className="absolute -start-[9px] top-1 h-4 w-4 rounded-full bg-brand-100 ring-4 ring-white shadow-sm" />
                  <p className="text-sm font-bold text-slate-800">{evt.eventType}</p>
                  <p className="text-xs font-semibold text-slate-500 mt-0.5">{format(new Date(evt.timestamp), 'MMM d, h:mm a')}</p>
                </div>
              ))
            ) : (
              <div className="relative ps-6">
                <span className="absolute -start-[9px] top-1 h-4 w-4 rounded-full bg-slate-100 ring-4 ring-white" />
                <p className="text-sm font-semibold text-slate-500">No events recorded yet.</p>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Sticky Bottom Action Bar */}
      <div className="fixed bottom-16 md:bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200 p-4 pb-safe shadow-[0_-10px_30px_rgba(0,0,0,0.05)] md:max-w-lg md:mx-auto md:border-x">
        <ExternalTechJobActions job={job} />
      </div>
    </div>
  );
}
