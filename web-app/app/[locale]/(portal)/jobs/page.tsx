'use client';

import { useState, useMemo } from 'react';
import { Job, JobState } from '@/types';
import { api } from '@/lib/api';
import { JobFilters } from './components/job-filters';
import { getJobStateBadgeColors } from '@/lib/theme-utils';
import { useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { updateJobStateAction, submitRatingAction } from '@/actions/jobs';
import { useQueryClient, useMutation, useQuery } from '@tanstack/react-query';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { LayoutGrid, Building, Truck, Briefcase, Activity, Clock, AlertTriangle, PlusCircle } from 'lucide-react';

// Subcomponents
import { JobsHeader } from './components/jobs-header';
import { ActionRequiredSection } from './components/action-required-section';
import { RatingDialog } from './components/rating-dialog';
import { JobBoardTable } from './components/job-table';

export default function JobBoardPage() {
  const t = useTranslations('JobsBoard');
  const queryClient = useQueryClient();
  
  // Layout and Filters
  const [layoutMode, setLayoutMode] = useState<'table' | 'grid'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [stateFilter, setStateFilter] = useState<JobState | 'All'>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Internal' | 'ExternalTech' | 'Vendor'>('All');
  const [ratingJobId, setRatingJobId] = useState<string | null>(null);
  const [ratingValue, setRatingValue] = useState(0);
  const [ratingComment, setRatingComment] = useState('');
  const [actionModalOpen, setActionModalOpen] = useState(false);

  const { data: session } = useSession();
  const isOutlet = session?.user?.role === 'outlet';
  const locale = typeof window !== 'undefined' ? window.location.pathname.split('/')[1] || 'en' : 'en';

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  const { data: jobs = [], isLoading, isFetching } = useQuery<Job[]>({
    queryKey: ['jobs'],
    queryFn: () => api.get('/jobs?limit=500'),
    refetchInterval: 5000,
  });

  const filteredJobs = useMemo(() => {
    return jobs.filter(job => {
      // Type filter
      if (typeFilter === 'Internal' && job.isExternal) return false;
      if (typeFilter === 'ExternalTech' && (!job.isExternal || !job.externalTechnician)) return false;
      if (typeFilter === 'Vendor' && (!job.isExternal || !job.vendorId)) return false;
      
      // State filter
      if (stateFilter !== 'All' && job.state !== stateFilter) return false;

      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const outletName = job.outlet?.name?.toLowerCase() || '';
        const techName = (job.isExternal ? job.externalTechnician?.name : job.technician?.name)?.toLowerCase() || '';
        const desc = (job.description || '').toLowerCase();
        const id = job.id.toLowerCase();
        const ticketNo = job.externalTicketNo?.toLowerCase() || '';
        const ticketId = job.externalTicketId?.toString() || '';
        
        if (!outletName.includes(query) && !techName.includes(query) && !desc.includes(query) && !id.includes(query) && !ticketNo.includes(query) && !ticketId.includes(query)) {
          return false;
        }
      }
      return true;
    }).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()); // Newest first
  }, [jobs, searchQuery, stateFilter, typeFilter]);

  const activeJobsRequiringAttention = useMemo(() => {
    return jobs.filter(job =>
      job.state === 'AwaitingConfirmation' || 
      job.state === 'AwaitingRating' || 
      job.state === 'OnSite' || 
      (job.isExternal && job.state === 'QRIssued') ||
      (job.isExternal && job.state === 'Onboarded')
    );
  }, [jobs]);

  // Compute stats
  const stats = useMemo(() => {
    const total = filteredJobs.length;
    const active = jobs.filter(j => ['EnRoute', 'OnSite', 'InProgress'].includes(j.state)).length;
    const awaiting = jobs.filter(j => ['AwaitingConfirmation', 'AwaitingRating'].includes(j.state)).length;
    const overdue = jobs.filter(j => j.isOverdue && !['Completed', 'Cancelled'].includes(j.state)).length;
    return { total, active, awaiting, overdue };
  }, [jobs, filteredJobs]);

  // Apply pagination on filteredJobs
  const paginatedJobs = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredJobs.slice(start, start + itemsPerPage);
  }, [filteredJobs, currentPage]);

  const totalPages = Math.ceil(filteredJobs.length / itemsPerPage);

  const submitRatingMutation = useMutation({
    mutationFn: () => submitRatingAction(ratingJobId!, ratingValue, ratingComment),
    onSuccess: () => {
      setRatingJobId(null);
      setRatingValue(0);
      setRatingComment('');
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
    }
  });

  return (
    <div className="flex flex-col h-full w-full max-w-7xl mx-auto py-8 space-y-6 px-4 sm:px-6 animate-fade-in">
      
      {/* HEADER & TABS */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-6 relative overflow-hidden flex flex-col shrink-0">
        <div className="absolute top-0 right-0 -mt-16 -mr-16 w-64 h-64 bg-slate-50 rounded-full blur-3xl opacity-60 pointer-events-none" />
        
        <div className="flex items-start justify-between gap-4 w-full">
          <JobsHeader isOutlet={isOutlet} isFetching={isFetching} />
          {isOutlet && (
            <Link href={`/${locale}/jobs/new`}>
              <Button
                className="h-11 px-5 bg-brand-600 hover:bg-brand-700 text-white shadow-md shrink-0 mt-0.5"
              >
                <PlusCircle className="w-4 h-4 mr-2" />
                Create Job
              </Button>
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] w-full border-t border-slate-100 pt-6 relative z-10">
          <Tabs value={typeFilter} onValueChange={(val) => { setTypeFilter(val as any); setCurrentPage(1); }} className="w-full sm:w-auto">
            <TabsList className="bg-slate-100/80 p-1.5 rounded-2xl w-full sm:w-auto flex sm:inline-flex h-auto border border-slate-200/60 shadow-inner">
              <TabsTrigger value="All" className="flex-1 sm:flex-none rounded-xl px-6 py-2.5 text-sm font-semibold transition-all data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-slate-200/50 text-slate-500 hover:text-slate-700 cursor-pointer flex items-center justify-center gap-2">
                <LayoutGrid size={16} className="text-slate-400 group-data-[state=active]:text-slate-700" /> {t('allTypes')}
              </TabsTrigger>
              <TabsTrigger value="Internal" className="flex-1 sm:flex-none rounded-xl px-6 py-2.5 text-sm font-semibold transition-all data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-slate-200/50 text-slate-500 hover:text-slate-700 cursor-pointer flex items-center justify-center gap-2">
                <Building size={16} className="text-slate-400 group-data-[state=active]:text-slate-700" /> Internal Tech
              </TabsTrigger>
              <TabsTrigger value="ExternalTech" className="flex-1 sm:flex-none rounded-xl px-6 py-2.5 text-sm font-semibold transition-all data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-slate-200/50 text-slate-500 hover:text-slate-700 cursor-pointer flex items-center justify-center gap-2">
                <Truck size={16} className="text-slate-400 group-data-[state=active]:text-slate-700" /> External Tech
              </TabsTrigger>
              <TabsTrigger value="Vendor" className="flex-1 sm:flex-none rounded-xl px-6 py-2.5 text-sm font-semibold transition-all data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-slate-200/50 text-slate-500 hover:text-slate-700 cursor-pointer flex items-center justify-center gap-2">
                <Briefcase size={16} className="text-slate-400 group-data-[state=active]:text-slate-700" /> Vendor
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* OVERVIEW STATS BAR */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Jobs */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/60 shadow-sm flex items-center justify-between group hover:shadow-md transition-all duration-200">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Directory</span>
            <h3 className="text-2xl font-black text-slate-800 tracking-tight mt-1">{stats.total}</h3>
          </div>
          <div className="h-10 w-10 rounded-xl bg-slate-50 text-slate-600 flex items-center justify-center border border-slate-100 group-hover:scale-110 transition-transform">
            <Briefcase size={20} />
          </div>
        </div>

        {/* Active Work */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/60 shadow-sm flex items-center justify-between group hover:shadow-md transition-all duration-200">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Work</span>
            <h3 className="text-2xl font-black text-blue-600 tracking-tight mt-1">{stats.active}</h3>
          </div>
          <div className="h-10 w-10 rounded-xl bg-blue-50/50 text-blue-600 flex items-center justify-center border border-blue-100/50 group-hover:scale-110 transition-transform">
            <Activity size={20} />
          </div>
        </div>

        {/* Awaiting Attention */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/60 shadow-sm flex items-center justify-between group hover:shadow-md transition-all duration-200">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Awaiting Review</span>
            <h3 className="text-2xl font-black text-purple-600 tracking-tight mt-1">{stats.awaiting}</h3>
          </div>
          <div className="h-10 w-10 rounded-xl bg-purple-50/50 text-purple-600 flex items-center justify-center border border-purple-100/50 group-hover:scale-110 transition-transform">
            <Clock size={20} />
          </div>
        </div>

        {/* Overdue */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/60 shadow-sm flex items-center justify-between group hover:shadow-md transition-all duration-200">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Overdue Alerts</span>
            <h3 className="text-2xl font-black text-red-650 tracking-tight mt-1">{stats.overdue}</h3>
          </div>
          <div className="h-10 w-10 rounded-xl bg-red-50/50 text-red-650 flex items-center justify-center border border-red-100/50 group-hover:scale-110 transition-transform">
            <AlertTriangle size={20} />
          </div>
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-200/60 overflow-hidden flex flex-col relative min-h-[500px]">
        
        {/* Filters */}
        <div className="p-4 md:p-6 border-b border-slate-100 bg-white/50 backdrop-blur-sm z-10 shrink-0">
          <JobFilters 
            isOutlet={isOutlet}
            searchQuery={searchQuery}
            setSearchQuery={(val) => { setSearchQuery(val); setCurrentPage(1); }}
            stateFilter={stateFilter}
            setStateFilter={(val) => { setStateFilter(val); setCurrentPage(1); }}
            layoutMode={layoutMode}
            setLayoutMode={setLayoutMode}
          />
        </div>

        {/* Action Required Banner for Outlets */}
        <ActionRequiredSection
          isOutlet={isOutlet}
          activeJobsRequiringAttention={activeJobsRequiringAttention}
          actionModalOpen={actionModalOpen}
          setActionModalOpen={setActionModalOpen}
          setRatingJobId={setRatingJobId}
        />

        {/* Table/Grid Data */}
        <div className="flex-1 overflow-auto bg-slate-50/50 flex flex-col px-1 -mx-1">
          <JobBoardTable
            isLoading={isLoading}
            filteredJobs={filteredJobs}
            paginatedJobs={paginatedJobs}
            currentPage={currentPage}
            itemsPerPage={itemsPerPage}
            totalPages={totalPages}
            setCurrentPage={setCurrentPage}
            isOutlet={isOutlet}
            layoutMode={layoutMode}
          />
        </div>
      </div>

      <RatingDialog
        ratingJobId={ratingJobId}
        setRatingJobId={setRatingJobId}
        ratingValue={ratingValue}
        setRatingValue={setRatingValue}
        ratingComment={ratingComment}
        setRatingComment={setRatingComment}
        submitRatingMutation={submitRatingMutation}
      />
    </div>
  );
}
