import { MapPin, Clock, User } from 'lucide-react';
import { format } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getTranslations } from 'next-intl/server';

interface VendorJobContextCardsProps {
  job: any;
}

export async function VendorJobContextCards({ job }: VendorJobContextCardsProps) {
  const t = await getTranslations('JobDetails');
  
  const techName = job.externalTechnician?.name;
  const techInitials = techName?.substring(0, 2).toUpperCase() || 'UN';

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
      {/* Location Section */}
      <div className="p-5 md:p-6 border-b border-slate-100/80">
        <div className="flex items-center gap-2 mb-3">
          <MapPin size={15} className="text-brand-600" />
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t('location')}</h3>
        </div>
        <p className="font-semibold text-slate-800 text-[15px] leading-tight mb-1">{job.outlet?.name}</p>
        <p className="text-sm text-slate-500 leading-relaxed">{job.outlet?.address}</p>
        <p className="text-sm text-slate-500">{job.outlet?.city}</p>
      </div>

      {/* Schedule Section */}
      <div className="p-5 md:p-6 border-b border-slate-100/80">
        <div className="flex items-center gap-2 mb-3">
          <Clock size={15} className="text-brand-600" />
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Schedule</h3>
        </div>
        <p className="font-semibold text-slate-800 text-[15px] leading-tight mb-1">
          {job.scheduledStart ? format(new Date(job.scheduledStart), 'MMM d, yyyy') : 'TBD'}
        </p>
        <p className="text-sm text-slate-500">
          {job.scheduledStart ? format(new Date(job.scheduledStart), 'h:mm a') : 'Time not specified'}
        </p>
        {job.scheduledDuration && (
          <p className="text-xs font-medium text-slate-400 mt-2 bg-slate-50 inline-flex px-2 py-1 rounded-md border border-slate-100">
            Duration: {job.scheduledDuration}
          </p>
        )}
      </div>

      {/* Assignment Section */}
      <div className="p-5 md:p-6 bg-slate-50/50">
        <div className="flex items-center gap-2 mb-4">
          <User size={15} className="text-brand-600" />
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t('assignedTo')}</h3>
        </div>

        {job.externalTechnician ? (
          <div className="flex items-center gap-4 bg-white p-3 rounded-lg border border-slate-200/60 shadow-sm">
            <Avatar className="h-10 w-10 border border-slate-200 shadow-sm">
              <AvatarFallback className="bg-slate-100 text-slate-600 font-semibold text-sm">{techInitials}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold text-slate-800 text-sm leading-tight mb-0.5">{techName}</p>
              <p className="text-[13px] font-medium text-slate-500">{job.externalTechnician.phone}</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center p-4 border border-dashed border-slate-300 rounded-lg bg-white/50">
             <p className="text-sm text-slate-500 font-medium italic">{t('unassigned')}</p>
          </div>
        )}
      </div>
    </div>
  );
}
