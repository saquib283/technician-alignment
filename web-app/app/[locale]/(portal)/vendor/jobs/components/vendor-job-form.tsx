'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { createVendorJobAction } from '@/actions/jobs';
import { toast } from 'sonner';

export function VendorJobForm({ onSuccess }: { onSuccess?: () => void }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [selectedOutletId, setSelectedOutletId] = useState<string>('');

  // Fetch Outlets (the backend handles what the vendor is authorized to see)
  const { data: outletsResponse, isLoading: isLoadingOutlets } = useQuery<any>({
    queryKey: ['vendor-outlets'],
    queryFn: () => api.get('/outlets?limit=100'),
  });
  const outlets = outletsResponse?.data || [];

  // Fetch Job Types
  const { data: jobTypesResponse, isLoading: isLoadingJobTypes } = useQuery<any>({
    queryKey: ['job-types'],
    queryFn: () => api.get('/job-types'),
  });
  const jobTypes = jobTypesResponse?.data || [];

  // Fetch External Techs for this vendor
  const { data: extTechsResponse, isLoading: isLoadingTechs } = useQuery<any>({
    queryKey: ['vendor-external-techs'],
    queryFn: () => api.get('/users?role=external_technician'),
  });
  const extTechs = Array.isArray(extTechsResponse) ? extTechsResponse : (extTechsResponse?.data || []);

  // Fetch AMCs if an outlet is selected
  const { data: amcResponse, isLoading: isLoadingAmcs } = useQuery<any>({
    queryKey: ['vendor-amcs', selectedOutletId],
    queryFn: () => api.get(`/amc?status=Active&outletId=${selectedOutletId}`),
    enabled: !!selectedOutletId,
  });
  const amcs = amcResponse?.data || [];

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const extTechIdRaw = formData.get('externalTechnicianId') as string;
    const amcIdRaw = formData.get('amcContractId') as string;

    const data = {
      outletId: formData.get('outletId') as string,
      jobTypeId: formData.get('jobTypeId') as string,
      priority: formData.get('priority') as string,
      description: formData.get('description') as string,
      scheduledStart: formData.get('scheduledStart') as string || undefined,
      scheduledEnd: formData.get('scheduledEnd') as string || undefined,
      externalTechnicianId: extTechIdRaw && extTechIdRaw !== 'none' ? extTechIdRaw : undefined,
      amcContractId: amcIdRaw && amcIdRaw !== 'none' ? amcIdRaw : undefined,
    };

    if (!data.outletId || !data.jobTypeId || !data.priority || !data.description) {
      toast.error('Please fill in all required fields');
      setLoading(false);
      return;
    }

    try {
      const res = await createVendorJobAction(data);
      if (res.success) {
        toast.success('Job created successfully');
        if (onSuccess) onSuccess();
        router.refresh();
      } else {
        toast.error(res.error || 'Failed to create job');
      }
    } catch (error) {
      toast.error('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Outlet Selection */}
        <div className="space-y-2">
          <Label className="text-slate-700 font-semibold text-sm">Select Outlet <span className="text-red-500">*</span></Label>
          <Select name="outletId" value={selectedOutletId} onValueChange={(val) => setSelectedOutletId(val || '')} required disabled={isLoadingOutlets}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder={isLoadingOutlets ? "Loading outlets..." : "Select an outlet"} />
            </SelectTrigger>
            <SelectContent>
              {outlets.map((outlet: any) => (
                <SelectItem key={outlet.id} value={outlet.id}>
                  {outlet.name} {outlet.code ? `(${outlet.code})` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Job Type Selection */}
        <div className="space-y-2">
          <Label className="text-slate-700 font-semibold text-sm">Job Type <span className="text-red-500">*</span></Label>
          <Select name="jobTypeId" required disabled={isLoadingJobTypes}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder={isLoadingJobTypes ? "Loading types..." : "Select job type"} />
            </SelectTrigger>
            <SelectContent>
              {jobTypes.map((type: any) => (
                <SelectItem key={type.id} value={type.id}>{type.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Priority Selection */}
        <div className="space-y-2">
          <Label className="text-slate-700 font-semibold text-sm">Priority <span className="text-red-500">*</span></Label>
          <Select name="priority" defaultValue="Medium" required>
            <SelectTrigger className="h-11"><SelectValue placeholder="Select priority" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="High">High</SelectItem>
              <SelectItem value="Medium">Medium</SelectItem>
              <SelectItem value="Low">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* External Tech Assignment */}
        <div className="space-y-2">
          <Label className="text-slate-700 font-semibold text-sm">Assign Technician (Optional)</Label>
          <Select name="externalTechnicianId" disabled={isLoadingTechs}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder={isLoadingTechs ? "Loading techs..." : "Select a technician"} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none" className="text-slate-500">Unassigned</SelectItem>
              {extTechs.map((tech: any) => (
                <SelectItem key={tech.id} value={tech.externalTechProfile?.id || tech.id}>
                  {tech.name} {tech.externalTechProfile?.workSpecialization ? `- ${tech.externalTechProfile.workSpecialization}` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-slate-500 mt-1">You can assign a technician now or later.</p>
        </div>

        {/* Schedule */}
        <div className="space-y-2">
          <Label className="text-slate-700 font-semibold text-sm">Scheduled Start (Optional)</Label>
          <Input type="datetime-local" name="scheduledStart" className="h-11" />
        </div>
        
        <div className="space-y-2">
          <Label className="text-slate-700 font-semibold text-sm">Scheduled End (Optional)</Label>
          <Input type="datetime-local" name="scheduledEnd" className="h-11" />
        </div>

        {/* AMC Contract Selection */}
        {selectedOutletId && amcs.length > 0 && (
          <div className="space-y-2 md:col-span-2 p-4 bg-emerald-50/50 border border-emerald-100 rounded-lg">
            <Label className="text-emerald-800 font-semibold text-sm flex items-center gap-2">
              Link AMC Contract (Optional)
            </Label>
            <Select name="amcContractId" disabled={isLoadingAmcs}>
              <SelectTrigger className="h-11 bg-white border-emerald-200">
                <SelectValue placeholder="Select an active AMC contract" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none" className="text-slate-500">Do not link AMC</SelectItem>
                {amcs.map((amc: any) => (
                  <SelectItem key={amc.id} value={amc.id}>
                    {amc.contractName || amc.contractNumber} ({amc.usedServices}/{amc.totalServices} used)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-emerald-600/80 mt-1">Active AMC contracts found for this outlet.</p>
          </div>
        )}

        {/* Description */}
        <div className="space-y-2 md:col-span-2">
          <Label className="text-slate-700 font-semibold text-sm">Job Description <span className="text-red-500">*</span></Label>
          <Textarea 
            name="description" 
            placeholder="Provide full details of the work required..." 
            className="min-h-[120px] resize-none" 
            required
          />
        </div>
      </div>

      <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
        <Button type="submit" className="h-11 px-8 text-[15px] bg-brand-600 hover:bg-brand-700 text-white" disabled={loading}>
          {loading ? 'Creating Job...' : 'Create Job'}
        </Button>
      </div>
    </form>
  );
}
