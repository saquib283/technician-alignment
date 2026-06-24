'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DateTimePicker } from '@/components/ui/datetime-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { createOutletJobAction } from '@/actions/jobs';
import { generateJobFromPromptAction } from '@/actions/ai-job';
import { toast } from 'sonner';
import {
  Loader2,
  Building2,
  Wrench,
  FileText,
  CheckCircle2,
  Briefcase,
  Clock,
  BadgeCheck,
  Plus,
  Trash2,
  GripVertical,
  Send,
  Sparkles,
} from 'lucide-react';

interface TaskItem {
  id: string;
  title: string;
  description: string;
  isMandatory: boolean;
  requiredMedia: string;
}

export function OutletJobForm({ onSuccess }: { onSuccess?: () => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);

  // Form state (controlled, like admin)
  const [assignmentType, setAssignmentType] = useState<'vendor' | 'external_technician'>('vendor');
  const [selectedVendorId, setSelectedVendorId] = useState('');
  const [jobTypeId, setJobTypeId] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [description, setDescription] = useState('');
  const [scheduledStart, setScheduledStart] = useState<Date | undefined>();
  const [scheduledEnd, setScheduledEnd] = useState<Date | undefined>();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);

  // Fetch Job Types
  const { data: jobTypesResponse, isLoading: isLoadingJobTypes } = useQuery<any>({
    queryKey: ['job-types'],
    queryFn: () => api.get('/job-types'),
  });
  const jobTypes = Array.isArray(jobTypesResponse)
    ? jobTypesResponse
    : jobTypesResponse?.data || [];

  // Fetch Vendors available for this outlet (API auto-filters by outlet)
  const { data: vendorsResponse, isLoading: isLoadingVendors } = useQuery<any>({
    queryKey: ['outlet-vendors'],
    queryFn: () => api.get('/vendors?active=true&limit=100&ownOnly=true'),
  });
  const vendors = Array.isArray(vendorsResponse)
    ? vendorsResponse
    : vendorsResponse?.data || [];

  // Duration calculation
  const durationText = (() => {
    if (!scheduledStart || !scheduledEnd || scheduledEnd <= scheduledStart) return null;
    const diffMs = scheduledEnd.getTime() - scheduledStart.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const days = Math.floor(diffMins / (24 * 60));
    const hours = Math.floor((diffMins % (24 * 60)) / 60);
    const mins = diffMins % 60;
    const parts: string[] = [];
    if (days > 0) parts.push(`${days} day${days > 1 ? 's' : ''}`);
    if (hours > 0) parts.push(`${hours} hr${hours > 1 ? 's' : ''}`);
    if (mins > 0) parts.push(`${mins} min`);
    return parts.join(' ');
  })();

  const canSubmit = (assignmentType === 'external_technician' || selectedVendorId) && jobTypeId && priority && description;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);

    const data = {
      jobTypeId,
      priority,
      description,
      scheduledStart: scheduledStart?.toISOString(),
      scheduledEnd: scheduledEnd?.toISOString(),
      vendorId: assignmentType === 'vendor' ? selectedVendorId : undefined,
      tasks: tasks
        .filter((t) => t.title.trim())
        .map((t, idx) => ({
          title: t.title,
          description: t.description || undefined,
          isMandatory: t.isMandatory,
          requiredMedia: t.requiredMedia,
          sortOrder: idx,
        })),
    };

    try {
      const res = await createOutletJobAction(data);
      if (res.success) {
        toast.success('Job created and dispatched successfully!');
        queryClient.invalidateQueries({ queryKey: ['jobs'] });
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

  const handleAIGenerate = async () => {
    if (!aiPrompt.trim()) return;
    setIsGenerating(true);
    try {
      const res = await generateJobFromPromptAction(aiPrompt, vendors, jobTypes);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      if (res.success && res.data) {
        const d = res.data;
        if (d.assignmentType === 'vendor' || d.assignmentType === 'external_technician') {
          setAssignmentType(d.assignmentType);
        }
        if (d.vendorId) setSelectedVendorId(d.vendorId);
        if (d.jobTypeId) setJobTypeId(d.jobTypeId);
        if (d.priority) setPriority(d.priority);
        if (d.description) setDescription(d.description);

        if (d.scheduledStart) {
          const startDate = new Date(d.scheduledStart);
          if (!isNaN(startDate.getTime())) setScheduledStart(startDate);
        }
        if (d.scheduledEnd) {
          const endDate = new Date(d.scheduledEnd);
          if (!isNaN(endDate.getTime())) setScheduledEnd(endDate);
        }

        if (d.tasks && Array.isArray(d.tasks)) {
          setTasks(d.tasks.map((t: any, idx: number) => ({
            id: Date.now().toString() + idx,
            title: t.title || '',
            description: t.description || '',
            isMandatory: !!t.isMandatory,
            requiredMedia: t.requiredMedia || 'none',
          })));
        }
        toast.success('Form auto-filled by AI!');
        setAiModalOpen(false);
      }
    } catch (error) {
      toast.error('Failed to generate from prompt');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card className="border-0 shadow-none bg-transparent">
        <CardContent className="p-0 space-y-8">

          {/* ── Assignment Type, Vendor, Job Type & Priority ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            <div className="space-y-2">
              <Label className="text-sm font-semibold text-slate-700">
                Assignment Type <span className="text-red-500">*</span>
              </Label>
              <Select
                value={assignmentType}
                onValueChange={(v) => {
                  const val = v as 'vendor' | 'external_technician';
                  setAssignmentType(val);
                  if (val === 'external_technician') setSelectedVendorId('');
                }}
              >
                <SelectTrigger className="h-11 w-full bg-slate-50/50 border-slate-200 hover:bg-slate-50 focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all rounded-lg text-sm shadow-sm">
                  <SelectValue placeholder="Select type">
                    {assignmentType === 'vendor' ? 'Vendor' : 'External Technician'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="rounded-lg shadow-md border-slate-100">
                  <SelectItem value="vendor">Vendor</SelectItem>
                  <SelectItem value="external_technician">External Technician</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {assignmentType === 'vendor' && (
              <div className="space-y-2 relative">
                <Label className="text-sm font-semibold text-slate-700">
                  Vendor <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={selectedVendorId}
                  onValueChange={(v) => {
                    setSelectedVendorId(v || '');
                  }}
                >
                  <SelectTrigger className="h-11 w-full bg-slate-50/50 border-slate-200 hover:bg-slate-50 focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all rounded-lg text-sm shadow-sm">
                    <SelectValue placeholder="Select a vendor">
                      {selectedVendorId
                        ? vendors.find((v: any) => v.id === selectedVendorId)?.name
                        : "Select a vendor"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="rounded-lg shadow-md border-slate-100">
                    {vendors.map((vendor: any) => (
                      <SelectItem key={vendor.id} value={vendor.id}>
                        <div className="flex flex-col py-1">
                          <span className="font-medium text-slate-800">{vendor.name}</span>
                          <span className="text-xs text-slate-500">
                            {vendor.contactPerson || vendor.email || vendor.phone || 'Vendor'}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {!selectedVendorId && (
                  <p className="text-[10px] font-medium text-amber-600 mt-1 uppercase tracking-wider">
                    Required
                  </p>
                )}
                {isLoadingVendors && (
                  <div className="absolute top-1/2 right-8 -translate-y-1/2">
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-brand-500 border-t-transparent" />
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label className="text-sm font-semibold text-slate-700">
                Job Type <span className="text-red-500">*</span>
              </Label>
              <Select
                value={jobTypeId}
                onValueChange={(v) => setJobTypeId(v || '')}
              >
                <SelectTrigger className="h-11 w-full bg-slate-50/50 border-slate-200 hover:bg-slate-50 focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all rounded-lg text-sm shadow-sm">
                  <SelectValue placeholder="Category">
                    {jobTypeId
                      ? jobTypes.find((j: any) => j.id === jobTypeId)?.name
                      : "Category"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="rounded-lg shadow-md border-slate-100">
                  {jobTypes.map((jt: any) => (
                    <SelectItem key={jt.id} value={jt.id}>
                      {jt.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-semibold text-slate-700">
                Priority <span className="text-red-500">*</span>
              </Label>
              <Select
                value={priority}
                onValueChange={(v) => setPriority(v || 'Medium')}
              >
                <SelectTrigger className="h-11 w-full bg-slate-50/50 border-slate-200 hover:bg-slate-50 focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all rounded-lg text-sm shadow-sm">
                  <SelectValue>
                    {priority}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="rounded-lg shadow-md border-slate-100">
                  <SelectItem value="Low">Low</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Selected Vendor Detail Card */}
          {selectedVendorId && (() => {
            const selectedVendor = vendors.find((v: any) => v.id === selectedVendorId);
            if (!selectedVendor) return null;
            return (
              <div className="p-4 bg-amber-50/50 border border-amber-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-700 font-bold text-sm uppercase shadow-sm">
                    {selectedVendor.name.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                      {selectedVendor.name}
                      <BadgeCheck className="w-4 h-4 text-amber-500" />
                    </p>
                    <p className="text-xs text-slate-500">
                      Vendor Organization
                      {selectedVendor.contactPerson
                        ? ` · ${selectedVendor.contactPerson}`
                        : ''}
                    </p>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ── Scheduled Start & End ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-100">
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-slate-700">
                Scheduled Start
              </Label>
              <DateTimePicker
                date={scheduledStart}
                setDate={(d) => setScheduledStart(d)}
                placeholder="Select start date & time"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-slate-700">
                Scheduled End
              </Label>
              <DateTimePicker
                date={scheduledEnd}
                setDate={(d) => setScheduledEnd(d)}
                placeholder="Select end date & time"
              />
            </div>
            {durationText && (
              <div className="md:col-span-2 flex items-center gap-2 text-sm text-brand-700 bg-brand-50 p-3 rounded-lg border border-brand-100 mt-2">
                <Clock className="w-4 h-4" />
                <span>
                  Technician required for <strong>{durationText}</strong>
                </span>
              </div>
            )}
          </div>

          {/* ── Technician Assignment Info ── */}
          {(selectedVendorId || assignmentType === 'external_technician') && (
            <div className="space-y-4 pt-6 border-t border-slate-100">
              <Label className="text-sm font-semibold text-slate-700">
                Assigned Technician
              </Label>
              <div className="p-4 bg-gradient-to-r from-amber-50 to-amber-100/50 border border-amber-200/60 rounded-xl flex items-start gap-3 shadow-sm">
                <div className="p-2 bg-amber-100 rounded-lg shrink-0">
                  <Clock className="w-4 h-4 text-amber-600" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-amber-900">
                    To Be Determined
                  </h4>
                  <p className="text-xs text-amber-800/80 mt-1 leading-relaxed">
                    You do not need to assign an external technician right now. Once the job is created, an onboarding link will be generated for the technician to self-register and accept the job{assignmentType === 'vendor' ? ', or the vendor will assign one directly.' : '.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ── Job Instructions ── */}
          <div className="space-y-3 pt-6 border-t border-slate-100">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <Label className="text-sm font-semibold text-slate-700">
                  Job Instructions <span className="text-red-500">*</span>
                </Label>

                {/* AI Modal Trigger */}
                <Dialog open={aiModalOpen} onOpenChange={setAiModalOpen}>
                  <DialogTrigger
                    render={
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs font-medium text-brand-600 bg-brand-50 border-brand-200 hover:bg-brand-100 hover:text-brand-700 rounded-md px-2"
                      >
                        <Sparkles className="w-3 h-3 mr-1.5" />
                        Auto-fill with AI
                      </Button>
                    }
                  />
                  <DialogContent className="sm:max-w-[520px] p-8 rounded-[2rem] border border-white/60 bg-white/95 backdrop-blur-xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)]">
                    <DialogHeader className="mb-4">
                      <div className="flex items-center gap-4 mb-3">
                        <div className="p-3 rounded-2xl bg-gradient-to-br from-brand-50 to-brand-100 text-brand-600 shadow-sm border border-brand-200/50">
                          <Sparkles className="w-6 h-6" />
                        </div>
                        <DialogTitle className="text-xl font-bold text-slate-900 tracking-tight">
                          AI Auto-fill
                        </DialogTitle>
                      </div>
                      <DialogDescription className="text-sm text-slate-500 font-medium leading-relaxed">
                        Describe the issue or requirement. Our AI will automatically configure the job type, assign the best vendor, set the priority, and generate a task checklist for you.
                      </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-2">
                      <Textarea
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        placeholder="e.g., The AC in the main lobby is leaking water, please assign HVAC Corp urgently..."
                        className="min-h-[140px] bg-slate-50/80 border-slate-200/80 hover:bg-white focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all rounded-2xl text-sm shadow-inner resize-y p-5"
                      />
                    </div>

                    <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-slate-100">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setAiModalOpen(false)}
                        className="text-slate-500 hover:text-slate-900 hover:bg-slate-100 font-medium rounded-xl"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        onClick={handleAIGenerate}
                        disabled={isGenerating || !aiPrompt.trim()}
                        className="bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-700 hover:to-brand-600 text-white shadow-md shadow-brand-500/20 rounded-xl font-medium px-6 transition-all"
                      >
                        {isGenerating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
                        {isGenerating ? 'Analyzing...' : 'Generate Fields'}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>

              <span className="text-xs text-slate-400 hidden sm:inline">
                Provide clear instructions for the technician.
              </span>
            </div>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the problem or tasks..."
              className="min-h-[140px] w-full bg-slate-50/50 border-slate-200 hover:bg-slate-50 focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all rounded-xl text-sm shadow-sm resize-y p-4"
              required
            />
          </div>

          {/* ── Task List ── */}
          <div className="space-y-4 pt-4 border-t border-slate-100 mt-8">
            <div className="flex justify-between items-center mb-2">
              <Label className="text-base font-medium text-slate-900">
                Task List (Optional)
              </Label>
              <span className="text-[10px] text-slate-400 mr-auto ml-3 hidden md:block">
                Configure specific tasks for the technician to complete on-site.
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setTasks([
                    ...tasks,
                    {
                      id: Date.now().toString(),
                      title: '',
                      description: '',
                      isMandatory: false,
                      requiredMedia: 'none',
                    },
                  ])
                }
                className="h-8 bg-white"
              >
                <Plus className="w-3.5 h-3.5 mr-1" /> Add Task
              </Button>
            </div>

            {tasks.length > 0 ? (
              <div className="space-y-4">
                {tasks.map((task, idx) => (
                  <div
                    key={task.id}
                    className="relative bg-white border border-slate-200/60 rounded-2xl p-5 group shadow-sm hover:shadow-md transition-all duration-300"
                  >
                    <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setTasks(tasks.filter((t) => t.id !== task.id))
                        }
                        className="h-8 w-8 p-0 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="flex items-start gap-4 mb-2">
                      <div className="mt-2.5 cursor-move text-slate-300 hover:text-slate-500 transition-colors">
                        <GripVertical className="w-5 h-5" />
                      </div>
                      <div className="flex-1 space-y-5 pr-10">
                        <div className="space-y-1.5">
                          <Label className="text-[13px] font-bold text-slate-700 uppercase tracking-wide">
                            Task Title <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            value={task.title}
                            onChange={(e) => {
                              const newTasks = [...tasks];
                              newTasks[idx].title = e.target.value;
                              setTasks(newTasks);
                            }}
                            placeholder="e.g. Check compressor pressure"
                            className="h-12 bg-slate-50/50 border-slate-200 hover:bg-slate-50 focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all rounded-xl shadow-sm text-[15px]"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-[13px] font-bold text-slate-700 uppercase tracking-wide">
                            Task Description
                          </Label>
                          <Textarea
                            value={task.description}
                            onChange={(e) => {
                              const newTasks = [...tasks];
                              newTasks[idx].description = e.target.value;
                              setTasks(newTasks);
                            }}
                            placeholder="Any additional details..."
                            className="min-h-[80px] resize-y bg-slate-50/50 border-slate-200 hover:bg-slate-50 focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all rounded-xl shadow-sm p-4 text-[14px]"
                          />
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-100">
                          <label className="flex items-center gap-3 cursor-pointer group/checkbox">
                            <div className="relative flex items-center justify-center">
                              <input
                                type="checkbox"
                                checked={task.isMandatory}
                                onChange={(e) => {
                                  const newTasks = [...tasks];
                                  newTasks[idx].isMandatory = e.target.checked;
                                  setTasks(newTasks);
                                }}
                                className="peer appearance-none w-5 h-5 border-2 border-slate-300 rounded-md checked:bg-brand-500 checked:border-brand-500 transition-all cursor-pointer"
                              />
                              <svg className="absolute w-3.5 h-3.5 text-white opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                            </div>
                            <span className="text-[14px] font-semibold text-slate-600 group-hover/checkbox:text-slate-900 transition-colors">
                              Mandatory Task
                            </span>
                          </label>

                          <div className="flex items-center gap-3 bg-slate-50 p-1.5 rounded-xl border border-slate-200/60">
                            <Label className="text-[12px] font-bold text-slate-500 uppercase tracking-wider pl-2">
                              Required Media
                            </Label>
                            <Select
                              value={task.requiredMedia}
                              onValueChange={(v) => {
                                const newTasks = [...tasks];
                                newTasks[idx].requiredMedia = v || 'none';
                                setTasks(newTasks);
                              }}
                            >
                              <SelectTrigger className="h-9 w-[140px] bg-white border-slate-200 hover:bg-slate-50 focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all rounded-lg text-[13px] font-semibold shadow-sm">
                                <SelectValue placeholder="Media" />
                              </SelectTrigger>
                              <SelectContent className="rounded-xl shadow-lg border-slate-100 font-medium">
                                <SelectItem value="none">None</SelectItem>
                                <SelectItem value="image">Image / Photo</SelectItem>
                                <SelectItem value="video">Video</SelectItem>
                                <SelectItem value="audio">Audio</SelectItem>
                                <SelectItem value="any">Any Media</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="border-2 border-dashed border-slate-200 rounded-lg p-6 text-center bg-slate-50">
                <p className="text-sm text-slate-500">
                  No tasks configured. The technician will rely solely on the
                  Job Instructions.
                </p>
              </div>
            )}
          </div>

        </CardContent>
      </Card>

      {/* ── Submit ── */}
      <div className="pt-8 border-t border-slate-100 flex justify-end gap-3">
        <Button
          type="submit"
          disabled={loading || !canSubmit}
          className="h-12 px-8 bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-700 hover:to-brand-600 text-white shadow-lg shadow-brand-500/25 hover:shadow-xl hover:shadow-brand-500/30 rounded-xl font-medium transition-all duration-300 hover:-translate-y-0.5"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <Send className="w-5 h-5 mr-2" />
              Create & Dispatch Job
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
