import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { getJobById } from '@/lib/db/jobs';
import { getTranslations } from 'next-intl/server';
import { QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

// Shared / existing components
import { CopyLinkButton } from '../components/copy-link-button';
import { BillingPanel } from '../components/billing-panel';

// Modular components
import { JobHeader } from '../components/job-header';
import { JobContextCards } from '../components/job-context-cards';
import { JobCompletionPanel } from '../components/job-completion-panel';
import { JobChecklistPanel } from '../components/job-checklist-panel';
import { JobTrackingPanel } from '../components/job-tracking-panel';
import { JobMediaGallery } from '../components/job-media-gallery';
import { JobVerificationActions } from '../components/job-verification-actions';
import { JobTimeline } from '../components/job-timeline';

export default async function JobDetailPage(props: { params: Promise<{ id: string }> }) {
  const tBoard = await getTranslations('JobsBoard');
  const tToast = await getTranslations('Toasts');
  const params = await props.params;
  const session = await auth();
  if (!session?.user) redirect('/login');

  const job = await getJobById(params.id);
  if (!job) redirect('/jobs');

  return (
    <div className="flex flex-col h-full animate-fade-in relative w-full max-w-7xl mx-auto py-8 space-y-6 px-4 sm:px-6">
      
      {/* 1. Header Panel (Hero Section) */}
      <JobHeader job={job} />

      {/* 2. Context Cards (Location, Schedule, Assignment) */}
      <JobContextCards job={job} />

      {/* Main Content & Sidebar Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: The Work (Checklist, Media, Completion) */}
        <div className="lg:col-span-2 space-y-6">
          <JobCompletionPanel job={job} userRole={session.user.role} />
          <JobChecklistPanel job={job} />
          <JobTrackingPanel
            jobId={job.id}
            technicianId={job.technicianId}
            jobState={job.state}
            isExternal={job.isExternal}
          />
          <JobMediaGallery job={job} />
        </div>

        {/* Right Column: Meta & Admin (Billing, Verification, QR, Timeline) */}
        <div className="space-y-6">
          
          <BillingPanel job={job} currentUserRole={session.user.role} />
          
          <JobVerificationActions job={job} />

          {/* QR Code / Onboarding Link for External jobs */}
          {job.isExternal && job.onboardToken && (
            <div className="bg-white rounded-lg border border-slate-300 shadow-sm p-6 flex flex-col items-center text-center">
              <h3 className="text-[11px] font-semibold text-slate-800 flex items-center gap-2 mb-2 font-heading uppercase tracking-wider">
                <QrCode size={16} className="text-slate-500" /> {tBoard('onboardingLink')}
              </h3>
              <p className="text-[11px] text-slate-500 mb-5 font-medium">Scan or share this link to access the vendor portal</p>
              
              <div className="bg-white p-3.5 rounded-md shadow-sm border border-slate-200 mb-5">
                <QRCodeSVG
                  value={`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/vendor-portal/${job.onboardToken.token}`}
                  size={140}
                  level="H"
                />
              </div>
              
              <CopyLinkButton 
                text={`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/vendor-portal/${job.onboardToken.token}`}
                label={tBoard('copyLink')}
                successMessage={tToast('linkCopied')}
              />
            </div>
          )}
          
          <JobTimeline job={job} />

        </div>
      </div>
    </div>
  );
}
