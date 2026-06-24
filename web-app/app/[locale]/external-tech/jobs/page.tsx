"use client";
import { useState, useMemo } from 'react';
import { Job, JobState } from '@/types';
import { api } from '@/lib/api';
import { useSession } from 'next-auth/react';
import { useQuery } from '@tanstack/react-query';
import { Briefcase, Search, Filter, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { MobileJobCard } from '@/components/external-tech/mobile-job-card';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

export default function ExternalTechJobBoardPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [stateFilter, setStateFilter] = useState<JobState | 'All'>('All');

  const { data: jobs = [], isLoading } = useQuery<Job[]>({
    queryKey: ['jobs', 'external_technician'],
    queryFn: () => api.get('/jobs?limit=500'),
    refetchInterval: 5000,
  });

  const filteredJobs = useMemo(() => {
    return jobs.filter(job => {
      if (stateFilter !== 'All' && job.state !== stateFilter) return false;
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const outletName = job.outlet?.name?.toLowerCase() || '';
        const desc = (job.description || '').toLowerCase();
        if (!outletName.includes(query) && !desc.includes(query)) return false;
      }
      return true;
    }).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [jobs, searchQuery, stateFilter]);

  const states: (JobState | 'All')[] = ['All', 'Assigned', 'EnRoute', 'OnSite', 'InProgress', 'Completed'];

  return (
    <div className="flex flex-col h-full w-full max-w-lg mx-auto py-4 space-y-6 px-4 animate-fade-in">
      
      {/* Sticky Header Section */}
      <div className="sticky top-16 z-30 bg-slate-50/90 backdrop-blur-xl -mx-4 px-4 pt-2 pb-4 border-b border-slate-200/50">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-black font-heading text-slate-900 tracking-tight">My Jobs</h1>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-1">{filteredJobs.length} active assignments</p>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <Input 
            placeholder="Search by outlet or description..." 
            className="w-full pl-10 h-12 bg-white border-slate-200 rounded-xl shadow-sm text-sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Filter Chips */}
        <ScrollArea className="w-full whitespace-nowrap -mx-4 px-4">
          <div className="flex w-max space-x-2 pb-2">
            {states.map(state => (
              <button
                key={state}
                onClick={() => setStateFilter(state)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all shadow-sm ${
                  stateFilter === state 
                    ? 'bg-slate-900 text-white' 
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {state}
              </button>
            ))}
          </div>
          <ScrollBar orientation="horizontal" className="hidden" />
        </ScrollArea>
      </div>

      {/* Job Feed */}
      <div className="flex-1 pb-8">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mb-4 text-brand-500" />
            <p className="text-sm font-semibold">Loading assignments...</p>
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center px-4 border-2 border-dashed border-slate-200 rounded-[24px]">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
              <Briefcase size={24} className="text-slate-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">No jobs found</h3>
            <p className="text-sm text-slate-500">We couldn&apos;t find any assignments matching your current filters.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredJobs.map(job => (
              <MobileJobCard key={job.id} job={job} jobUrlPrefix="/external-tech/jobs" />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
