// Forced hot reload
import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { getJobById } from '@/lib/db/jobs';
import { prisma } from '@/lib/prisma';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

// Shared modular components
import { JobHeader } from '../../../(portal)/jobs/components/job-header';
import { JobCompletionPanel } from '../../../(portal)/jobs/components/job-completion-panel';
import { JobChecklistPanel } from '../../../(portal)/jobs/components/job-checklist-panel';
import { JobTrackingPanel } from '../../../(portal)/jobs/components/job-tracking-panel';
import { JobMediaGallery } from '../../../(portal)/jobs/components/job-media-gallery';
import { JobTimeline } from '../../../(portal)/jobs/components/job-timeline';

// Vendor-specific components
import { VendorJobContextCards } from './components/vendor-job-context-cards';

export default async function VendorJobDetailPage(props: { params: Promise<{ id: string }> }) {
  const tState = await getTranslations('JobStates');
  const tDetails = await getTranslations('JobDetails');
  const params = await props.params;
  const session = await auth();
  if (!session?.user || session.user.role !== 'vendor') redirect('/login');

  const job = await getJobById(params.id);
  if (!job || job.vendorId !== session.user.vendorId) redirect('/vendor/jobs');

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'Urgent': return 'bg-red-50 text-red-700 border-red-200';
      case 'High': return 'bg-orange-50 text-orange-700 border-orange-200';
      case 'Medium': return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Low': return 'bg-slate-50 text-slate-700 border-slate-200';
      default: return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="flex flex-col h-full animate-fade-in relative w-full max-w-7xl mx-auto py-8 px-4 sm:px-6 md:px-8">
      
      {/* Seamless Page Header */}
      <div className="mb-8 md:mb-10">
        <Link href="/vendor/jobs" className="inline-flex items-center text-[13px] font-semibold text-slate-500 hover:text-slate-900 transition-colors mb-6">
          <ArrowLeft size={16} className="rtl:rotate-180 me-2" /> Back to Jobs
        </Link>
        
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex-1 max-w-4xl">
            <div className="flex flex-wrap items-center gap-3 mb-3">
              <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm border ${getPriorityColor(job.priority)}`}>
                {job.priority} Priority
              </span>
              <span className="text-[11px] text-slate-500 font-mono font-medium px-2 py-0.5 bg-slate-100/50 rounded-sm border border-slate-200">
                REF-#{job.id.slice(-6).toUpperCase()}
              </span>
            </div>
            
            <h1 className="text-3xl md:text-4xl font-semibold font-heading tracking-tight text-slate-900 mb-4 leading-tight">
              {job.jobType?.name || 'Job Details'}
            </h1>
            
            <p className="text-slate-600 text-[15px] leading-relaxed max-w-3xl">
              {job.description}
            </p>
          </div>
          
          <div className="shrink-0">
            <div className="bg-slate-50/80 px-6 py-4 rounded-xl border border-slate-200/60 shadow-sm flex flex-col items-center min-w-[140px]">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                Current Status
              </span>
              <span className="text-sm font-semibold px-4 py-1.5 bg-white shadow-sm border border-slate-200 text-slate-800 rounded-md">
                {job.state === 'Completed' && job.completionType === 'Partial' 
                  ? 'Partially Completed'
                  : tState(job.state)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        
        {/* Left Column (Interactive Work) */}
        <div className="lg:col-span-8 space-y-8">
          <JobCompletionPanel job={job} userRole={session.user.role} />
          <JobChecklistPanel job={job} />
          <JobMediaGallery job={job} />
        </div>

        {/* Right Column (Metadata & Timeline) */}
        <div className="lg:col-span-4 space-y-8">
          <VendorJobContextCards job={job} />
          
          <JobTrackingPanel
            jobId={job.id}
            technicianId={job.externalTechnician?.id || job.technicianId}
            jobState={job.state}
            isExternal={job.isExternal}
            hideFullTimelineLink={true}
          />
          
          <JobTimeline job={job} />
        </div>
      </div>
    </div>
  );
}
