import { MapPin, Clock, User, Ticket } from 'lucide-react';
import { format } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getTranslations } from 'next-intl/server';
import { ReassignTrigger } from './reassign-trigger';
import { TicketInfoModal } from './ticket-info-modal';
import { auth } from '@/lib/auth';

interface JobContextCardsProps {
  job: any;
}

export async function JobContextCards({ job }: JobContextCardsProps) {
  const t = await getTranslations('JobDetails');
  const session = await auth();
  
  const techName = job.vendor ? job.vendor.name : (job.isExternal ? job.externalTechnician?.name : job.technician?.name);
  const techInitials = techName?.substring(0, 2).toUpperCase() || 'UN';

  const hasTicket = job.externalTicketId || job.externalTicketNo;

  return (
    <div className={hasTicket ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4" : "grid grid-cols-1 md:grid-cols-3 gap-4"}>
      {/* Location Card */}
      <div className="bg-white rounded-lg border border-slate-300 shadow-sm p-5 hover:border-slate-400 transition-colors">
        <div className="flex items-center gap-2 mb-3">
          <MapPin size={16} className="text-slate-500" />
          <h3 className="text-[11px] font-semibold font-heading text-slate-500 uppercase tracking-wider">{t('location')}</h3>
        </div>
        <p className="font-semibold text-slate-900 text-base leading-tight">{job.outlet?.name}</p>
        <p className="text-sm text-slate-600 mt-1">{job.outlet?.address}, {job.outlet?.city}</p>
      </div>

      {/* Schedule Card */}
      <div className="bg-white rounded-lg border border-slate-300 shadow-sm p-5 hover:border-slate-400 transition-colors">
        <div className="flex items-center gap-2 mb-3">
          <Clock size={16} className="text-slate-500" />
          <h3 className="text-[11px] font-semibold font-heading text-slate-500 uppercase tracking-wider">Schedule</h3>
        </div>
        <p className="font-semibold text-slate-900 text-base leading-tight">
          {job.scheduledStart ? format(new Date(job.scheduledStart), 'MMM d, yyyy') : 'TBD'}
        </p>
        <p className="text-sm text-slate-600 mt-1">
          {job.scheduledStart ? format(new Date(job.scheduledStart), 'h:mm a') : 'TBD'}
          {job.scheduledDuration && <span className="text-slate-300 mx-2">|</span>}
          {job.scheduledDuration && <span>Est: {job.scheduledDuration}</span>}
        </p>
      </div>

      {/* Assignment Card */}
      <div className="bg-white rounded-lg border border-slate-300 shadow-sm p-5 hover:border-slate-400 transition-colors flex flex-col justify-between">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <User size={16} className="text-slate-500" />
            <h3 className="text-[11px] font-semibold font-heading text-slate-500 uppercase tracking-wider">{t('assignedTo')}</h3>
          </div>
          {!job.isExternal && job.state !== 'Completed' && (
            <div className="scale-90 origin-right">
              <ReassignTrigger 
                jobId={job.id} 
                jobTypeId={job.jobTypeId} 
                currentTechnicianId={job.technicianId || undefined} 
                scheduledStart={job.scheduledStart?.toISOString()}
                scheduledEnd={job.scheduledEnd?.toISOString()}
                label={t('reassignTech')} 
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10 border border-slate-200">
            {job.technician?.profilePhotoUrl ? (
              <AvatarImage src={job.technician.profilePhotoUrl} />
            ) : null}
            <AvatarFallback className="bg-slate-100 text-slate-700 font-semibold">{techInitials}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-semibold text-slate-900 leading-tight">{techName || <span className="italic text-slate-400">{t('unassigned')}</span>}</p>
            <p className="text-xs text-slate-500 mt-0.5">{job.vendor ? 'Vendor Organization' : (job.isExternal ? t('externalVendor') : t('internalTechnician'))}</p>
          </div>
        </div>
      </div>

      {/* Ticket Card */}
      {hasTicket && (
        <TicketInfoModal 
          ticketId={job.externalTicketId || job.externalTicketNo} 
          ticketData={job.externalTicketData} 
        />
      )}
    </div>
  );
}
