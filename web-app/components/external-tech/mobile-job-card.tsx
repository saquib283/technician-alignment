'use client';

import { Job } from '@/types';
import Link from 'next/link';
import { format } from 'date-fns';
import { MapPin, Navigation, CalendarDays, Clock, ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface Props {
  job: Job;
  jobUrlPrefix: string;
}

export function MobileJobCard({ job, jobUrlPrefix }: Props) {
  const getStatusColor = (state: string) => {
    switch (state) {
      case 'Draft': return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'Assigned': return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'EnRoute': return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'OnSite': return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'InProgress': return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'AwaitingConfirmation': return 'bg-orange-50 text-orange-700 border-orange-200';
      case 'AwaitingRating': return 'bg-pink-50 text-pink-700 border-pink-200';
      case 'Completed': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Cancelled': return 'bg-red-50 text-red-700 border-red-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStatusLabel = (state: string) => {
    if (state === 'AwaitingConfirmation') return 'Awaiting Outlet';
    return state;
  };

  const scheduledDate = job.scheduledStart ? format(new Date(job.scheduledStart), 'MMM d, yyyy') : 'No Date';
  const scheduledTime = job.scheduledStart ? format(new Date(job.scheduledStart), 'h:mm a') : 'TBD';

  return (
    <Link href={`${jobUrlPrefix}/${job.id}`} className="block">
      <div className="bg-white rounded-[24px] border border-slate-100 p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all active:scale-[0.98] relative overflow-hidden">
        
        {/* Subtle decorative background blob based on state */}
        <div className={`absolute -top-10 -right-10 w-32 h-32 rounded-full blur-3xl opacity-20 pointer-events-none ${getStatusColor(job.state).split(' ')[0]}`} />

        <div className="flex justify-between items-start mb-3 relative z-10">
          <Badge variant="outline" className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-lg ${getStatusColor(job.state)}`}>
            {getStatusLabel(job.state)}
          </Badge>
          <span className="text-[10px] font-bold text-slate-400">ID: {job.id.slice(0, 8)}</span>
        </div>

        <h3 className="font-bold text-slate-900 text-lg leading-tight mb-1">{job.outlet?.name || 'Unknown Outlet'}</h3>
        <p className="text-sm text-slate-500 font-medium line-clamp-2 mb-4">{job.description}</p>

        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 bg-slate-50 rounded-xl p-3 mb-2">
          <div className="flex items-center gap-1.5">
            <CalendarDays size={14} className="text-slate-400" />
            {scheduledDate}
          </div>
          <div className="flex items-center gap-1.5">
            <Clock size={14} className="text-slate-400" />
            {scheduledTime}
          </div>
        </div>

        <div className="flex items-center justify-between mt-4">
          <div className="flex items-center text-xs font-semibold text-slate-500 max-w-[70%]">
            <MapPin size={14} className="text-slate-400 mr-1.5 shrink-0" />
            <span className="truncate">{job.outlet?.address || 'Address not provided'}</span>
          </div>
          
          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
            <ArrowRight size={16} />
          </div>
        </div>
      </div>
    </Link>
  );
}
