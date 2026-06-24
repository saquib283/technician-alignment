'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Loader2, Building, Phone, User,
  CheckCircle2, ChevronRight, Search, Clock, UserCheck, CircleCheckBig,
  CalendarClock, Briefcase, MapPin, ArrowRight, Plus, Shield,
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from '@/components/ui/input';
import { useTranslations } from 'next-intl';
import { useSession } from 'next-auth/react';

export default function MyVendorsPage() {
  const t = useTranslations('ExternalTechs');
  const tState = useTranslations('JobStates');
  const tJobs = useTranslations('JobsBoard');
  const [searchTerm, setSearchTerm] = useState('');
  
  const { data: session } = useSession();
  const isOutlet = session?.user?.role === 'outlet';

  const { data: jobs, isLoading } = useQuery({
    queryKey: ['external-jobs'],
    queryFn: () => api.get<any[]>('/jobs'),
  });

  if (isLoading || session === undefined) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-brand-500" />
      </div>
    );
  }



  const externalJobs = jobs?.filter(job =>
    job.isExternal &&
    (
      !searchTerm ||
      job.externalTechnician?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.externalTechnician?.companyName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.jobType?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.id.toLowerCase().includes(searchTerm.toLowerCase())
    )
  ) || [];

  const awaitingJobs = externalJobs.filter(j => j.state === 'QRIssued' || j.state === 'Assigned' || j.state === 'Created');
  const activeJobs = externalJobs.filter(j => ['Onboarded', 'EnRoute', 'OnSite', 'InProgress'].includes(j.state));
  const completedJobs = externalJobs.filter(j => ['Completed', 'AwaitingRating'].includes(j.state));

  return (
    <div className="-m-4 md:-m-8 p-4 md:p-8 min-h-[calc(100vh-2rem)] bg-transparent text-slate-900">
      {/* ─── Header ─── */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{t('title') || 'My External Techs'}</h1>
          <p className="text-sm text-slate-500 mt-1">
            {t('description') || 'Manage and track your external technicians and their jobs.'}
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-72">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <Input
              type="text"
              placeholder={t('searchVendor')}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full h-10 ps-10 rounded-lg bg-white border-slate-200"
            />
          </div>
          {!isOutlet && (
            <Button asChild className="gap-2 bg-brand-600 hover:bg-brand-700 text-white h-10 px-5 rounded-lg shrink-0">
              <Link href="/jobs/assign-vendor">
                <Plus size={16} strokeWidth={2} /> {t('assignVendor') || 'Assign External Tech'}
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* ─── Tabs ─── */}
      <Tabs defaultValue="awaiting" className="w-full">
        <TabsList className="w-full max-w-md bg-white p-1 rounded-lg h-auto mb-6 flex border border-slate-200">
          <TabsTrigger
            value="awaiting"
            className="flex-1 rounded-md py-2 text-sm font-medium transition-all data-active:bg-amber-50 data-active:text-amber-700"
          >
            <Clock size={14} className="me-1.5 hidden sm:inline-block" />
            {t('awaitingTab')} ({awaitingJobs.length})
          </TabsTrigger>
          <TabsTrigger
            value="active"
            className="flex-1 rounded-md py-2 text-sm font-medium transition-all data-active:bg-blue-50 data-active:text-blue-700"
          >
            <UserCheck size={14} className="me-1.5 hidden sm:inline-block" />
            {t('activeTab')} ({activeJobs.length})
          </TabsTrigger>
          <TabsTrigger
            value="completed"
            className="flex-1 rounded-md py-2 text-sm font-medium transition-all data-active:bg-emerald-50 data-active:text-emerald-700"
          >
            <CircleCheckBig size={14} className="me-1.5 hidden sm:inline-block" />
            {t('completedTab')} ({completedJobs.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="awaiting" className="mt-0">
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {awaitingJobs.length === 0 ? (
              <EmptyState
                icon={<Clock size={28} className="text-amber-400" />}
                title={t('allClear')}
                message={t('noExternalJobsAwaiting')}
              />
            ) : (
              awaitingJobs.map(job => <AwaitingJobCard key={job.id} job={job} />)
            )}
          </div>
        </TabsContent>

        <TabsContent value="active" className="mt-0">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {activeJobs.length === 0 ? (
              <EmptyState
                icon={<UserCheck size={28} className="text-blue-400" />}
                title={t('noActiveVendors')}
                message={t('noVendorsActiveOnSite')}
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {activeJobs.map(job => <VendorRow key={job.id} job={job} />)}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="completed" className="mt-0">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {completedJobs.length === 0 ? (
              <EmptyState
                icon={<CircleCheckBig size={28} className="text-emerald-400" />}
                title={t('noCompletedJobs')}
                message={t('noCompletedExternalJobs')}
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {completedJobs.map(job => <VendorRow key={job.id} job={job} />)}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ──────────────────────────── Components ────────────────────────────

function EmptyState({ icon, title, message }: { icon: React.ReactNode; title: string; message: string }) {
  return (
    <div className="col-span-full py-20 text-center flex flex-col items-center">
      <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-bold text-slate-800">{title}</h3>
      <p className="text-slate-500 mt-1 max-w-sm text-sm">{message}</p>
    </div>
  );
}

function AwaitingJobCard({ job }: { job: any }) {
  const t = useTranslations('ExternalTechs');
  const tJobs = useTranslations('JobsBoard');
  const shortId = job.id.slice(-8).toUpperCase();
  const scheduledDate = job.scheduledStart
    ? new Date(job.scheduledStart).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : null;
  const createdDate = new Date(job.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  
  const priorityStyles: Record<string, string> = {
    Low: "bg-slate-50 text-slate-600 border-slate-200",
    Medium: "bg-blue-50 text-blue-700 border-blue-200",
    High: "bg-orange-50 text-orange-700 border-orange-200",
    Urgent: "bg-red-50 text-red-700 border-red-200",
  };
  const pStyle = priorityStyles[job.priority] || priorityStyles.Medium;

  return (
    <Card className="rounded-2xl border border-slate-200 shadow-sm overflow-hidden group hover:shadow-md hover:border-brand-200 transition-all duration-200 flex flex-col bg-white">
      <div className="h-1 bg-gradient-to-r from-amber-400 via-amber-300 to-orange-400" />

      <CardHeader className="pb-3 pt-5 px-5">
        <div className="flex justify-between items-center gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500" />
            </span>
            <Badge className="bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 uppercase tracking-wider text-[10px] font-bold px-2 py-0.5 shrink-0">
              {t('awaitingVendor')}
            </Badge>
          </div>
          <span className="text-[11px] font-mono text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md truncate" title={job.id}>
            #{shortId}
          </span>
        </div>

        <CardTitle className="text-lg font-bold text-slate-900 truncate">
          {job.jobType?.name || tJobs('unknown')}
        </CardTitle>

        <p className="text-slate-500 line-clamp-2 text-sm mt-1.5 leading-relaxed">
          {job.description}
        </p>
      </CardHeader>

      <CardContent className="pt-0 px-5 pb-5 mt-auto space-y-4">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
          {scheduledDate ? (
            <span className="flex items-center gap-1">
              <CalendarClock size={13} className="text-slate-400" /> {scheduledDate}
            </span>
          ) : (
            <span className="flex items-center gap-1">
              <Clock size={13} className="text-slate-400" /> {createdDate}
            </span>
          )}
          {job.outlet?.name && (
            <span className="flex items-center gap-1 truncate max-w-[120px]" title={job.outlet.name}>
              <MapPin size={13} className="text-slate-400 shrink-0" /> {job.outlet.name}
            </span>
          )}
          {job.priority && (
            <span className={`px-2 py-0.5 rounded-md border font-semibold text-[10px] uppercase tracking-wider ${pStyle} ms-auto shrink-0`}>
              {tJobs(job.priority.toLowerCase())}
            </span>
          )}
        </div>

        {/* Vendor placeholder */}
        <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center shrink-0">
            <User className="text-slate-400" size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-700">{t('vendorNotAssigned')}</p>
            <p className="text-xs text-slate-400">{t('physicalOnboardingRequired')}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function VendorRow({ job }: { job: any }) {
  const t = useTranslations('ExternalTechs');
  const tState = useTranslations('JobStates');
  const tJobs = useTranslations('JobsBoard');
  const tech = job.externalTechnician;
  const shortId = job.id.slice(-8).toUpperCase();

  const statusConfig: Record<string, { bg: string; text: string; dot: string; accent: string }> = {
    Completed:       { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', accent: 'bg-emerald-500' },
    AwaitingRating:  { bg: 'bg-amber-50',   text: 'text-amber-700',  dot: 'bg-amber-500',   accent: 'bg-amber-500' },
    InProgress:      { bg: 'bg-blue-50',    text: 'text-blue-700',   dot: 'bg-blue-500',    accent: 'bg-blue-500' },
    Onboarded:       { bg: 'bg-indigo-50',  text: 'text-indigo-700', dot: 'bg-indigo-500',  accent: 'bg-indigo-500' },
    EnRoute:         { bg: 'bg-sky-50',     text: 'text-sky-700',    dot: 'bg-sky-500',     accent: 'bg-sky-500' },
    OnSite:          { bg: 'bg-violet-50',  text: 'text-violet-700', dot: 'bg-violet-500',  accent: 'bg-violet-500' },
  };
  const status = statusConfig[job.state] || { bg: 'bg-slate-50', text: 'text-slate-700', dot: 'bg-slate-400', accent: 'bg-slate-400' };

  const priorityStyles: Record<string, string> = {
    Low: "bg-slate-50 text-slate-600 border-slate-200",
    Medium: "bg-blue-50 text-blue-700 border-blue-200",
    High: "bg-orange-50 text-orange-700 border-orange-200",
    Urgent: "bg-red-50 text-red-700 border-red-200",
  };
  const pStyle = priorityStyles[job.priority] || priorityStyles.Medium;

  return (
    <div className="flex items-stretch">
      <div className={`w-1 ${status.accent} shrink-0`} />

      <div className="flex-1 p-4 sm:p-5 hover:bg-slate-50/50 transition-colors flex flex-col sm:flex-row items-start sm:items-center gap-4 min-w-0">
        <div className="flex items-center gap-3.5 flex-1 min-w-0">
          <div className="relative shrink-0">
            <Avatar className="h-12 w-12 border-2 border-white shadow-sm ring-1 ring-slate-200">
              <AvatarImage src={tech?.selfieUrl || undefined} className="object-cover" />
              <AvatarFallback className="bg-gradient-to-br from-slate-100 to-slate-200 text-slate-600 font-bold text-sm">
                {tech?.name ? tech.name.substring(0, 2).toUpperCase() : <User size={18} />}
              </AvatarFallback>
            </Avatar>
          </div>

          <div className="min-w-0">
            <h4 className="text-sm font-bold text-slate-900 truncate">
              {tech?.name || t('unknownVendor')}
            </h4>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5 text-xs text-slate-500">
              {tech?.companyName && (
                <span className="flex items-center gap-1 truncate">
                  <Building size={12} className="text-slate-400 shrink-0" /> {tech.companyName}
                </span>
              )}
              {tech?.phone && (
                <span className="flex items-center gap-1">
                  <Phone size={12} className="text-slate-400 shrink-0" /> {tech.phone}
                </span>
              )}
              {job.outlet?.name && (
                <span className="flex items-center gap-1 truncate hidden sm:flex">
                  <MapPin size={12} className="text-slate-400 shrink-0" /> {job.outlet.name}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto shrink-0">
          <div className="hidden lg:flex flex-col items-end me-2 text-end">
            <div className="flex items-center gap-2">
              {job.priority && (
                <span className={`px-1.5 py-0.5 rounded border font-bold text-[9px] uppercase tracking-widest ${pStyle}`}>
                  {tJobs(job.priority.toLowerCase())}
                </span>
              )}
              <p className="text-xs font-semibold text-slate-800 truncate max-w-[140px]">{job.jobType?.name}</p>
            </div>
            <p className="text-[11px] text-slate-400 font-mono mt-0.5">#{shortId}</p>
          </div>

          <Badge className={`${status.bg} ${status.text} px-2.5 py-1 uppercase tracking-wider text-[10px] font-bold border-0 flex items-center gap-1.5 shrink-0`}>
            <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
            {tState(job.state)}
          </Badge>

          <div className="flex items-center gap-1.5 ms-auto sm:ms-0">
            <Button asChild variant="ghost" size="icon" className="text-slate-400 hover:text-brand-600 h-9 w-9">
              <Link href={`/jobs/${job.id}`} prefetch={false}>
                <ChevronRight className="rtl:rotate-180" size={18} />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
