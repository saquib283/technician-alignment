'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ReassignModal } from '../reassign-modal';

interface ReassignTriggerProps {
  jobId: string;
  jobTypeId: string;
  currentTechnicianId?: string;
  label: string;
  scheduledStart?: string;
  scheduledEnd?: string;
}

export function ReassignTrigger({ 
  jobId, 
  jobTypeId, 
  currentTechnicianId, 
  label,
  scheduledStart,
  scheduledEnd
}: ReassignTriggerProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button 
        variant="outline" 
        size="sm" 
        onClick={() => setOpen(true)}
        className="text-brand-600 border-brand-200 hover:bg-brand-50 rounded-xl font-bold h-8 text-xs shadow-sm cursor-pointer"
      >
        {label}
      </Button>
      
      <ReassignModal 
        jobId={jobId} 
        jobTypeId={jobTypeId}
        currentTechnicianId={currentTechnicianId}
        scheduledStart={scheduledStart}
        scheduledEnd={scheduledEnd}
        open={open} 
        onOpenChange={setOpen} 
      />
    </>
  );
}
