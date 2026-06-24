'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Loader2, Navigation, MapPin, Wrench, CheckCircle2, ShieldCheck, KeyRound } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { updateExternalTechJobStateAction } from '@/actions/jobs';

export function ExternalTechJobActions({ job }: { job: any }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showCodeDialog, setShowCodeDialog] = useState(false);
  const [completionCode, setCompletionCode] = useState('');
  const [pendingState, setPendingState] = useState<string | null>(null);

  const handleStateChange = (newState: string, otp?: string) => {
    setPendingState(newState);

    const executeUpdate = async () => {
      startTransition(async () => {
        const res = await updateExternalTechJobStateAction(job.id, newState, otp);
        if (res.success) {
          toast.success(`Job state updated successfully`);
          setShowCodeDialog(false);
          setCompletionCode('');
          router.refresh();
        } else {
          toast.error(res.error || 'Failed to update job state');
        }
        setPendingState(null);
      });
    };

    executeUpdate();
  };

  const handleCodeSubmit = () => {
    if (!completionCode.trim()) {
      toast.error('Please enter the completion code');
      return;
    }
    handleStateChange('Completed', completionCode.trim());
  };

  const getAvailableActions = () => {
    switch (job.state) {
      case 'Assigned':
        return [
          { state: 'EnRoute', label: 'Start Journey', icon: Navigation, color: 'bg-blue-600 hover:bg-blue-700 text-white' }
        ];
      case 'EnRoute':
        return [
          { state: 'OnSite', label: 'Arrived on Site', icon: MapPin, color: 'bg-indigo-600 hover:bg-indigo-700 text-white' }
        ];
      case 'OnSite':
        return [
          { state: 'InProgress', label: 'Start Work', icon: Wrench, color: 'bg-amber-600 hover:bg-amber-700 text-white' }
        ];
      case 'InProgress':
        return [
          { state: 'AwaitingConfirmation', label: 'Mark Work Complete', icon: CheckCircle2, color: 'bg-emerald-600 hover:bg-emerald-700 text-white' }
        ];
      default:
        return [];
    }
  };

  const actions = getAvailableActions();

  // AwaitingConfirmation state — show code entry
  if (job.state === 'AwaitingConfirmation') {
    return (
      <div className="w-full">
        <div className="text-center py-2">
          <p className="text-sm font-semibold text-slate-800 mb-1">Awaiting Outlet Confirmation</p>
          <Button 
            className="w-full h-14 rounded-xl font-bold shadow-sm bg-emerald-600 hover:bg-emerald-700 text-white text-lg mt-3"
            onClick={() => setShowCodeDialog(true)}
          >
            <ShieldCheck className="mr-2 h-6 w-6" />
            Enter Completion Code
          </Button>
        </div>

        {/* Completion Code Dialog */}
        <Dialog open={showCodeDialog} onOpenChange={setShowCodeDialog}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">Enter Completion Code</DialogTitle>
              <DialogDescription className="text-sm text-slate-500">
                The outlet manager will provide either a <span className="font-semibold text-emerald-600">satisfaction code</span> or
                a <span className="font-semibold text-red-500">rejection code</span>. Enter it below to finalize the job.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Input
                type="text"
                placeholder="Enter code"
                value={completionCode}
                onChange={(e) => setCompletionCode(e.target.value)}
                className="h-14 text-center text-2xl font-bold tracking-[0.5em] rounded-xl border-slate-200 bg-slate-50 focus:bg-white"
                maxLength={6}
                autoFocus
              />
            </div>
            <DialogFooter className="flex gap-3">
              <Button variant="outline" className="flex-1 h-12 rounded-xl" onClick={() => setShowCodeDialog(false)}>
                Cancel
              </Button>
              <Button
                className="flex-1 h-12 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
                onClick={handleCodeSubmit}
                disabled={isPending || completionCode.length < 4}
              >
                {isPending ? (
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                ) : (
                  <CheckCircle2 className="mr-2 h-5 w-5" />
                )}
                Submit
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // Completed state
  if (job.state === 'Completed') {
    return (
      <div className="w-full text-center py-2">
        <div className="flex items-center justify-center gap-2 mb-1">
          <CheckCircle2 size={20} className="text-emerald-500" />
          <p className="text-sm font-bold text-slate-800">Job Completed</p>
        </div>
        {job.completionOutcome && (
          <p className={`text-xs font-bold mt-1 ${job.completionOutcome === 'satisfied' ? 'text-emerald-600' : 'text-red-500'}`}>
            Outcome: {job.completionOutcome === 'satisfied' ? '✅ Satisfied' : '❌ Unsatisfied'}
          </p>
        )}
      </div>
    );
  }

  if (actions.length === 0 && job.state !== 'AwaitingRating') {
    return (
      <div className="w-full text-center py-2">
        <p className="text-sm text-slate-500 font-medium">No actions available.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 w-full">
      {actions.map((action) => {
        const Icon = action.icon;
        return (
          <Button 
            key={action.state}
            className={`w-full h-14 rounded-xl font-bold shadow-sm text-lg ${action.color}`}
            onClick={() => handleStateChange(action.state)}
            disabled={isPending}
          >
            {isPending && pendingState === action.state ? (
              <Loader2 className="mr-2 h-6 w-6 animate-spin" />
            ) : (
              <Icon className="mr-2 h-6 w-6" />
            )}
            {action.label}
          </Button>
        );
      })}
    </div>
  );
}
