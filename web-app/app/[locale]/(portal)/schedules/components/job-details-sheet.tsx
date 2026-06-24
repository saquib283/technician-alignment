import { useEffect, useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { getJobDetailsAction } from '@/actions/jobs';
import { format } from 'date-fns';
import { Loader2, User, MapPin, Wrench, CheckCircle, Clock, FileText, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { updateJobStateAction } from '@/actions/jobs';

export function JobDetailsSheet({ jobId, open, onOpenChange }: { jobId: string | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const tState = useTranslations('JobStates');

  useEffect(() => {
    if (open && jobId) {
       
      setLoading(true);
      getJobDetailsAction(jobId).then((res) => {
        if (res.job) setJob(res.job);
        setLoading(false);
      });
    }
  }, [open, jobId]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md overflow-y-auto">
        <SheetHeader className="mb-6">
          <SheetTitle className="text-2xl font-bold font-heading">Job Details</SheetTitle>
          <SheetDescription>View progress, technician assignment, and task list.</SheetDescription>
        </SheetHeader>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="animate-spin text-brand-600 h-8 w-8" /></div>
        ) : !job ? (
          <div className="text-slate-500 text-center py-12">Job not found</div>
        ) : (
          <div className="space-y-8">
            {/* Header info */}
            <div className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Status</div>
                  <Select 
                    value={job.state}
                    onValueChange={(val) => {
                      // Assume updateJobStateAction is imported or can be used here. 
                      // Need to add import if missing, but we'll import it at the top.
                      updateJobStateAction(job.id, val).then(() => setJob({...job, state: val}));
                    }}
                    disabled={false}
                  >
                    <SelectTrigger className="h-6 border-0 p-0 hover:bg-slate-100 px-2 rounded-lg text-sm font-bold bg-transparent focus:ring-0 w-auto">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {['Created', 'Assigned', 'Accepted', 'QRIssued', 'EnRoute', 'Onboarded', 'OnSite', 'InProgress', 'OnHold', 'AwaitingConfirmation', 'AwaitingRating', 'Completed', 'Cancelled'].map(st => (
                        <SelectItem key={st} value={st}>{tState(st)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <span className="text-xs font-mono text-slate-500">#{job.id.slice(-6).toUpperCase()}</span>
                </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mb-1"><Wrench size={12}/> Type</div>
                  <div className="text-sm font-bold text-slate-700">{job.jobType?.name}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mb-1"><MapPin size={12}/> Outlet</div>
                  <div className="text-sm font-bold text-slate-700">{job.outlet?.name}</div>
                </div>
              </div>
            </div>

            {/* Technician Info */}
            <div className="border-t border-slate-100 pt-6">
              <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                <User size={16} className="text-slate-500" /> Assigned Technician
              </h3>
              
              {job.isExternal ? (
                job.externalTechnician ? (
                  <div className="bg-purple-50 p-4 rounded-xl border border-purple-100 flex justify-between items-center">
                    <div>
                      <div className="font-bold text-purple-900">{job.externalTechnician.name}</div>
                      <div className="text-xs font-medium text-purple-700 mt-1">{job.externalTechnician.companyName || 'External Vendor'}</div>
                      <div className="text-xs font-medium text-purple-600 mt-1">{job.externalTechnician.phone}</div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-center">
                    <p className="text-sm text-slate-600 mb-3">External Vendor workflow requested, but vendor has not boarded yet.</p>
                    {job.onboardToken && (
                      <Button asChild variant="outline" size="sm" className="bg-white">
                        <Link href={`/external-techs/${job.id}/onboard`}>
                          <QrCode className="me-2 h-4 w-4" /> View Onboarding QR
                        </Link>
                      </Button>
                    )}
                  </div>
                )
              ) : job.technician ? (
                <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                  <div className="font-bold text-blue-900">{job.technician.name}</div>
                  <div className="text-xs font-medium text-blue-700 mt-1">Internal Technician</div>
                </div>
              ) : (
                <div className="text-sm text-slate-500 italic bg-slate-50 p-4 rounded-xl text-center">Unassigned</div>
              )}
            </div>

            {/* Task List */}
            {job.tasks?.length > 0 && (
              <div className="border-t border-slate-100 pt-6">
                <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <FileText size={16} className="text-slate-500" /> Task Progress
                </h3>
                <div className="space-y-3">
                  {job.tasks.map((task: any) => (
                    <div key={task.id} className="flex gap-3 bg-slate-50 p-3 rounded-lg border border-slate-100">
                      {task.status === 'completed' ? (
                        <CheckCircle className="text-emerald-500 shrink-0 mt-0.5" size={16} />
                      ) : (
                        <div className="w-4 h-4 rounded-full border-2 border-slate-300 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{task.title}</p>
                        {task.notes && <p className="text-xs text-slate-500 mt-1">{task.notes}</p>}
                        {task.mediaAssets?.length > 0 && (
                          <div className="flex gap-2 mt-2">
                            {task.mediaAssets.map((media: any) => (
                              <a key={media.id} href={media.url} target="_blank" rel="noreferrer" className="text-[10px] text-brand-600 font-medium bg-brand-50 px-2 py-0.5 rounded">View Media</a>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Timeline */}
            <div className="border-t border-slate-100 pt-6">
              <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Clock size={16} className="text-slate-500" /> Work Timeline
              </h3>
              <div className="relative ps-4 space-y-6 before:absolute before:inset-y-0 before:start-[7px] before:w-px before:bg-slate-200">
                {job.events.map((event: any, i: number) => (
                  <div key={event.id} className="relative">
                    <div className="absolute -start-5 top-1.5 w-3 h-3 rounded-full bg-slate-200 border-2 border-white ring-1 ring-slate-200 z-10" />
                    <div className="text-xs font-bold text-slate-400 mb-1">{format(new Date(event.timestamp), 'MMM d, h:mm a')}</div>
                    <div className="text-sm font-semibold text-slate-800">{event.eventType}</div>
                    {event.actor && <div className="text-xs text-slate-500 mt-1 font-medium">By {event.actor.name} ({event.actor.role})</div>}
                    {event.details && (
                      <div className="text-xs text-slate-500 mt-1 bg-slate-50 p-2 rounded border border-slate-100">
                        {JSON.stringify(event.details)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
