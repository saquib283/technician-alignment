'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { assignExternalTechnicianAction } from '@/actions/jobs';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface Props {
  jobId: string;
  technicians: { id: string; name: string; phone: string | null }[];
}

export function VendorAssignTechnicianForm({ jobId, technicians }: Props) {
  const [selectedTech, setSelectedTech] = useState<string>('');
  const [isAssigning, setIsAssigning] = useState(false);

  const handleAssign = async () => {
    if (!selectedTech) return;
    setIsAssigning(true);
    try {
      const res = await assignExternalTechnicianAction(jobId, selectedTech);
      if (res.success) {
        toast.success('Technician assigned successfully');
      } else {
        toast.error(res.error || 'Failed to assign technician');
      }
    } catch (error) {
      toast.error('An error occurred');
    } finally {
      setIsAssigning(false);
    }
  };

  if (technicians.length === 0) {
    return (
      <div className="text-sm text-slate-500 italic bg-amber-50 p-3 rounded-xl border border-amber-100 text-amber-800">
        No technicians available. Please add technicians first.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <Select value={selectedTech} onValueChange={(val) => setSelectedTech(val || '')} disabled={isAssigning}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Select Technician" />
        </SelectTrigger>
        <SelectContent>
          {technicians.map(tech => (
            <SelectItem key={tech.id} value={tech.id}>
              {tech.name} {tech.phone ? `(${tech.phone})` : ''}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button 
        onClick={handleAssign} 
        disabled={!selectedTech || isAssigning}
        className="w-full"
      >
        {isAssigning && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Assign Job
      </Button>
    </div>
  );
}
