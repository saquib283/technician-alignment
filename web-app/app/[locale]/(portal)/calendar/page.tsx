'use client';

import React, { useMemo, useState } from 'react';
import { Calendar, momentLocalizer, Views } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Job } from '@/types';
import { Loader2, Calendar as CalendarIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const localizer = momentLocalizer(moment);

export default function CalendarDashboard() {
  const t = useTranslations('Dashboard');
  const router = useRouter();
  
  const { data: jobs = [], isLoading } = useQuery<Job[]>({
    queryKey: ['calendar-jobs'],
    queryFn: () => api.get('/jobs?limit=500'),
  });

  const events = useMemo(() => {
    return jobs
      .filter(j => j.scheduledStart && j.scheduledEnd)
      .map(job => ({
        id: job.id,
        title: `${job.jobType?.name} @ ${job.outlet?.name}`,
        start: new Date(job.scheduledStart!),
        end: new Date(job.scheduledEnd!),
        resource: job,
      }));
  }, [jobs]);

  const eventStyleGetter = (event: any) => {
    const job = event.resource as Job;
    let backgroundColor = '#3b82f6'; // blue (InProgress / Default)
    
    if (job.state === 'Completed') backgroundColor = '#10b981'; // emerald
    else if (job.state === 'Cancelled') backgroundColor = '#ef4444'; // red
    else if (job.state === 'Created' || job.state === 'Assigned') backgroundColor = '#f59e0b'; // amber
    
    if (job.isOverdue && job.state !== 'Completed') {
      backgroundColor = '#b91c1c'; // dark red if overdue
    }

    return {
      style: {
        backgroundColor,
        borderRadius: '8px',
        opacity: 0.9,
        color: 'white',
        border: '0px',
        display: 'block',
        fontSize: '12px',
        fontWeight: 600,
      }
    };
  };

  const handleSelectEvent = (event: any) => {
    router.push(`/jobs/${event.id}`);
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-2rem)] w-full max-w-7xl mx-auto py-8 space-y-8 px-4 sm:px-6">
      <Card className="flex-1 rounded-3xl border-0 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.06)] bg-white/90 backdrop-blur-xl flex flex-col overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-slate-100/50 mb-4 px-8 pt-8">
          <CardTitle className="text-xl font-bold font-heading text-slate-700 flex items-center gap-2">
            <div className="p-2 rounded-xl bg-brand-100 text-brand-600">
              <CalendarIcon size={20} />
            </div>
            Global Schedule Calendar
          </CardTitle>
        </CardHeader>
        <CardContent className="px-8 pb-8 flex-1 h-full min-h-[600px]">
          <Calendar
            localizer={localizer}
            events={events}
            startAccessor="start"
            endAccessor="end"
            style={{ height: '100%', minHeight: 600 }}
            defaultView={Views.WEEK}
            views={[Views.MONTH, Views.WEEK, Views.DAY, Views.AGENDA]}
            eventPropGetter={eventStyleGetter}
            onSelectEvent={handleSelectEvent}
            tooltipAccessor={(e: any) => `${e.title}\nTech: ${e.resource?.technician?.name || 'Unassigned'}\nState: ${e.resource?.state}`}
          />
        </CardContent>
      </Card>
    </div>
  );
}
