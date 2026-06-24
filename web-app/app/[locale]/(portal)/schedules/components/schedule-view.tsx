'use client';

import { useState, useEffect } from 'react';
import { getScheduledJobs } from '@/actions/schedules';
import {
  startOfWeek, endOfWeek, format, addWeeks, subWeeks, isSameDay,
  startOfMonth, endOfMonth, eachDayOfInterval, addMonths, subMonths, isSameMonth
} from 'date-fns';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, MapPin, User, Clock, CalendarOff, CalendarDays, Calendar, Loader2 } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

const stateConfig: Record<string, { bg: string; text: string; dot: string; border: string }> = {
  Created:     { bg: 'bg-slate-50',   text: 'text-slate-700',   dot: 'bg-slate-400', border: 'border-slate-200' },
  Assigned:    { bg: 'bg-blue-50',    text: 'text-blue-700',    dot: 'bg-blue-500', border: 'border-blue-200' },
  QRIssued:    { bg: 'bg-purple-50',  text: 'text-purple-700',  dot: 'bg-purple-500', border: 'border-purple-200' },
  EnRoute:     { bg: 'bg-sky-50',     text: 'text-sky-700',     dot: 'bg-sky-500', border: 'border-sky-200' },
  OnSite:      { bg: 'bg-orange-50',  text: 'text-orange-700',  dot: 'bg-orange-500', border: 'border-orange-200' },
  InProgress:  { bg: 'bg-violet-50',  text: 'text-violet-700',  dot: 'bg-violet-500', border: 'border-violet-200' },
  Completed:   { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', border: 'border-emerald-200' },
};

export function ScheduleView() {
  const t = useTranslations('Schedules');
  const tState = useTranslations('JobStates');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<'month' | 'week'>('month');
  const [technicianId, setTechnicianId] = useState('all');
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const router = useRouter();

  const { data: technicians = [] } = useQuery<any[]>({
    queryKey: ['internal-techs'],
    queryFn: () => api.get('/users?role=technician'),
  });

  useEffect(() => {
    const fetchJobs = async () => {
      setLoading(true);
      let start, end;
      if (view === 'month') {
        const monthStart = startOfMonth(currentDate);
        const monthEnd = endOfMonth(currentDate);
        start = startOfWeek(monthStart, { weekStartsOn: 1 });
        end = endOfWeek(monthEnd, { weekStartsOn: 1 });
      } else {
        start = startOfWeek(currentDate, { weekStartsOn: 1 });
        end = endOfWeek(currentDate, { weekStartsOn: 1 });
      }

      try {
        const res = await getScheduledJobs(start.toISOString(), end.toISOString(), technicianId);
        if (res.jobs) setJobs(res.jobs);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchJobs();
  }, [currentDate, view, technicianId]);

  // Week View calculation
  const weekDays = Array.from({ length: 7 }).map((_, i) => {
    const day = new Date(startOfWeek(currentDate, { weekStartsOn: 1 }));
    day.setDate(day.getDate() + i);
    return day;
  });

  // Month View calculation
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const monthDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const next = () => setCurrentDate(view === 'month' ? addMonths(currentDate, 1) : addWeeks(currentDate, 1));
  const prev = () => setCurrentDate(view === 'month' ? subMonths(currentDate, 1) : subWeeks(currentDate, 1));
  const today = () => setCurrentDate(new Date());

  const getJobsForDay = (day: Date) => jobs.filter(j => j.scheduledStart && isSameDay(new Date(j.scheduledStart), day));

  return (
    <div className="flex flex-col p-6 space-y-6">
      {/* ─── Header Navigation Controls ─── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-4 border border-slate-200 rounded-md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 w-full sm:w-auto">
          <h3 className="text-lg font-semibold text-slate-800 tracking-tight min-w-[150px]">
            {view === 'month' 
              ? format(currentDate, 'MMMM yyyy')
              : t('weekOf', { date: format(startOfWeek(currentDate, { weekStartsOn: 1 }), 'MMM d, yyyy') })
            }
          </h3>
          
          <div className="flex items-center bg-white rounded-md border border-slate-200 p-0.5 shadow-sm mx-auto sm:mx-0 w-fit">
            <Button variant="ghost" size="icon" className="h-7 w-7 rounded-sm hover:bg-slate-50 text-slate-600 transition-all cursor-pointer" onClick={prev}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-7 px-3.5 rounded-sm font-semibold text-xs text-slate-700 hover:bg-slate-50 transition-all cursor-pointer" onClick={today}>
              Today
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 rounded-sm hover:bg-slate-50 text-slate-600 transition-all cursor-pointer" onClick={next}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-4 w-full sm:w-auto">
          <Select value={technicianId} onValueChange={(val) => setTechnicianId(val || 'all')}>
            <SelectTrigger className="w-full sm:w-[200px] h-9 bg-white border-slate-200">
              <SelectValue placeholder="All Technicians" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Technicians</SelectItem>
              {technicians.map((t: any) => (
                <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Tabs value={view} onValueChange={(v) => setView(v as 'month'|'week')} className="w-full sm:w-[160px]">
            <TabsList className="bg-slate-50 p-1 border border-slate-200 rounded-md h-9 w-full grid grid-cols-2">
              <TabsTrigger value="month" className="rounded-sm h-full text-xs font-semibold data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-brand-600 transition-all cursor-pointer">
                Month
              </TabsTrigger>
              <TabsTrigger value="week" className="rounded-sm h-full text-xs font-semibold data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-brand-600 transition-all cursor-pointer">
                Week
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {loading && (
        <div className="h-[400px] w-full flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
          <p className="text-xs text-slate-450 font-medium">Loading schedules...</p>
        </div>
      )}

      {/* ─── Month View Redesign ─── */}
      {!loading && view === 'month' && (
        <div className="border border-slate-200 rounded-md overflow-hidden bg-white">
          {/* Weekday headers */}
          <div className="grid grid-cols-7 bg-slate-50 border-b border-slate-200">
            {['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map(day => (
              <div key={day} className="py-3 text-center text-[10px] font-bold uppercase tracking-widest text-slate-450 border-r border-slate-200/10 last:border-0">
                {t(day as any)}
              </div>
            ))}
          </div>
          
          {/* Month calendar cells grid */}
          <div className="grid grid-cols-7 bg-slate-100/60 gap-[1px]">
            {monthDays.map((day, i) => {
              const dayJobs = getJobsForDay(day);
              const isToday = isSameDay(day, new Date());
              const isCurrentMonth = isSameMonth(day, currentDate);

              return (
                <div 
                  key={i} 
                  onClick={() => setSelectedDate(day)}
                  className={`min-h-[135px] max-h-[160px] bg-white p-3 flex flex-col justify-between transition-all cursor-pointer hover:bg-slate-50/50 group relative ${
                    !isCurrentMonth ? 'bg-slate-50/20 opacity-45 cursor-not-allowed select-none bg-[linear-gradient(45deg,#fafafb_25%,transparent_25%,transparent_50%,#fafafb_50%,#fafafb_75%,transparent_75%,transparent)] bg-[size:10px_10px]' : ''
                  } ${
                    isToday ? 'bg-brand-50/10' : ''
                  }`}
                >
                  {/* Today top glow accent bar */}
                  {isToday && (
                    <div className="absolute top-0 left-0 right-0 h-0.5 bg-brand-500 rounded-t-sm" />
                  )}

                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-xs font-semibold w-7 h-7 flex items-center justify-center rounded-sm transition-colors ${
                      isToday 
                        ? 'bg-brand-600 text-white font-bold' 
                        : 'text-slate-600 group-hover:bg-slate-100'
                    }`}>
                      {format(day, 'd')}
                    </span>
                    
                    {dayJobs.length > 0 && (
                      <span className="text-[9px] font-bold text-brand-600 bg-brand-50/80 border border-brand-100/50 px-1.5 py-0.5 rounded shadow-[0_1.5px_3px_rgba(14,165,233,0.04)]">
                        {dayJobs.length} {dayJobs.length === 1 ? 'job' : 'jobs'}
                      </span>
                    )}
                  </div>

                  {/* Day schedule chips preview list */}
                  <div className="flex-1 space-y-1.5 overflow-y-auto max-h-[90px] no-scrollbar mt-1">
                    {dayJobs.slice(0, 3).map(job => (
                      <MonthJobChip 
                        key={job.id} 
                        job={job} 
                        tState={tState}
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/jobs/${job.id}`);
                        }} 
                      />
                    ))}
                    {dayJobs.length > 3 && (
                      <div className="text-[8px] font-bold text-slate-400 pl-1">
                        + {dayJobs.length - 3} more jobs
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── Week View Redesign ─── */}
      {!loading && view === 'week' && (
        <div className="overflow-x-auto -mx-6 px-6">
          <div className="grid grid-cols-7 gap-4 min-w-[1000px] pb-4">
            {weekDays.map((day, i) => {
              const dayJobs = getJobsForDay(day);
              const isToday = isSameDay(day, new Date());

              return (
                <div 
                  key={i} 
                  className={`flex flex-col rounded-md border bg-white transition-all ${
                    isToday 
                      ? 'border-brand-300 ring-1 ring-brand-500/20 bg-brand-50/10' 
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {/* Swimlane Day Header */}
                  <div className={`px-4 py-3.5 text-center border-b flex flex-col items-center justify-center ${
                    isToday ? 'bg-brand-50 border-brand-200' : 'bg-slate-50/50 border-slate-100'
                  }`}>
                    <div className={`text-[10px] font-bold uppercase tracking-widest ${isToday ? 'text-brand-650' : 'text-slate-400'}`}>
                      {format(day, 'EEE')}
                    </div>
                    <div className={`text-2xl font-semibold mt-1 tracking-tight ${isToday ? 'text-brand-800' : 'text-slate-800'}`}>
                      {format(day, 'd')}
                    </div>
                  </div>
                  
                  {/* Timeline Cards Area */}
                  <div className="p-3.5 flex-1 space-y-3 min-h-[220px] overflow-y-auto max-h-[500px] bg-slate-50/10">
                    {dayJobs.length > 0 ? (
                      dayJobs.map(job => (
                        <WeekJobCard 
                          key={job.id} 
                          job={job} 
                          onClick={() => router.push(`/jobs/${job.id}`)} 
                        />
                      ))
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-center py-10 opacity-50">
                        <CalendarOff size={22} className="text-slate-300 mb-1.5" />
                        <span className="text-[10px] font-semibold text-slate-400">Available</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── Selected Day Popup Details Dialog ─── */}
      <Dialog open={!!selectedDate} onOpenChange={(open) => !open && setSelectedDate(null)}>
        <DialogContent className="sm:max-w-lg p-0 overflow-hidden bg-white rounded-md border border-slate-200">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50">
            <DialogTitle className="text-lg font-semibold font-heading text-slate-900 flex items-center gap-2">
              <Calendar className="text-brand-600 h-5 w-5" /> 
              {selectedDate ? t('jobsOn', { date: format(selectedDate, 'MMMM d, yyyy') }) : ''}
            </DialogTitle>
            <DialogDescription className="text-slate-500 mt-1 font-medium text-xs">
              {selectedDate && t('jobsCount', { count: getJobsForDay(selectedDate).length })}
            </DialogDescription>
          </div>
          
          <div className="p-6 max-h-[60vh] overflow-y-auto bg-slate-50/15 space-y-3">
            {selectedDate && getJobsForDay(selectedDate).length > 0 ? (
              <div className="space-y-3">
                {getJobsForDay(selectedDate).map((job) => (
                  <WeekJobCard 
                    key={job.id} 
                    job={job} 
                    onClick={() => {
                      setSelectedDate(null);
                      router.push(`/jobs/${job.id}`);
                    }} 
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center opacity-70">
                <CalendarOff size={32} className="text-slate-300 mb-3" />
                <h4 className="text-slate-650 font-semibold text-sm mb-1">{t('noJobsScheduled')}</h4>
                <p className="text-xs text-slate-400">{t('noJobsAssigned')}</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Compact job chip inside month cells
function MonthJobChip({ job, onClick, tState }: { job: any, onClick: (e: React.MouseEvent) => void, tState?: any }) {
  const config = stateConfig[job.state] || stateConfig.Created;
  return (
    <div 
      onClick={onClick} 
      className={`px-2 py-1 text-[9px] rounded-sm border ${config.bg} ${config.text} ${config.border} flex flex-col gap-0.5 truncate cursor-pointer hover:border-slate-300 transition-all duration-200`}
    >
      <div className="font-semibold flex items-center justify-between">
        <span className="truncate">{format(new Date(job.scheduledStart), 'h:mm a')}</span>
        <span className={`w-1 h-1 rounded-full ${config.dot} shrink-0`} />
      </div>
      <span className="truncate font-medium">{job.jobType?.name}</span>
    </div>
  );
}

// Detailed job card inside week columns
function WeekJobCard({ job, onClick }: { job: any, onClick: () => void }) {
  const t = useTranslations('Schedules');
  const tState = useTranslations('JobStates');
  const config = stateConfig[job.state] || stateConfig.Created;

  return (
    <div 
      onClick={onClick} 
      className="p-3.5 rounded-md border border-slate-200 bg-white hover:border-brand-500/40 hover:-translate-y-0.5 transition-all duration-200 space-y-2.5 group cursor-pointer"
    >
      {/* Title + State */}
      <div className="flex items-start justify-between gap-1.5">
        <span className="text-[11px] font-semibold text-slate-800 leading-tight line-clamp-2">
          {job.jobType?.name}
        </span>
        <span className={`${config.bg} ${config.text} ${config.border} shrink-0 inline-flex items-center gap-1 text-[8px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded border leading-none`}>
          <span className={`w-1 h-1 rounded-full ${config.dot}`} />
          {tState(job.state)}
        </span>
      </div>

      {/* Meta details with icons */}
      <div className="space-y-1.5 pt-1.5 border-t border-slate-50 text-[10px] text-slate-500 font-medium">
        <div className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <span>{format(new Date(job.scheduledStart), 'h:mm a')}</span>
        </div>
        <div className="flex items-center gap-1.5 min-w-0">
          <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <span className="truncate">{job.outlet?.name}</span>
        </div>
        <div className="flex items-center gap-1.5 min-w-0">
          <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <span className={`truncate ${job.technician?.name ? 'text-slate-700 font-semibold' : 'text-slate-450 italic'}`}>
            {job.technician?.name || t('unassigned')}
          </span>
        </div>
      </div>
    </div>
  );
}
