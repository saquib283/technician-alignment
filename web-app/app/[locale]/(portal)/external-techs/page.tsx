'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Loader2, ShieldCheck, Building, QrCode, Phone, User,
  CheckCircle2, ChevronRight, Search, Clock, UserCheck, CircleCheckBig,
  CalendarClock, Briefcase, MapPin, Fingerprint, Plus, AlertCircle, RefreshCw
} from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from '@/components/ui/input';

import { useTranslations } from 'next-intl';

export default function ExternalTechsPage() {
  const t = useTranslations('ExternalTechs');
  const tState = useTranslations('JobStates');
  const tJobs = useTranslations('JobsBoard');
  const [searchTerm, setSearchTerm] = useState('');

  const { data: jobs, isLoading } = useQuery({
    queryKey: ['external-jobs'],
    queryFn: () => api.get<any[]>('/jobs'),
  });

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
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
    <div className="flex flex-col h-full animate-fade-in relative bg-white/80 backdrop-blur-md rounded-2xl border border-slate-200/50 shadow-[0_8px_30px_rgba(15,23,42,0.04)] overflow-hidden">
      {/* ─── Header & Search ─── */}
      <div className="flex flex-col p-6 border-b border-slate-200/40 bg-white/60 backdrop-blur-md z-10 shrink-0">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold font-heading tracking-tight text-slate-900">{t('title')}</h1>
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide uppercase bg-brand-50 text-brand-600 border border-brand-100 shadow-[0_2px_4px_rgba(14,165,233,0.04)]">
                <RefreshCw size={10} className={isLoading ? "animate-spin" : ""} />
                Live
              </div>
            </div>
            <p className="text-sm text-slate-500 mt-1">{t('description')}</p>
          </div>

          <div className="relative w-full sm:w-80 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-brand-500 transition-colors" size={14} />
            <Input
              type="text"
              placeholder={t('searchVendor')}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full h-10 pl-9 text-xs bg-white border border-slate-200/80 rounded-xl focus:outline-none focus:ring-4 focus:ring-brand-500/10 focus:border-brand-500 transition-all placeholder:text-slate-400 shadow-[0_2px_4px_rgba(0,0,0,0.01)]"
            />
          </div>
        </div>
        
        {/* ─── Slim Summary Metrics ─── */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <SlimMetric icon={<Briefcase size={14} />} label={t('totalExternal')} value={externalJobs.length} />
          <SlimMetric icon={<Clock size={14} />} label={t('awaiting')} value={awaitingJobs.length} />
          <SlimMetric icon={<UserCheck size={14} />} label={t('activeOnSite')} value={activeJobs.length} />
          <SlimMetric icon={<CheckCircle2 size={14} />} label={t('completed')} value={completedJobs.length} />
        </div>
      </div>

      {/* ─── Main Content Area ─── */}
      <div className="flex-1 overflow-auto flex flex-col bg-slate-50/30">
        <Tabs defaultValue="awaiting" className="flex flex-col h-full w-full">
          <div className="border-b border-slate-200 bg-white px-6 pt-2 shrink-0 sticky top-0 z-10">
            <TabsList className="h-10 p-0 bg-transparent border-none gap-8 flex">
              <TabsTrigger
                value="awaiting"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-brand-600 data-[state=active]:bg-transparent data-[state=active]:shadow-none px-2 py-2 text-sm font-semibold text-slate-500 data-[state=active]:text-brand-700 transition-colors"
              >
                {t('awaitingTab')} <span className="ml-2 text-xs bg-slate-100 px-2 py-0.5 rounded-full text-slate-600 font-bold">{awaitingJobs.length}</span>
              </TabsTrigger>
              <TabsTrigger
                value="active"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600 data-[state=active]:bg-transparent data-[state=active]:shadow-none px-2 py-2 text-sm font-semibold text-slate-500 data-[state=active]:text-blue-700 transition-colors"
              >
                {t('activeTab')} <span className="ml-2 text-xs bg-slate-100 px-2 py-0.5 rounded-full text-slate-600 font-bold">{activeJobs.length}</span>
              </TabsTrigger>
              <TabsTrigger
                value="completed"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-emerald-600 data-[state=active]:bg-transparent data-[state=active]:shadow-none px-2 py-2 text-sm font-semibold text-slate-500 data-[state=active]:text-emerald-700 transition-colors"
              >
                {t('completedTab')} <span className="ml-2 text-xs bg-slate-100 px-2 py-0.5 rounded-full text-slate-600 font-bold">{completedJobs.length}</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="flex-1 overflow-auto">
            <TabsContent value="awaiting" className="m-0 h-full p-6">
              {awaitingJobs.length === 0 ? (
                <EmptyTableState message={t('noExternalJobsAwaiting')} />
              ) : (
                <div className="grid gap-3">
                  {awaitingJobs.map(job => <AwaitingJobRow key={job.id} job={job} t={t} tJobs={tJobs} />)}
                </div>
              )}
            </TabsContent>

            <TabsContent value="active" className="m-0 h-full p-6">
              {activeJobs.length === 0 ? (
                <EmptyTableState message={t('noVendorsActiveOnSite')} />
              ) : (
                <div className="grid gap-3">
                  {activeJobs.map(job => <VendorRow key={job.id} job={job} t={t} tState={tState} tJobs={tJobs} />)}
                </div>
              )}
            </TabsContent>

            <TabsContent value="completed" className="m-0 h-full p-6">
              {completedJobs.length === 0 ? (
                <EmptyTableState message={t('noCompletedExternalJobs')} />
              ) : (
                <div className="grid gap-3">
                  {completedJobs.map(job => <VendorRow key={job.id} job={job} t={t} tState={tState} tJobs={tJobs} />)}
                </div>
              )}
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
}

// ──────────────────────────── Components ────────────────────────────

function SlimMetric({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="flex items-center gap-2.5 bg-white border border-slate-200 rounded-lg px-3 py-1.5 shadow-sm">
      <div className="text-slate-400">{icon}</div>
      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{label}</span>
      <span className="text-sm font-black text-slate-800 ml-1 bg-slate-100 px-2 py-0.5 rounded-md">{value}</span>
    </div>
  );
}

function EmptyTableState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-full p-12 text-center bg-white rounded-xl border border-slate-200 border-dashed">
      <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
        <Briefcase size={28} className="text-slate-300" />
      </div>
      <p className="text-slate-600 font-bold text-lg">{message}</p>
      <p className="text-slate-400 font-medium mt-1">Check back later or adjust your search.</p>
    </div>
  );
}

