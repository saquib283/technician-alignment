'use client';

import { format } from 'date-fns';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MapPin, Clock, Building, User as UserIcon, Activity, ThumbsUp, ThumbsDown, QrCode, Copy, Briefcase, CheckCircle2, AlertCircle, Star, ListTodo } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'sonner';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Job, JobState } from '@/types';

interface JobDetailsModalProps {
  selectedJob: Job | null;
  setSelectedJob: (job: Job | null) => void;
  isOutlet: boolean;
  updateStateMutation: any;
  ALL_STATES: JobState[];
  setReassignModalOpen: (open: boolean) => void;
  getPriorityColor: (p: string) => string;
  getStateColor: (s: string) => string;
  getTechInitials: (name?: string) => string;
}

export function JobDetailsModal({
  selectedJob,
  setSelectedJob,
  isOutlet,
  updateStateMutation,
  ALL_STATES,
  setReassignModalOpen,
  getPriorityColor,
  getStateColor,
  getTechInitials
}: JobDetailsModalProps) {
  const t = useTranslations('JobsBoard');
  const tState = useTranslations('JobStates');
  const tToast = useTranslations('Toasts');

  if (!selectedJob) return null;

  return (
    <Dialog open={!!selectedJob} onOpenChange={(open) => { if (!open) setSelectedJob(null); }}>
      <DialogContent className="sm:max-w-3xl p-0 bg-slate-50 flex flex-col max-h-[85vh] overflow-hidden rounded-2xl border-0 shadow-2xl">
        <div className="flex flex-col h-full w-full overflow-hidden">
          {/* Header */}
          <div className="px-6 py-5 border-b border-slate-200/65 flex flex-col gap-2.5 bg-white pe-12 shrink-0">
            <div className="flex items-center gap-2">
              <span className={`text-[9px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ring-1 ring-inset ${getPriorityColor(selectedJob.priority)}`}>
                {selectedJob.priority}
              </span>
              <Select 
                value={selectedJob.state}
                onValueChange={(val) => {
                  updateStateMutation.mutate({ id: selectedJob!.id, state: val as JobState });
                  setSelectedJob({ ...selectedJob!, state: val as JobState });
                }}
                disabled={updateStateMutation.isPending || isOutlet}
              >
                <SelectTrigger className={`h-5 border-0 hover:bg-slate-100 px-2 rounded-full inline-flex items-center text-[9px] font-extrabold uppercase tracking-wider bg-transparent focus:ring-0 focus:ring-offset-0 cursor-pointer transition-colors ${getStateColor(selectedJob.state)}`} style={{ height: '22px' }}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ALL_STATES.map(st => (
                    <SelectItem key={st} value={st} className="text-[10px] font-bold uppercase tracking-widest cursor-pointer">{tState(st)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <DialogTitle className="text-xl font-bold text-slate-900 leading-snug flex items-center gap-2">
              <Briefcase size={20} className="text-brand-600" />
              {selectedJob.jobType?.name || t('serviceJob')}
            </DialogTitle>

            <div className="flex items-center gap-2 text-xs text-slate-400 font-semibold">
              <span>ID: <span className="font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-[10px]">{selectedJob.id.toUpperCase()}</span></span>
            </div>
          </div>

          {/* Body */}
          <div className="bg-slate-50/50 flex-1 overflow-hidden flex flex-col min-h-[300px]">
            <Tabs defaultValue="overview" className="w-full h-full flex flex-col">
              <div className="px-6 pt-4 bg-white border-b border-slate-150 shrink-0">
                <TabsList className="bg-slate-100/60 p-1 rounded-xl">
                  <TabsTrigger value="overview" className="rounded-lg px-4 py-2 text-xs font-bold transition-all data-[state=active]:bg-white data-[state=active]:text-brand-600 data-[state=active]:shadow-sm cursor-pointer">{t('overview')}</TabsTrigger>
                  <TabsTrigger value="technician" className="rounded-lg px-4 py-2 text-xs font-bold transition-all data-[state=active]:bg-white data-[state=active]:text-brand-600 data-[state=active]:shadow-sm cursor-pointer">{t('technician')}</TabsTrigger>
                  <TabsTrigger value="timeline" className="rounded-lg px-4 py-2 text-xs font-bold transition-all data-[state=active]:bg-white data-[state=active]:text-brand-600 data-[state=active]:shadow-sm cursor-pointer">{t('timeline')}</TabsTrigger>
                  {(selectedJob.tasks && selectedJob.tasks.length > 0) && (
                    <TabsTrigger value="tasks" className="rounded-lg px-4 py-2 text-xs font-bold transition-all data-[state=active]:bg-white data-[state=active]:text-brand-600 data-[state=active]:shadow-sm cursor-pointer">Tasks</TabsTrigger>
                  )}
                  {(selectedJob.state === 'Completed' || selectedJob.state === 'AwaitingRating' || selectedJob.rating) && (
                    <TabsTrigger value="resolution" className="rounded-lg px-4 py-2 text-xs font-bold transition-all data-[state=active]:bg-white data-[state=active]:text-brand-600 data-[state=active]:shadow-sm cursor-pointer">{t('resolution')}</TabsTrigger>
                  )}
                </TabsList>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                <TabsContent value="overview" className="mt-0">
                  <div className="flex flex-col md:flex-row gap-6">
                    {/* Left Column - Main Context */}
                    <div className="flex-1 space-y-6 min-w-0">
                      {/* Description Card */}
                      <div className="bg-white rounded-2xl p-6 border border-slate-200/50 shadow-sm">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-widest flex items-center gap-2">
                            <Briefcase size={16} className="text-brand-500" /> {t('jobDescription')}
                          </h4>
                          <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ring-1 ring-inset ${getPriorityColor(selectedJob.priority)}`}>
                            {selectedJob.priority} Priority
                          </span>
                        </div>
                        <p className="text-sm font-medium text-slate-600 leading-relaxed whitespace-pre-wrap">
                          {selectedJob.description}
                        </p>
                      </div>

                      {/* Outlet Context Card */}
                      <div className="bg-white rounded-2xl p-6 border border-slate-200/50 shadow-sm">
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-2">
                          <Building size={16} className="text-indigo-500" /> Service Location
                        </h4>
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-slate-50/50 p-4 rounded-xl border border-slate-100">
                          <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
                            <MapPin size={20} />
                          </div>
                          <div>
                            <h5 className="text-base font-bold text-slate-900">{selectedJob.outlet?.name || t('unknown')}</h5>
                            <div className="flex items-center gap-2 mt-1.5">
                              <span className="text-[10px] font-mono font-bold text-slate-600 bg-white shadow-sm px-2 py-0.5 rounded border border-slate-200">
                                {selectedJob.outlet?.code || 'N/A'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right Column - Status & Actions */}
                    <div className="w-full md:w-[320px] flex flex-col gap-6 shrink-0">
                      {/* Meta Info */}
                      <div className="bg-white rounded-2xl p-5 border border-slate-200/50 shadow-[0_2px_8px_-3px_rgba(0,0,0,0.04)] space-y-4">
                        <div>
                          <span className="text-[10px] font-bold text-slate-400/90 uppercase tracking-[0.1em] block mb-1">{t('schedule')}</span>
                          <span className="text-sm font-bold text-slate-800 flex items-center gap-2">
                             <Clock size={14} className="text-amber-500" />
                            {selectedJob.scheduledStart ? format(new Date(selectedJob.scheduledStart), 'MMM d, h:mm a') : t('tbd')}
                          </span>
                        </div>
                        <div className="w-full h-px bg-slate-100" />
                        <div>
                          <span className="text-[10px] font-bold text-slate-400/90 uppercase tracking-[0.1em] block mb-1">{t('assigneeType')}</span>
                          <span className="text-sm font-bold text-slate-800 flex items-center gap-2">
                             <UserIcon size={14} className={selectedJob.isExternal ? "text-purple-500" : "text-blue-500"} />
                            {selectedJob.isExternal ? t('externalVendor') : t('internalCrew')}
                          </span>
                        </div>
                        <div className="w-full h-px bg-slate-100" />
                        <div>
                          <span className="text-[10px] font-bold text-slate-400/90 uppercase tracking-[0.1em] block mb-1">{t('status')}</span>
                          <span className="text-sm font-bold text-slate-800 flex items-center gap-2">
                             <Activity size={14} className="text-emerald-500" />
                            {selectedJob.state}
                          </span>
                        </div>
                      </div>

                      {/* Required Actions / Codes */}
                      {(() => {
                        const showOtp = ((selectedJob.state === 'OnSite' && !selectedJob.isExternal) || (selectedJob.isExternal && selectedJob.state === 'Onboarded')) && !!selectedJob.startOtp;
                        const showSignOff = (selectedJob.state === 'AwaitingConfirmation' || selectedJob.state === 'Completed') && (selectedJob.happyCode || selectedJob.unhappyCode);
                        const showVerificationBox = showOtp || showSignOff;

                        if (!showVerificationBox) return null;

                        return (
                          <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-5 border border-amber-200/70 shadow-sm">
                            <h4 className="text-[10px] font-bold text-amber-800 uppercase tracking-[0.12em] mb-4 flex items-center gap-1.5">
                              <Activity size={12} /> {t('requiredVerificationActions')}
                            </h4>
                            <div className="flex flex-col gap-3">
                              {showOtp && (
                                <div className="flex bg-white/90 backdrop-blur rounded-xl p-4 border border-amber-100 justify-between items-center shadow-sm">
                                  <div>
                                    <span className="text-xs font-bold text-slate-700 block">{t('startWorkOtp')}</span>
                                  </div>
                                  <span className="text-xl font-mono font-black tracking-widest text-brand-600">{selectedJob.startOtp}</span>
                                </div>
                              )}
                              {showSignOff && (
                                <div className="flex flex-col gap-3">
                                  <div className="flex bg-white/90 backdrop-blur rounded-xl p-4 border border-emerald-100 justify-between items-center shadow-sm">
                                    <span className="text-xs font-bold text-slate-700">{t('signOffCode')}</span>
                                    <span className="text-base font-mono font-black text-emerald-600 flex items-center gap-1"><ThumbsUp size={14}/> {selectedJob.happyCode || '----'}</span>
                                  </div>
                                  <div className="flex bg-white/90 backdrop-blur rounded-xl p-4 border border-red-100 justify-between items-center shadow-sm">
                                    <span className="text-xs font-bold text-slate-700">{t('rejectCode')}</span>
                                    <span className="text-base font-mono font-black text-red-600 flex items-center gap-1"><ThumbsDown size={14}/> {selectedJob.unhappyCode || '----'}</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })()}

                      {/* QR Code */}
                      {selectedJob.isExternal && (selectedJob as any).onboardToken && (
                        <div className="bg-purple-50/40 rounded-2xl p-5 border border-purple-100/60 shadow-[0_2px_8px_-3px_rgba(0,0,0,0.03)] flex flex-col items-center text-center">
                          <h4 className="text-xs font-bold text-purple-900 flex items-center gap-1.5 mb-1"><QrCode size={14} className="text-purple-650"/> {t('onboardingLink')}</h4>
                          <p className="text-[10px] text-purple-700/80 mb-4">{t('scanOrShareLink')}</p>
                          
                          <div className="bg-white p-2.5 rounded-2xl shadow-sm border border-purple-100/50 mb-4">
                            <QRCodeSVG
                              value={`${typeof window !== 'undefined' ? window.location.origin : ''}/vendor-portal/${(selectedJob as any).onboardToken?.token}`}
                              size={120}
                              level="H"
                            />
                          </div>
                          
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full text-purple-700 border-purple-200/80 hover:bg-purple-100/50 text-xs h-9 rounded-xl shadow-sm transition-all active:scale-[0.98]"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigator.clipboard.writeText(`${window.location.origin}/vendor-portal/${(selectedJob as any).onboardToken?.token}`);
                              toast.success(tToast('linkCopied'));
                            }}
                          >
                            <Copy size={12} className="me-1.5" /> {t('copyLink')}
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="technician" className="mt-0 space-y-6">
                  <div className="bg-white rounded-2xl p-6 border border-slate-200/50 shadow-[0_2px_8px_-3px_rgba(0,0,0,0.04)] flex flex-col sm:flex-row gap-6 items-start">
                    <Avatar className="w-20 h-20 ring-4 ring-slate-100/70 shadow-sm shrink-0">
                      <AvatarImage src={selectedJob.technician?.profilePhotoUrl || selectedJob.externalTechnician?.selfieUrl} />
                      <AvatarFallback className="bg-brand-100 text-brand-700 text-2xl font-bold">
                        {getTechInitials(selectedJob.isExternal ? selectedJob.externalTechnician?.name : selectedJob.technician?.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 space-y-4 w-full">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">
                          {selectedJob.isExternal ? (selectedJob.externalTechnician?.name || t('pendingOnboarding')) : (selectedJob.technician?.name || t('unassigned'))}
                        </h3>
                        <p className="text-sm font-semibold text-slate-500">
                          {selectedJob.isExternal ? t('externalVendor') : t('internalTechnician')}
                        </p>
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6">
                        {selectedJob.isExternal ? (
                          <>
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">{t('phoneNumber')}</span>
                              <span className="text-sm font-bold text-slate-800">{selectedJob.externalTechnician?.phone || 'N/A'}</span>
                            </div>
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">{t('specialization')}</span>
                              <span className="text-sm font-bold text-slate-800">{selectedJob.externalTechnician?.workSpecialization || 'N/A'}</span>
                            </div>
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">{t('idType')}</span>
                              <span className="text-sm font-bold text-slate-800">{selectedJob.externalTechnician?.idType || 'N/A'}</span>
                            </div>
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">{t('idNumber')}</span>
                              <span className="text-sm font-bold text-slate-800">{selectedJob.externalTechnician?.idNumber || 'N/A'}</span>
                            </div>
                          </>
                        ) : (
                          <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">{t('technicianId')}</span>
                            <span className="text-sm font-bold text-slate-800">{selectedJob.technicianId || 'N/A'}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="timeline" className="mt-0">
                  <div className="bg-white border border-slate-200/50 rounded-2xl p-6 shadow-[0_2px_8px_-3px_rgba(0,0,0,0.04)]">
                    <div className="relative border-s-2 border-slate-100 ms-3 space-y-6 pb-2">
                      {selectedJob.events && selectedJob.events.length > 0 ? (
                        selectedJob.events.map((evt) => (
                          <div key={evt.id} className="relative ps-6">
                            <span className="absolute -start-[9px] top-1 h-4 w-4 rounded-full bg-slate-200 ring-4 ring-white shadow-sm" />
                            <p className="text-sm font-bold text-slate-800">{evt.eventType}</p>
                            <div className="flex items-center gap-2 mt-0.5 text-xs font-semibold text-slate-500">
                              <span className="flex items-center gap-1"><Clock size={12}/> {format(new Date(evt.timestamp), 'MMM d, h:mm a')}</span>
                              <span className="text-slate-350">•</span>
                              <span className="flex items-center gap-1"><UserIcon size={12}/> {evt.actorId.slice(0, 8)}...</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="relative ps-6">
                          <span className="absolute -start-[9px] top-1 h-4 w-4 rounded-full bg-slate-100 ring-4 ring-white" />
                          <p className="text-sm font-semibold text-slate-500">{t('noEventsRecorded')}</p>
                        </div>
                      )}
                      <div className="relative ps-6">
                        <span className="absolute -start-[9px] top-1.5 h-4 w-4 rounded-full bg-brand-500 ring-4 ring-brand-50 shadow-sm flex items-center justify-center">
                          <div className="h-1.5 w-1.5 bg-white rounded-full animate-pulse" />
                        </span>
                        <p className="text-xs font-bold text-brand-700 bg-brand-50 inline-flex px-3 py-1 rounded-md ring-1 ring-inset ring-brand-650/20">
                          {t('current')}: {selectedJob.state}
                        </p>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {(selectedJob.tasks && selectedJob.tasks.length > 0) && (
                  <TabsContent value="tasks" className="mt-0">
                    <div className="bg-white border border-slate-200/50 rounded-2xl p-6 shadow-[0_2px_8px_-3px_rgba(0,0,0,0.04)]">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-[10px] font-bold text-slate-400/90 uppercase tracking-[0.12em] flex items-center gap-2">
                          <ListTodo size={14} className="text-brand-500" />
                          Task Checklist
                        </h4>
                        <span className="text-xs font-bold text-brand-600 bg-brand-50 px-2 py-1 rounded-md">
                          {selectedJob.tasks.length} tasks
                        </span>
                      </div>
                      <div className="space-y-3">
                        {selectedJob.tasks.map((task: any, idx: number) => (
                          <div key={task.id} className="flex gap-3 p-4 border border-slate-100 rounded-xl bg-slate-50/50">
                            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-500 shrink-0">
                              {idx + 1}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <h5 className="text-sm font-bold text-slate-800">{task.title}</h5>
                                {task.isMandatory && (
                                  <span className="text-[9px] font-bold uppercase tracking-widest text-red-600 bg-red-50 px-1.5 py-0.5 rounded border border-red-100">Mandatory</span>
                                )}
                              </div>
                              {task.description && (
                                <p className="text-xs text-slate-500 mt-1">{task.description}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </TabsContent>
                )}

                {(selectedJob.state === 'Completed' || selectedJob.state === 'AwaitingRating' || selectedJob.rating) && (
                  <TabsContent value="resolution" className="mt-0 space-y-6">
                    <div className="bg-white rounded-2xl p-6 border border-slate-200/50 shadow-[0_2px_8px_-3px_rgba(0,0,0,0.04)] space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">{t('outcome')}</span>
                          <div className="flex items-center gap-2">
                            {selectedJob.completionOutcome === 'success' ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-250"><CheckCircle2 size={16}/> {t('successfulCompletion')}</span>
                            ) : selectedJob.completionOutcome === 'failed' ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700 bg-red-50 px-3 py-1.5 rounded-lg border border-red-250"><AlertCircle size={16}/> {t('failedIncomplete')}</span>
                            ) : (
                              <span className="text-xs font-semibold text-slate-500">{t('notRecorded')}</span>
                            )}
                          </div>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">{t('rating')}</span>
                          <div className="flex items-center gap-1">
                            {selectedJob.rating ? (
                              [1, 2, 3, 4, 5].map((star) => (
                                <Star key={star} size={18} className={star <= (selectedJob.rating || 0) ? "fill-yellow-400 text-yellow-400" : "text-slate-200 fill-slate-50"} />
                              ))
                            ) : (
                              <span className="text-xs font-semibold text-slate-500">{t('notRatedYet')}</span>
                            )}
                          </div>
                        </div>
                      </div>
                      {(selectedJob as any).overdueReason && (
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Overdue Reason</span>
                          <p className="text-sm font-semibold text-red-700 leading-relaxed bg-red-50 p-4 rounded-xl border border-red-100">
                            {(selectedJob as any).overdueReason}
                          </p>
                        </div>
                      )}
                      
                      {selectedJob.completionNotes && (
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">{t('completionNotes')}</span>
                          <p className="text-sm font-semibold text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
                            {selectedJob.completionNotes}
                          </p>
                        </div>
                      )}
                      
                      {selectedJob.ratingComment && (
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">{t('ratingFeedback')}</span>
                          <p className="text-sm font-semibold text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100 italic">
                            &quot;{selectedJob.ratingComment}&quot;
                          </p>
                        </div>
                      )}
                    </div>
                  </TabsContent>
                )}
              </div>
            </Tabs>
          </div>

          {/* Footer Controls */}
          <div className="px-6 py-4 border-t border-slate-200/50 bg-white flex justify-end gap-3 shrink-0">
            <Button asChild className="bg-white hover:bg-slate-100 text-slate-700 border-slate-200 h-9 px-5 rounded-xl font-bold text-xs shadow-sm cursor-pointer" variant="outline">
              <Link href={`/jobs/${selectedJob.id}`}>{t('viewFullDetails')}</Link>
            </Button>
            {selectedJob.state !== 'Completed' && (
              <Button 
                className="bg-brand-600 hover:bg-brand-700 text-white h-9 px-5 rounded-xl font-bold text-xs shadow-sm cursor-pointer" 
                onClick={() => {
                   setSelectedJob(null);
                   setTimeout(() => setReassignModalOpen(true), 200);
                }}
              >
                {t('reassignTech')}
              </Button>
            )}
            {selectedJob.state === 'Completed' && (
              <Button className="text-red-700 border-red-200 bg-red-50 hover:bg-red-100 h-9 px-5 rounded-xl font-bold text-xs shadow-sm cursor-pointer" variant="outline">{t('reopenJob')}</Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
