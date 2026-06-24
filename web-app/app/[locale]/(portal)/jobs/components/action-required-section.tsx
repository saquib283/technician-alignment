'use client';

import { AlertTriangle, QrCode, Star, Loader2, ThumbsUp, ThumbsDown, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Job } from '@/types';
import { motion, AnimatePresence } from 'framer-motion';

interface ActionRequiredSectionProps {
  isOutlet: boolean;
  activeJobsRequiringAttention: Job[];
  actionModalOpen: boolean;
  setActionModalOpen: (open: boolean) => void;
  setRatingJobId: (id: string | null) => void;
}

export function ActionRequiredSection({
  isOutlet,
  activeJobsRequiringAttention,
  actionModalOpen,
  setActionModalOpen,
  setRatingJobId,
}: ActionRequiredSectionProps) {
  const t = useTranslations('JobsBoard');
  const tState = useTranslations('JobStates');

  if (!isOutlet || activeJobsRequiringAttention.length === 0) return null;

  return (
    <>
      {/* Action Required Banner */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative overflow-hidden bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border-b border-amber-200/80 px-6 py-4 flex items-center justify-between shrink-0 shadow-inner"
      >
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500" />
        <div className="flex items-center gap-4 relative z-10">
          <div className="w-10 h-10 rounded-full bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200 shadow-sm relative">
            <span className="absolute inset-0 rounded-full bg-amber-500/10 animate-ping" />
            <AlertTriangle size={18} />
          </div>
          <div>
            <p className="text-sm font-bold text-amber-900 flex items-center gap-1.5">
              {t('actionRequired')}
              <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-xs font-bold bg-amber-500 text-white shadow-sm animate-pulse">
                {activeJobsRequiringAttention.length}
              </span>
            </p>
            <p className="text-xs font-medium text-amber-800/80 mt-0.5">
              You have jobs waiting for OTP verification, onboarding, or feedback ratings.
            </p>
          </div>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          className="bg-white border-amber-300 text-amber-800 font-semibold hover:bg-amber-50 hover:border-amber-400 active:scale-[0.98] shadow-sm transition-all duration-200 relative z-10 cursor-pointer"
          onClick={() => setActionModalOpen(true)}
        >
          Review Items
        </Button>
      </motion.div>

      {/* Action Dialog */}
      <Dialog open={actionModalOpen} onOpenChange={setActionModalOpen}>
        <DialogContent className="sm:max-w-[700px] max-h-[85vh] flex flex-col p-0 overflow-hidden bg-slate-50 gap-0 border-0 shadow-2xl rounded-2xl">
          <div className="p-6 border-b border-slate-200/60 bg-white shadow-sm z-10 relative">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 to-orange-500" />
            <DialogTitle className="flex items-center gap-2.5 text-xl font-bold text-slate-900">
              <div className="p-2 rounded-xl bg-amber-50 border border-amber-100 text-amber-600">
                <AlertTriangle size={20} />
              </div>
              Requires Immediate Action
            </DialogTitle>
            <DialogDescription className="mt-2 text-slate-500 text-sm font-medium">
              These jobs require your input to proceed. Please provide verification codes, onboard technicians, or submit ratings.
            </DialogDescription>
          </div>
          
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <AnimatePresence>
              {activeJobsRequiringAttention.map((job, idx) => (
                <motion.div 
                  key={job.id} 
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.2, delay: idx * 0.05 }}
                  className="bg-white rounded-2xl p-5 border border-slate-200/60 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6 hover:shadow-md transition-all duration-200"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`text-[9px] font-bold uppercase tracking-widest px-2.5 py-0.75 rounded-full ring-1 ring-inset ${
                        job.state === 'OnSite' 
                          ? 'bg-blue-50 text-blue-700 ring-blue-600/20' 
                          : 'bg-amber-50 text-amber-700 ring-amber-650/20'
                      }`}>
                        {job.state === 'OnSite' ? t('otpVerification') : job.state === 'AwaitingRating' ? t('ratingRequired') : t('actionRequired')}
                      </span>
                      <span className="text-xs font-semibold text-slate-400 font-mono">REF-#{job.id.slice(-8).toUpperCase()}</span>
                    </div>
                    <p className="font-semibold text-slate-800 text-base mb-1 truncate leading-snug">
                      {job.description === 'Assign work' ? t('assignWork') : 
                       job.description === '.onboard a new one' ? t('onboardNew') : 
                       job.description === '.External Technicians' ? t('externalTechnicians') : 
                       job.description === 'Job Details' ? t('jobDetails') : 
                       job.description}
                    </p>
                    <p className="text-xs text-slate-500 font-medium">
                      {((job.state === 'OnSite' && !job.isExternal) || (job.isExternal && job.state === 'Onboarded')) ? t('shareSecureCode') : 
                       job.state === 'AwaitingRating' ? t('rateCompletedWork') :
                       job.state === 'QRIssued' ? t('showQrCode') :
                       job.state === 'Onboarded' ? t('techWillStartShortly') :
                       job.state === 'InProgress' ? t('workOngoing') :
                       t('inspectWork')}
                    </p>
                  </div>
                  
                  <div className="shrink-0 sm:w-48">
                    {((job.state === 'OnSite' && !job.isExternal) || (job.isExternal && job.state === 'Onboarded')) ? (
                      <div className="flex flex-col items-center justify-center bg-brand-50 border border-brand-100 rounded-xl p-3 text-center shadow-inner">
                        <span className="text-[9px] text-brand-700 font-bold uppercase tracking-widest mb-1">{t('provideToTech')}</span>
                        <span className="text-xl font-mono font-black tracking-widest text-brand-600 drop-shadow-sm">{job.startOtp || '----'}</span>
                      </div>
                    ) : job.state === 'QRIssued' && job.onboardToken ? (
                      <Button 
                        asChild 
                        className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold shadow-sm rounded-xl h-10 transition-all cursor-pointer" 
                        size="sm" 
                        onClick={() => setActionModalOpen(false)}
                      >
                        <Link href={`/jobs/${job.id}/vendor-onboarding`} prefetch={false}>
                          <QrCode size={16} className="me-2" /> 
                          {t('onboardTechnician')}
                        </Link>
                      </Button>
                    ) : job.state === 'AwaitingRating' ? (
                      <Button 
                        onClick={() => { setRatingJobId(job.id); setActionModalOpen(false); }} 
                        className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold shadow-sm rounded-xl h-10 transition-all cursor-pointer" 
                        size="sm"
                      >
                        <Star size={16} className="me-2" /> 
                        {t('rateTechnician')}
                      </Button>
                    ) : job.state === 'Onboarded' ? (
                      <div className="flex items-center justify-center bg-blue-50 border border-blue-100 rounded-xl p-3 text-center h-full shadow-inner">
                        <span className="text-xs text-blue-700 font-bold">{t('waitingForTech')}</span>
                      </div>
                    ) : job.state === 'InProgress' ? (
                      <div className="flex items-center justify-center bg-amber-50 border border-amber-100 rounded-xl p-3 text-center h-full shadow-inner">
                        <span className="text-xs text-amber-700 font-bold flex items-center justify-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin"/> 
                          {t('workInProgress')}
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <div className="flex justify-between items-center bg-emerald-50 rounded-lg px-3 py-1.5 border border-emerald-100/80 shadow-sm">
                          <span className="text-[9px] text-emerald-700 font-bold uppercase tracking-widest">{t('pass')}</span>
                          <span className="text-sm font-mono font-bold text-emerald-700 flex items-center gap-1"><ThumbsUp size={12}/> {job.happyCode || '----'}</span>
                        </div>
                        <div className="flex justify-between items-center bg-red-50 rounded-lg px-3 py-1.5 border border-red-100/80 shadow-sm">
                          <span className="text-[9px] text-red-700 font-bold uppercase tracking-widest">{t('fail')}</span>
                          <span className="text-sm font-mono font-bold text-red-700 flex items-center gap-1"><ThumbsDown size={12}/> {job.unhappyCode || '----'}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            
            {activeJobsRequiringAttention.length === 0 && (
              <div className="text-center py-12 bg-white rounded-2xl border border-slate-200/50 p-6">
                <div className="w-16 h-16 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                  <CheckCircle2 size={32} />
                </div>
                <h3 className="text-lg font-bold text-slate-900">All caught up!</h3>
                <p className="text-slate-500 text-sm mt-1">There are no jobs requiring immediate action.</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
