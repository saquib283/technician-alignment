'use client';

import { useState, useMemo } from 'react';
import { Job, JobState } from '@/types';
import { api } from '@/lib/api';
import { JobFilters } from '../../(portal)/jobs/components/job-filters';
import { useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { JobBoardTable } from '../../(portal)/jobs/components/job-table';
import { Briefcase, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { VendorJobForm } from '../../(portal)/vendor/jobs/components/vendor-job-form';

export default function VendorJobBoardPage() {
  const t = useTranslations('VendorJobs');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [stateFilter, setStateFilter] = useState<JobState | 'All'>('All');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  const { data: jobs = [], isLoading } = useQuery<Job[]>({
    queryKey: ['jobs', 'vendor'],
    queryFn: () => api.get('/jobs?limit=500'),
    refetchInterval: 5000,
  });

  const filteredJobs = useMemo(() => {
    return jobs.filter(job => {
      // State filter
      if (stateFilter !== 'All' && job.state !== stateFilter) return false;

      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const outletName = job.outlet?.name?.toLowerCase() || '';
        const techName = job.externalTechnician?.name?.toLowerCase() || '';
        const desc = job.description.toLowerCase();
        const id = job.id.toLowerCase();
        const ticketNo = job.externalTicketNo?.toLowerCase() || '';
        const ticketId = job.externalTicketId?.toString() || '';
        
        if (!outletName.includes(query) && !techName.includes(query) && !desc.includes(query) && !id.includes(query) && !ticketNo.includes(query) && !ticketId.includes(query)) {
          return false;
        }
      }
      return true;
    }).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()); // Newest first
  }, [jobs, searchQuery, stateFilter]);

  // Apply pagination on filteredJobs
  const paginatedJobs = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredJobs.slice(start, start + itemsPerPage);
  }, [filteredJobs, currentPage]);

  const totalPages = Math.ceil(filteredJobs.length / itemsPerPage);

  return (
    <div className="flex flex-col h-full w-full max-w-7xl mx-auto py-8 space-y-8 px-4 sm:px-6 animate-fade-in">
      
      {/* HEADER */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-6 relative overflow-hidden flex flex-col shrink-0">
        <div className="absolute top-0 right-0 -mt-16 -mr-16 w-64 h-64 bg-slate-50 rounded-full blur-3xl opacity-60 pointer-events-none" />
        
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-brand-50 text-brand-600 rounded-xl">
              <Briefcase size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">{t('title')}</h1>
              <p className="text-slate-500 text-sm mt-1">{t('subtitle')}</p>
            </div>
          </div>
          
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <Button onClick={() => setIsCreateOpen(true)} className="bg-brand-600 hover:bg-brand-700 text-white shadow-sm font-semibold h-11 px-6 rounded-lg">
              <Plus className="w-4 h-4 mr-2" />
              Create Job
            </Button>
            <DialogContent className="max-w-2xl bg-white border border-slate-200 shadow-xl sm:rounded-2xl p-0 overflow-hidden">
              <div className="px-6 py-5 border-b border-slate-100 bg-slate-50/50 flex items-start gap-4">
                <div className="p-2.5 bg-brand-100 rounded-lg text-brand-700 shrink-0 border border-brand-200">
                  <Briefcase size={20} />
                </div>
                <div>
                  <DialogTitle className="text-lg font-bold font-heading text-slate-900 tracking-tight">Create Job</DialogTitle>
                  <p className="text-[13px] text-slate-500 mt-1 font-medium">Create a direct job for an outlet and assign a technician.</p>
                </div>
              </div>
              <div className="p-6 overflow-y-auto max-h-[70vh]">
                <VendorJobForm onSuccess={() => setIsCreateOpen(false)} />
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-200/60 overflow-hidden flex flex-col relative min-h-[500px]">
        
        {/* Filters */}
        <div className="p-4 md:p-6 border-b border-slate-100 bg-white/50 backdrop-blur-sm z-10 shrink-0">
          <JobFilters 
            isOutlet={false}
            searchQuery={searchQuery}
            setSearchQuery={(val) => { setSearchQuery(val); setCurrentPage(1); }}
            stateFilter={stateFilter}
            setStateFilter={(val) => { setStateFilter(val); setCurrentPage(1); }}
          />
        </div>

        {/* Table Data */}
        <div className="flex-1 overflow-auto bg-slate-50/50 flex flex-col px-1 -mx-1">
          <JobBoardTable
            isLoading={isLoading}
            filteredJobs={filteredJobs}
            paginatedJobs={paginatedJobs}
            currentPage={currentPage}
            itemsPerPage={itemsPerPage}
            totalPages={totalPages}
            setCurrentPage={setCurrentPage}
            isOutlet={false}
            isVendor={true}
            jobUrlPrefix="/vendor/jobs"
          />
        </div>
      </div>
    </div>
  );
}
