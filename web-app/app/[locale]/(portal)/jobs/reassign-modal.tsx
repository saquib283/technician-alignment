'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Loader2, Star } from 'lucide-react';
import { assignTechnicianAction } from '@/actions/jobs';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useTranslations } from 'next-intl';

export function ReassignModal({
  jobId, 
  jobTypeId, 
  currentTechnicianId,
  scheduledStart,
  scheduledEnd,
  open, 
  onOpenChange 
}: { 
  jobId: string;
  jobTypeId: string;
  currentTechnicianId?: string;
  scheduledStart?: string;
  scheduledEnd?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [selectedTechId, setSelectedTechId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const tToast = useTranslations('Toasts');

  const { data: technicians = [], isLoading } = useQuery<any[]>({
    queryKey: ['technicians', jobTypeId, scheduledStart, scheduledEnd],
    queryFn: () => {
      const params = new URLSearchParams({
        technicians: 'true',
        skillJobTypeId: jobTypeId,
      });
      if (scheduledStart) params.append('scheduledStart', scheduledStart);
      if (scheduledEnd) params.append('scheduledEnd', scheduledEnd);
      return api.get(`/users?${params.toString()}`);
    },
    enabled: open,
  });

  const handleReassign = async () => {
    if (!selectedTechId) return;
    setIsSubmitting(true);
    try {
      const res = await assignTechnicianAction(jobId, selectedTechId);
      if (res.success) {
        toast.success(tToast('techReassigned'));
        onOpenChange(false);
      } else {
        toast.error(tToast('techReassignFailed'));
      }
    } catch (e) {
      toast.error(tToast('errorOccurred'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Reassign Technician</DialogTitle>
          <DialogDescription>
            Select a new internal technician for this job. Only technicians with matching skills are shown.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="py-12 flex justify-center"><Loader2 className="animate-spin text-brand-500 w-8 h-8" /></div>
        ) : (
          <div className="grid grid-cols-1 gap-3 max-h-[60vh] overflow-y-auto p-1">
            {technicians.filter(t => t.id !== currentTechnicianId).map((tech) => (
              <div 
                key={tech.id}
                onClick={() => {
                  setSelectedTechId(tech.id);
                  if (tech.hasConflict) {
                    toast.warning(`Warning: Technician has a scheduling conflict during this time.`);
                  }
                }}
                className={`p-4 rounded-xl border transition-all ${
                  tech.hasConflict 
                    ? (selectedTechId === tech.id ? 'bg-orange-50 border-orange-500 ring-1 ring-orange-500 cursor-pointer' : 'bg-orange-50/50 border-orange-200 hover:border-orange-300 cursor-pointer')
                    : selectedTechId === tech.id 
                      ? 'bg-brand-50 border-brand-500 ring-1 ring-brand-500 cursor-pointer' 
                      : 'bg-white border-slate-200 hover:border-brand-300 cursor-pointer'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={tech.profilePhotoUrl || ''} />
                      <AvatarFallback className="bg-slate-100 text-slate-700">{tech.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-bold text-slate-900">{tech.name}</p>
                      <div className="flex items-center text-xs text-yellow-600 gap-1 mt-0.5">
                        <Star size={12} className="fill-yellow-500" /> 
                        {tech.avgRating > 0 ? tech.avgRating.toFixed(1) : 'New'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {tech.hasConflict && (
                      <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-1 rounded-md bg-red-50 text-red-700 ring-1 ring-inset ring-red-650/20">
                        ⚠️ Conflict
                      </span>
                    )}
                    <span className={`text-[10px] uppercase font-bold tracking-widest px-2 py-1 rounded-md ring-1 ring-inset ${tech.active ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' : 'bg-red-50 text-red-700 ring-red-600/20'}`}>
                      {tech.active ? 'Available' : 'Offline'}
                    </span>
                  </div>
                </div>
                
                {tech.hasConflict && tech.conflictDetails && tech.conflictDetails.length > 0 && (
                  <div className="mt-3 bg-red-50/40 border border-red-100/50 rounded-lg p-2.5 space-y-1 text-xs">
                    <p className="font-bold text-red-800">Overlap Schedule Conflicts:</p>
                    {tech.conflictDetails.map((conf: any) => (
                      <div key={conf.id} className="text-slate-600 leading-tight">
                        • <strong>{conf.jobTypeName}</strong> at {conf.outletName || 'Outlet'}:{' '}
                        {new Date(conf.scheduledStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} -{' '}
                        {new Date(conf.scheduledEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-4 text-xs mt-3 bg-slate-50 p-2 rounded-lg border border-slate-100">
                  <div><span className="text-slate-500">In Progress:</span> <strong className="text-slate-900">{tech.jobsInProgressToday || 0}</strong></div>
                  <div><span className="text-slate-500">Done (Wk):</span> <strong className="text-slate-900">{tech.completedThisWeek || 0}</strong></div>
                </div>
              </div>
            ))}
            {technicians.filter(t => t.id !== currentTechnicianId).length === 0 && (
              <p className="text-center text-slate-500 py-8">No other qualified technicians available.</p>
            )}
          </div>
        )}

        <div className="flex justify-end gap-3 mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleReassign} disabled={!selectedTechId || isSubmitting} className="bg-brand-600 hover:bg-brand-700 text-white">
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm Reassignment'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