const priorityStyles: Record<string, string> = {
  Low: "text-slate-700 bg-slate-50 ring-slate-600/20",
  Medium: "text-blue-700 bg-blue-50 ring-blue-600/20",
  High: "text-orange-700 bg-orange-50 ring-orange-600/20",
  Urgent: "text-red-700 bg-red-50 ring-red-600/20",
};

function AwaitingJobRow({ job, t, tJobs }: { job: any, t: any, tJobs: any }) {
  const shortId = job.id.slice(-8).toUpperCase();
  const scheduledDate = job.scheduledStart
    ? new Date(job.scheduledStart).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : null;
  const pStyle = priorityStyles[job.priority] || priorityStyles.Medium;

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center p-4 bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all gap-4 group">
      <div className="flex items-center gap-4 w-full sm:w-auto shrink-0">
        <div className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
        <div className="flex flex-col">
          <span className="text-xs font-mono font-bold text-slate-500 group-hover:text-brand-600 transition-colors">#{shortId}</span>
          {job.priority && (
            <span className={`text-[9px] font-bold px-2 py-0.5 rounded mt-1 ring-1 ring-inset uppercase w-max ${pStyle}`}>
              {tJobs(job.priority.toLowerCase())}
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 min-w-0 sm:pl-4 sm:border-l sm:border-slate-100">
        <h4 className="text-sm font-bold text-slate-800 truncate">{job.jobType?.name || tJobs('unknown')}</h4>
        <div className="flex items-center gap-2 mt-1">
          <MapPin size={12} className="text-slate-400" />
          <p className="text-xs font-medium text-slate-500 truncate">{job.outlet?.name} &bull; {job.outlet?.city}</p>
        </div>
      </div>

      <div className="w-full sm:w-auto shrink-0 text-left sm:text-right sm:pl-4 sm:border-l sm:border-slate-100">
        {scheduledDate ? (
          <span className="text-xs font-semibold text-slate-600 flex items-center sm:justify-end gap-1.5 bg-slate-50 px-2 py-1 rounded-md">
            <CalendarClock size={14} className="text-brand-600" /> {scheduledDate}
          </span>
        ) : (
          <span className="text-xs font-medium text-slate-400 bg-slate-50 px-2 py-1 rounded-md">Not scheduled</span>
        )}
      </div>

      <div className="shrink-0 w-full sm:w-auto mt-4 sm:mt-0 flex justify-end">
        {(job.state === 'QRIssued' || job.state === 'Assigned' || job.state === 'Created') && (
          <Button asChild size="sm" className="h-9 px-4 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-lg shadow-sm">
            <Link href={`/external-techs/${job.id}/onboard`}>
              <QrCode size={14} className="mr-2" />
              {t('startOnboarding')}
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}

function VendorRow({ job, t, tState, tJobs }: { job: any, t: any, tState: any, tJobs: any }) {
  const tech = job.externalTechnician;
  const isVerified = tech?.isVerified;
  const shortId = job.id.slice(-8).toUpperCase();
  const pStyle = priorityStyles[job.priority] || priorityStyles.Medium;

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center p-4 bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all gap-4 group">
      <div className="flex flex-col w-full sm:w-28 shrink-0">
        <span className="text-xs font-mono font-bold text-slate-500 group-hover:text-brand-600 transition-colors">#{shortId}</span>
        <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase mt-1 truncate">{tState(job.state)}</span>
      </div>

      <div className="flex items-center gap-3 flex-1 min-w-0 sm:border-l sm:border-slate-100 sm:pl-4">
        <Avatar className="h-10 w-10 shrink-0 rounded-lg shadow-sm border border-slate-200">
          <AvatarImage src={tech?.selfieUrl || undefined} className="object-cover" />
          <AvatarFallback className="bg-slate-50 text-slate-600 font-bold text-xs rounded-lg">
            {tech?.name ? tech.name.substring(0, 2).toUpperCase() : <User size={16} className="text-slate-400" />}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-bold text-slate-800 truncate">{tech?.name || t('unknownVendor')}</h4>
            {isVerified && <UserCheck size={18} className="text-blue-600 mr-2" />}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 mt-0.5 truncate">
            {tech?.companyName && <span className="truncate flex items-center gap-1"><Building size={10} /> {tech.companyName}</span>}
            {tech?.companyName && tech?.phone && <span className="text-slate-300">&bull;</span>}
            {tech?.phone && <span className="flex items-center gap-1"><Phone size={10} /> {tech.phone}</span>}
          </div>
        </div>
      </div>

      <div className="flex-1 min-w-0 hidden md:block sm:border-l sm:border-slate-100 sm:pl-4">
        <h4 className="text-sm font-bold text-slate-800 truncate">{job.jobType?.name}</h4>
        <div className="flex items-center gap-1.5 mt-0.5 text-xs font-medium text-slate-500">
          <MapPin size={12} className="text-slate-400" />
          <span className="truncate">{job.outlet?.name}</span>
        </div>
      </div>

      <div className="w-24 shrink-0 hidden sm:block">
        {job.priority && (
          <span className={`text-[9px] font-bold px-2 py-0.5 rounded ring-1 ring-inset uppercase ${pStyle}`}>
            {tJobs(job.priority.toLowerCase())}
          </span>
        )}
      </div>

      <div className="shrink-0 flex items-center justify-end gap-2 w-full sm:w-auto mt-4 sm:mt-0 sm:border-l sm:border-slate-100 sm:pl-4">
        {isVerified && tech?.idPhotoUrl && (
          <IDVerificationDialog tech={tech} t={t} />
        )}
        <Button asChild variant="outline" size="sm" className="h-9 px-3 font-semibold text-slate-600 bg-white hover:text-brand-600 hover:border-brand-200 hover:bg-brand-50 transition-colors">
          <Link href={`/jobs/${job.id}`} prefetch={false}>
            View <ChevronRight size={14} className="ml-1" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

function IDVerificationDialog({ tech, t }: { tech: any, t: any }) {
  return (
    <Dialog>
      <DialogTrigger className="inline-flex items-center justify-center whitespace-nowrap rounded-md h-9 px-3 text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition-colors">
          <Fingerprint size={14} className="mr-1.5 text-slate-400" /> ID
      </DialogTrigger>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden bg-white border-0 shadow-2xl rounded-2xl">
        <div className="bg-slate-50/50 border-b border-slate-100 p-5">
          <DialogTitle className="font-black text-sm text-slate-800 flex items-center gap-2 m-0">
            <ShieldCheck size={18} className="text-emerald-500" />
            {t('verifiedIdentity')}
          </DialogTitle>
        </div>
        <div className="p-5 space-y-5">
          <div className="flex items-center gap-4 bg-white border border-slate-100 rounded-xl p-3 shadow-sm">
            <Avatar className="h-14 w-14 rounded-lg">
              <AvatarImage src={tech.selfieUrl} className="object-cover" />
              <AvatarFallback className="text-slate-400 bg-slate-50 rounded-lg"><User size={24} /></AvatarFallback>
            </Avatar>
            <div>
              <p className="text-base font-bold text-slate-900 leading-tight">{tech.name}</p>
              <p className="text-xs font-semibold text-slate-500 mt-1 flex items-center gap-1.5"><Building size={12}/>{tech.companyName || 'Independent'}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 shadow-sm">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mb-1"><Phone size={12}/>{t('phone')}</p>
              <p className="font-bold text-slate-800 text-sm">{tech.phone}</p>
            </div>
            {tech.idNumber && (
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 shadow-sm">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mb-1"><Fingerprint size={12}/>{tech.idType || 'ID'} {t('number')}</p>
                <p className="font-bold text-slate-800 text-sm font-mono">{tech.idNumber}</p>
              </div>
            )}
          </div>
          <div className="bg-slate-100/50 rounded-xl p-2 border border-slate-200 flex items-center justify-center h-48 shadow-inner overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={tech.idPhotoUrl} alt={t('verifiedIdAlt')} className="max-w-full max-h-full object-contain rounded-lg" />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
