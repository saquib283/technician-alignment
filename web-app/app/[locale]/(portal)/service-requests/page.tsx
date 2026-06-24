'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Search,
  Loader2,
  ChevronRight,
  ChevronLeft,
  AlertTriangle,
  Ticket,
  User,
  Star,
  Paperclip,
  ExternalLink,
  BadgeCheck,
  CheckCircle2,
  Briefcase,
  MapPin,
  ListFilter,
  FileText,
  Users,
  Send,
  Plus,
  Trash2,
  GripVertical,
  Clock,
  Sparkles
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { createJobFromTicketAction } from '@/actions/jobs';
import { summarizeTicketWithAI } from '@/actions/ai-ticket';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DateTimePicker } from '@/components/ui/datetime-picker';

// ─── Priority Helpers ───────────────────────────────────────
const PRIORITY_MAP: Record<number, string> = { 1: 'High', 2: 'Medium', 3: 'Low' };
const PRIORITY_COLORS: Record<string, string> = {
  Low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  High: 'bg-red-50 text-red-700 border-red-200',
};
const STATUS_MAP: Record<number, string> = { 1: 'open', 2: 'closed', 3: 'reopen', 4: 'flagged' };
const STATUS_COLORS: Record<string, string> = {
  open: 'bg-blue-50 text-blue-700 border-blue-200',
  closed: 'bg-slate-50 text-slate-700 border-slate-200',
  reopen: 'bg-amber-50 text-amber-700 border-amber-200',
  flagged: 'bg-orange-50 text-orange-700 border-orange-200',
};

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Status' },
  { value: 'open', label: 'Open' },
  { value: 'closed', label: 'Closed' },
  { value: 'reopen', label: 'Re-open' },
  { value: 'flagged', label: 'Flagged' },
];

const PRIORITY_OPTIONS = [
  { value: 'all', label: 'All Priority' },
  { value: 'High', label: 'High' },
  { value: 'Medium', label: 'Medium' },
  { value: 'Low', label: 'Low' },
];

type Step = 1 | 2 | 3 | 4;

export default function TicketCenterPage() {
  const t = useTranslations('DispatchCenter');
  const [step, setStep] = useState<Step>(1);

  // Step 1 State
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Debounce search query to avoid spamming the API
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('open');
  const [priorityFilter, setPriorityFilter] = useState('all');

  // Queries
  const { data: ticketsData, isLoading: isLoadingTickets, refetch: refetchTickets, isFetching } = useQuery<{ tickets: any[], meta: any }>({
    queryKey: ['tickets', statusFilter, priorityFilter, debouncedSearch, page],
    queryFn: () => {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (priorityFilter !== 'all') params.set('priority', priorityFilter);
      if (debouncedSearch) params.set('search', debouncedSearch);
      params.set('page', page.toString());
      return api.get(`/tickets?${params.toString()}`);
    },
    refetchInterval: step === 1 && !debouncedSearch ? 15000 : false,
  });

  const { data: ticketDetail, isLoading: isLoadingDetail } = useQuery<any>({
    queryKey: ['ticket-detail', selectedTicketId],
    queryFn: () => api.get(`/tickets/${selectedTicketId}`),
    enabled: !!selectedTicketId,
  });

  // Global Lookups
  const { data: outlets = [] } = useQuery<any[]>({
    queryKey: ['outlets'],
    queryFn: () => api.get('/outlets'),
  });

  const { data: jobTypes = [] } = useQuery<any[]>({
    queryKey: ['job-types'],
    queryFn: () => api.get('/job-types'),
  });

  // Step 3 & 4 State (Assignment)
  const [outletId, setOutletId] = useState('');
  const [jobTypeId, setJobTypeId] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [description, setDescription] = useState('');
  const [assignmentType, setAssignmentType] = useState<'internal' | 'external_technician' | 'vendor'>('internal');
  const [technicianId, setTechnicianId] = useState('');
  const [amcContractId, setAmcContractId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [jobCreatedId, setJobCreatedId] = useState<string | null>(null);
  const [scheduledStart, setScheduledStart] = useState('');
  const [scheduledEnd, setScheduledEnd] = useState('');
  const [tasks, setTasks] = useState<Array<{
    id: string;
    title: string;
    description: string;
    isMandatory: boolean;
    requiredMedia: string;
  }>>([]);
  const [isAiGenerating, setIsAiGenerating] = useState(false);

  const handleAutoFillAI = async () => {
    if (!ticketDetail?.ticket) return;
    setIsAiGenerating(true);
    
    // Combine ticket content and replies for structured context
    const content = ticketDetail.ticket.content || '';
    const formattedReplies = ticketDetail.ticket.replies?.map((r: any) => {
      const sender = r.isInternal ? 'Operations Team' : (ticketDetail.ticket.customerName || 'Customer');
      const date = r.createdAt ? new Date(r.createdAt).toLocaleString() : 'Unknown Date';
      return `--- [${date}] Reply from ${sender} ---\n${r.content}`;
    }).join('\n\n') || '';
    
    const fullText = `ORIGINAL TICKET DESCRIPTION:\n${content}\n\nTIMELINE / REPLIES:\n${formattedReplies}`;
    
    try {
      const result = await summarizeTicketWithAI(fullText);
      if (result.success && result.data) {
        if (result.data.description) setDescription(result.data.description);
        if (result.data.priority && ['Low', 'Medium', 'High', 'Urgent'].includes(result.data.priority)) {
          setPriority(result.data.priority);
        }
        if (result.data.tasks && Array.isArray(result.data.tasks)) {
          const newTasks = result.data.tasks.map((t: any) => ({
            id: crypto.randomUUID(),
            title: t.title,
            description: t.description || '',
            isMandatory: t.isMandatory || false,
            requiredMedia: t.requiredMedia || 'None'
          }));
          setTasks(newTasks);
        }
        toast.success('AI successfully configured job details!');
      } else {
        toast.error(result.error || 'Failed to generate AI summary.');
      }
    } catch (e) {
      toast.error('Failed to communicate with AI server.');
    } finally {
      setIsAiGenerating(false);
    }
  };



  const { data: amcsData } = useQuery<any>({
    queryKey: ['amcs', outletId],
    queryFn: () => api.get(`/amc?outletId=${outletId}`),
    enabled: assignmentType !== 'internal' && !!outletId,
  });
  const amcs = Array.isArray(amcsData) ? amcsData : [];

  const { data: internalTechs = [] } = useQuery<any[]>({
    queryKey: ['internal-techs', jobTypeId, outletId, scheduledStart, scheduledEnd],
    queryFn: () => {
      const params = new URLSearchParams({
        technicians: 'true',
      });
      if (jobTypeId) params.append('skillJobTypeId', jobTypeId);
      if (scheduledStart) params.append('scheduledStart', scheduledStart);
      if (scheduledEnd) params.append('scheduledEnd', scheduledEnd);
      return api.get(`/users?${params.toString()}`);
    },
    enabled: step === 3,
  });

  useEffect(() => {
    if (step === 3 && internalTechs.length > 0 && assignmentType === 'internal') {
      // Find first tech without conflicts
      const availableTech = internalTechs.find(t => !t.hasConflict);
      if (availableTech) {
         
        setTechnicianId(availableTech.id);
      } else {
        setTechnicianId(internalTechs[0].id);
      }
    } else if (step === 3 && internalTechs.length === 0) {
      setTechnicianId('');
    }
  }, [internalTechs, step, assignmentType]);

  const { data: externalVendors = [] } = useQuery<any[]>({
    queryKey: ['external-vendors', outletId],
    queryFn: () => {
      const params = new URLSearchParams({ role: 'external_technician' });
      if (outletId) params.append('outletId', outletId);
      return api.get(`/users?${params.toString()}`);
    },
    enabled: assignmentType === 'external_technician' && step === 3,
  });

  const { data: vendorsData } = useQuery<any>({
    queryKey: ['vendors-list', outletId],
    queryFn: () => {
      const params = new URLSearchParams();
      if (outletId) params.append('outletId', outletId);
      return api.get(`/vendors?${params.toString()}`);
    },
    enabled: assignmentType === 'vendor' && step === 3,
  });
  const vendors = Array.isArray(vendorsData) ? vendorsData : [];

  // Auto-map Context from Ticket to Job Configuration
  useEffect(() => {
    if (ticketDetail?.ticket && step === 2) {
      const t = ticketDetail.ticket;

      // 1. Auto-map Outlet based on Ticket Customer
      const customerName = t.get_customer?.full_name || t.customer?.full_name || '';
      if (customerName && outlets.length > 0 && !outletId) {
        // Try exact or partial match
        const matchedOutlet = outlets.find((o: any) =>
          o.name.toLowerCase() === customerName.toLowerCase() ||
          customerName.toLowerCase().includes(o.name.toLowerCase()) ||
          o.name.toLowerCase().includes(customerName.toLowerCase())
        );
        if (matchedOutlet) {
           
          setOutletId(matchedOutlet.id);
        }
      }

      // 2. Auto-map Job Type based on Ticket Product Category
      const categoryName = t.get_product_category?.title || t.product_category?.title || '';
      if (categoryName && jobTypes.length > 0 && !jobTypeId) {
        const matchedJobType = jobTypes.find((jt: any) =>
          jt.name.toLowerCase() === categoryName.toLowerCase() ||
          categoryName.toLowerCase().includes(jt.name.toLowerCase()) ||
          jt.name.toLowerCase().includes(categoryName.toLowerCase())
        );
        if (matchedJobType) {
          setJobTypeId(matchedJobType.id);
        }
      }

      // 3. Pre-fill Priority
      const priorityName = PRIORITY_MAP[t.priority] || 'Medium';
      setPriority(priorityName);

      // 4. Pre-fill Instructions (Removed per user request)
      // We leave description empty for manual entry
    }
  }, [ticketDetail, outlets, jobTypes, step, outletId, jobTypeId, description]);

  const handleTicketSelect = (id: number) => {
    setSelectedTicketId(id);
    setStep(2);
  };

  const resetFlow = () => {
    sessionStorage.removeItem('serviceRequestDraft');
    setSelectedTicketId(null);
    setSearchQuery('');
    setPage(1);
    setStatusFilter('open');
    setPriorityFilter('all');
    setJobCreatedId(null);
    setScheduledStart('');
    setScheduledEnd('');
    setTasks([]);
    setStep(1);
    refetchTickets();
  };

  const handleAssign = async () => {
    const isTechRequired = assignmentType !== 'external_technician';
    if (!ticketDetail?.ticket || !outletId || !jobTypeId || !description || (isTechRequired && !technicianId)) {
      toast.error('Please fill all required fields');
      return;
    }

    if (!scheduledStart || !scheduledEnd) {
      toast.error('Please select both scheduled start and end times');
      return;
    }

    if (new Date(scheduledEnd) <= new Date(scheduledStart)) {
      toast.error('Scheduled end time must be after start time');
      return;
    }

    if (assignmentType === 'internal') {
      const selectedTech = internalTechs.find((t: any) => t.id === technicianId);
      if (selectedTech?.hasConflict) {
        toast.error('The selected technician has a scheduling conflict.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const result = await createJobFromTicketAction({
        externalTicketId: ticketDetail.ticket.id,
        externalTicketNo: ticketDetail.ticket.ticket_no,
        externalTicketData: ticketDetail.ticket,
        outletId,
        jobTypeId,
        priority,
        description,
        isExternal: assignmentType !== 'internal',
        technicianId: (assignmentType === 'vendor' || !technicianId) ? undefined : technicianId,
        vendorId: (assignmentType === 'vendor' && technicianId) ? technicianId : undefined,
        scheduledStart,
        scheduledEnd,
        tasks: tasks.map((t, idx) => ({
          title: t.title,
          description: t.description || undefined,
          isMandatory: t.isMandatory,
          requiredMedia: t.requiredMedia,
          sortOrder: idx,
        })),
      });

      if (result.success) {
        toast.success('Job Created & Assigned Successfully');
        setJobCreatedId(result.jobId || 'new');
        setStep(4);
        sessionStorage.removeItem('serviceRequestDraft');
      } else {
        toast.error(result.error || 'Failed to create job');
      }
    } catch (err) {
      toast.error('An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const steps = [
    { num: 1, title: t('selectTicket'), icon: Search },
    { num: 2, title: t('reviewDetails'), icon: FileText },
    { num: 3, title: t('configureAssignment'), icon: Users },
    { num: 4, title: t('dispatch'), icon: Send }
  ];

  const tickets = ticketsData?.tickets || [];

  return (
    <div className="flex flex-col h-full w-full max-w-6xl mx-auto py-8 space-y-8 px-4 sm:px-6 relative z-10">

      {/* HEADER & ELEGANT STEPPER */}
      <div className="rounded-3xl border-0 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.06)] bg-white/90 backdrop-blur-xl p-8 relative overflow-hidden flex flex-col gap-6">
        <div className="absolute top-0 right-0 -mt-16 -mr-16 w-64 h-64 bg-brand-100 rounded-full blur-3xl opacity-40 pointer-events-none mix-blend-multiply" />
        <div className="absolute bottom-0 left-0 -mb-16 -ml-16 w-64 h-64 bg-purple-100 rounded-full blur-3xl opacity-40 pointer-events-none mix-blend-multiply" />

        {/* Title Section */}
        <div className="relative flex items-start gap-4 z-10">
          <div className="p-3.5 rounded-2xl bg-brand-100 text-brand-600 flex items-center justify-center shrink-0 mt-0.5">
            <Ticket className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-semibold font-heading tracking-tight text-slate-900">
              {t('dispatchCenter')}
            </h1>
            <p className="text-slate-500 mt-2 text-sm md:text-base max-w-md">{t('dispatchDesc')}</p>
          </div>
        </div>

        {/* Stepper Section */}
        <div className="flex items-center gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] w-full border-t border-slate-100 pt-6 pb-2 px-1 -mx-1 relative z-10">
          {steps.map((s, idx) => {
            const isActive = step === s.num;
            const isPast = step > s.num;
            const StepIcon = s.icon;

            return (
              <div key={s.num} className="flex items-center shrink-0">
                <div
                  className={`flex items-center justify-center h-10 px-5 rounded-full text-sm font-semibold transition-all duration-300
                    ${isActive ? 'bg-brand-600 text-white shadow-md ring-4 ring-brand-600/20' :
                      isPast ? 'text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 hover:text-brand-600 cursor-pointer' :
                        'text-slate-400 bg-transparent border border-transparent'}
                  `}
                >
                  {isPast ? <CheckCircle2 className="w-4 h-4 mr-2 text-slate-700" /> : <StepIcon className={`w-4 h-4 mr-2 ${isActive ? 'text-white' : 'text-slate-400'}`} />}
                  <span>{s.num}. {s.title}</span>
                </div>
                {idx < steps.length - 1 && (
                  <div className="w-8 flex justify-center shrink-0">
                    <ChevronRight className="w-4 h-4 text-slate-300" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 rounded-3xl border-0 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.06)] bg-white/90 backdrop-blur-xl overflow-hidden flex flex-col relative min-h-[500px]">

        {/* STEP 1: LOCATE */}
        {step === 1 && (
          <div className="p-6 md:p-10 h-full flex flex-col">
            <div className="mb-6 flex flex-col gap-5 border-b border-slate-100 pb-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="shrink-0">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-xl font-bold font-heading text-slate-800 tracking-tight">{t('selectATicket')}</h2>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase bg-blue-50 text-blue-700 border border-blue-200/60 shadow-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                      {t('latestTickets')}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 mt-1 max-w-md">{t('searchDesc')}</p>
                </div>

                <div className="relative w-full md:w-[320px] shrink-0">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input
                    placeholder={t('searchPlaceholder')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 h-10 bg-slate-50 border-slate-200 shadow-sm rounded-lg focus:bg-white focus:ring-brand-500/20 focus:border-brand-500 w-full transition-colors"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full">
                {/* Status Filter */}
                <div className="flex flex-wrap items-center gap-1 bg-slate-50/80 p-1 rounded-xl border border-slate-200 shadow-sm">
                  {STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => { setStatusFilter(opt.value); setPage(1); }}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all duration-300 ${statusFilter === opt.value
                          ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
                          : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
                        }`}
                    >
                      {opt.value === 'all' ? t('allStatus') : opt.value === 'open' ? t('open') : opt.value === 'closed' ? t('closed') : opt.value === 'reopen' ? t('reOpen') : t('flagged')}
                    </button>
                  ))}
                </div>

                {/* Priority Filter */}
                <div className="flex flex-wrap items-center gap-1 bg-slate-50/80 p-1 rounded-xl border border-slate-200 shadow-sm">
                  {PRIORITY_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => { setPriorityFilter(opt.value); setPage(1); }}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all duration-300 ${priorityFilter === opt.value
                          ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
                          : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
                        }`}
                    >
                      {opt.value === 'all' ? t('allPriority') : opt.value === 'High' ? t('high') : opt.value === 'Medium' ? t('medium') : t('low')}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-1 -mx-1">
              {isLoadingTickets && tickets.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-slate-500">
                  <Loader2 className="w-8 h-8 animate-spin mb-4 text-brand-500" />
                  <p className="text-sm font-medium">{t('fetchingTickets')}</p>
                </div>
              ) : tickets.length === 0 ? (
                <div className="text-center py-20 rounded-2xl border-2 border-slate-200 border-dashed bg-slate-50/50">
                  <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm border border-slate-100 mx-auto mb-4">
                    <ListFilter className="w-8 h-8 text-slate-300" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-800 mb-1">{t('noTicketsFound')}</h3>
                  <p className="text-sm text-slate-500">{t('adjustSearch')}</p>
                </div>
              ) : (
                <div className="rounded-2xl overflow-hidden bg-white shadow-sm border border-slate-100">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                      <tr>
                        <th className="px-5 py-3.5 whitespace-nowrap">{t('ticketId')}</th>
                        <th className="px-5 py-3.5">{t('title')}</th>
                        <th className="px-5 py-3.5 whitespace-nowrap">{t('customer')}</th>
                        <th className="px-5 py-3.5 whitespace-nowrap">{t('status')}</th>
                        <th className="px-5 py-3.5 whitespace-nowrap">{t('priority')}</th>
                        <th className="px-5 py-3.5 whitespace-nowrap">{t('date')}</th>
                        <th className="px-5 py-3.5 whitespace-nowrap text-right">{t('action')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {tickets.map((t: any) => (
                        <tr
                          key={t.id}
                          className="hover:bg-brand-50/50 transition-colors group cursor-pointer"
                          onClick={() => handleTicketSelect(t.id)}
                        >
                          <td className="px-5 py-4 whitespace-nowrap">
                            <div className="flex flex-col items-start gap-1">
                              <span className="font-mono font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md text-xs border border-slate-200/60">
                                {t.ticket_no}
                              </span>
                              {t.id && t.id.toString() !== t.ticket_no && (
                                <span className="text-[10px] font-medium text-slate-400">
                                  ID: {t.id}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <div className="font-semibold text-slate-900 group-hover:text-brand-700 transition-colors line-clamp-1">
                              {t.title}
                            </div>
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-2 text-slate-600">
                              <User className="w-4 h-4 text-slate-400" />
                              <span className="truncate max-w-[150px]">{t.customer_name || t('unknown')}</span>
                            </div>
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-md border tracking-wide uppercase ${STATUS_COLORS[STATUS_MAP[t.status] || 'open']}`}>
                              {(STATUS_MAP[t.status] || 'Unknown').replace('-', ' ')}
                            </span>
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-md border tracking-wide uppercase ${PRIORITY_COLORS[PRIORITY_MAP[t.priority] || 'Medium']}`}>
                              {PRIORITY_MAP[t.priority] || 'Medium'}
                            </span>
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap text-slate-500">
                            {new Date(t.created_at).toLocaleDateString()}
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap text-right">
                            <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-slate-400 group-hover:text-brand-600 group-hover:bg-brand-100/50 rounded-lg">
                              <ChevronRight className="w-5 h-5" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {ticketsData?.meta && ticketsData.meta.last_page > 1 && (
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between shrink-0">
                <span className="text-sm font-medium text-slate-500">
                  {t('showing')} <span className="text-slate-900">{tickets.length}</span> {t('of')} <span className="text-slate-900">{ticketsData.meta.total}</span> {t('tickets')}
                </span>
                <div className="flex items-center gap-2 bg-slate-50 p-1 rounded-lg border border-slate-200">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="hover:bg-white hover:shadow-sm"
                    disabled={page === 1 || isFetching}
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                  >
                    {t('previous')}
                  </Button>
                  <span className="text-sm font-semibold text-brand-700 px-3 py-1 bg-brand-50 rounded-md">
                    {page} / {ticketsData.meta.last_page}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="hover:bg-white hover:shadow-sm"
                    disabled={page >= ticketsData.meta.last_page || isFetching}
                    onClick={() => setPage(p => p + 1)}
                  >
                    {t('next')}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: REVIEW */}
        {step === 2 && (
          <div className="h-full flex flex-col">
            {isLoadingDetail ? (
              <div className="flex-1 flex flex-col items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-slate-400 mb-3" />
                <p className="text-sm text-slate-500">{t('fetchingDetails')}</p>
              </div>
            ) : ticketDetail?.ticket ? (
              <>
                <div className="flex-1 overflow-y-auto p-8">
                  <div className="max-w-4xl mx-auto space-y-6">

                    {ticketDetail.existingJobs && ticketDetail.existingJobs.length > 0 && (
                      <div className="p-4 bg-amber-50 border border-amber-200 rounded-md flex gap-3 items-start">
                        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                        <div className="w-full">
                          <h4 className="font-medium text-amber-900 text-sm">
                            {ticketDetail.existingJobs.length === 1 ? t('jobAlreadyExists') : `${ticketDetail.existingJobs.length} ${t('jobsAlreadyExist')}`}
                          </h4>
                          <div className="text-sm text-amber-800 mt-1 space-y-1">
                            <p>{t('jobsAlreadyExistDesc')}</p>
                            <ul className="list-disc pl-4 mt-2">
                              {ticketDetail.existingJobs.map((job: any) => (
                                <li key={job.id}>
                                  Job ID: <span className="font-mono text-xs">{job.id}</span> (State: <strong>{job.state}</strong>) on {new Date(job.createdAt).toLocaleDateString()}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-sm font-mono font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                            {ticketDetail.ticket.ticket_no}
                          </span>
                          {ticketDetail.ticket.id && ticketDetail.ticket.id.toString() !== ticketDetail.ticket.ticket_no && (
                            <span className="text-xs font-medium text-slate-400 border border-slate-200 px-2 py-0.5 rounded">
                              ID: {ticketDetail.ticket.id}
                            </span>
                          )}
                          <span className={`text-[10px] font-medium px-2 py-0.5 rounded border ${STATUS_COLORS[ticketDetail.ticket.status] || STATUS_COLORS['open']}`}>
                            {ticketDetail.ticket.status}
                          </span>
                          <span className={`text-[10px] font-medium px-2 py-0.5 rounded border ${PRIORITY_COLORS[PRIORITY_MAP[ticketDetail.ticket.priority] || 'Medium']}`}>
                            {PRIORITY_MAP[ticketDetail.ticket.priority] || 'Medium'} Priority
                          </span>
                        </div>
                        <h2 className="text-xl font-semibold text-slate-900">
                          {ticketDetail.ticket.title}
                        </h2>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="md:col-span-2 space-y-6">
                        <div>
                          <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">{t('description')}</h4>
                          <div
                            className="text-sm text-slate-700 bg-slate-50 p-4 rounded-md border border-slate-200 prose prose-sm max-w-none"
                            dangerouslySetInnerHTML={{ __html: ticketDetail.ticket.content || t('noDescription') }}
                          />
                        </div>

                        {ticketDetail.ticket.attachments?.length > 0 && (
                          <div>
                            <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                              <Paperclip className="w-3.5 h-3.5" /> {t('attachments')}
                            </h4>
                            <div className="flex flex-wrap gap-2">
                              {ticketDetail.ticket.attachments.map((f: any) => (
                                <a
                                  key={f.id}
                                  href={f.file_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded text-sm text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
                                >
                                  <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                                  {f.file_name}
                                </a>
                              ))}
                            </div>
                          </div>
                        )}

                        {ticketDetail.ticket.replies?.length > 0 && (
                          <div className="pt-4 border-t border-slate-200">
                            <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
                              {t('ticketTimeline')} ({ticketDetail.ticket.replies.length})
                            </h4>
                            <div className="space-y-4">
                              {ticketDetail.ticket.replies.map((reply: any) => (
                                <div key={reply.id} className="bg-slate-50 p-4 rounded-md border border-slate-200">
                                  <div className="flex justify-between items-center mb-2 pb-2 border-b border-slate-200">
                                    <span className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                                      <User className="w-3.5 h-3.5 text-slate-400" />
                                      {reply.user?.name || t('customerSystem')}
                                    </span>
                                    <span className="text-xs text-slate-500">{new Date(reply.created_at).toLocaleString()}</span>
                                  </div>
                                  <div
                                    className="text-sm text-slate-700 prose prose-sm max-w-none prose-p:my-1 prose-p:leading-relaxed"
                                    dangerouslySetInnerHTML={{ __html: reply.content || t('noContent') }}
                                  />
                                  {reply.attachments?.length > 0 && (
                                    <div className="mt-3 pt-3 border-t border-slate-200 flex flex-wrap gap-2">
                                      {reply.attachments.map((f: any) => (
                                        <a
                                          key={f.id}
                                          href={f.file_url}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="flex items-center gap-1.5 px-2 py-1 bg-white border border-slate-200 rounded text-xs text-slate-600 hover:bg-slate-50 transition-colors"
                                        >
                                          <Paperclip className="w-3 h-3 text-slate-400" />
                                          {f.file_name}
                                        </a>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="bg-slate-50 p-4 rounded-md border border-slate-200">
                          <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">{t('details')}</h4>
                          <div className="space-y-4">
                            <div>
                              <p className="text-xs text-slate-500 mb-1">{t('name')}</p>
                              <p className="text-sm font-medium text-slate-900">{ticketDetail.ticket.customer?.name || t('na')}</p>
                            </div>
                            <div>
                              <p className="text-xs text-slate-500 mb-1">{t('email')}</p>
                              <p className="text-sm text-slate-700">{ticketDetail.ticket.customer?.email || t('na')}</p>
                            </div>
                            <div>
                              <p className="text-xs text-slate-500 mb-1">{t('submitted')}</p>
                              <p className="text-sm text-slate-700">{new Date(ticketDetail.ticket.created_at).toLocaleString()}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-between items-center">
                  <Button variant="outline" onClick={() => setStep(1)} className="text-slate-600 bg-white">
                    <ChevronLeft className="w-4 h-4 mr-2" /> {t('back')}
                  </Button>
                  <Button onClick={() => {
                    setStep(3);
                    if (!description && tasks.length === 0) handleAutoFillAI();
                  }} className="bg-slate-900 hover:bg-slate-800 text-white">
                    {t('proceedToConfigure')} <ChevronRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </>
            ) : null}
          </div>
        )}

        {/* STEP 3: CONFIGURE */}
        {step === 3 && (
          <div className="h-full flex flex-col">
            <div className="flex-1 overflow-y-auto p-4 md:p-8">
              <div className="max-w-4xl mx-auto space-y-8">

                <Card className="animate-slide-up border-0 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.06)] rounded-3xl bg-white/90 backdrop-blur-xl overflow-hidden relative">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-brand-50 rounded-full blur-3xl opacity-60 pointer-events-none mix-blend-multiply" />
                  <CardHeader className="bg-slate-50/50 border-b border-slate-100/50 pb-4 px-8 pt-6 relative z-10">
                    <CardTitle className="text-lg font-bold font-heading text-slate-700 flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-brand-100 text-brand-600"><Briefcase size={18}/></div>
                      {t('jobConfiguration')}
                    </CardTitle>
                    <p className="text-sm text-slate-500 font-normal pl-11">{t('jobConfigDesc')}</p>
                  </CardHeader>
                  <CardContent className="p-8 relative z-10">

                    <div className="space-y-8">

                      {/* Outlet, Type & Priority */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-2">
                          <Label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">{t('targetOutlet')}</Label>
                          <Select value={outletId} onValueChange={(v) => setOutletId(v || '')}>
                            <SelectTrigger className="h-10 rounded-lg border-slate-200 bg-white hover:bg-slate-50 focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 shadow-sm transition-all w-full text-sm">
                              <SelectValue placeholder={t('selectOutlet')}>
                                {outletId ? outlets.find((o: any) => o.id === outletId)?.name : null}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent className="rounded-lg shadow-md border-slate-100">
                              {outlets.map((o: any) => (
                                <SelectItem key={o.id} value={o.id}>
                                  {o.name} <span className="text-slate-400 ml-1">({o.city})</span>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {!outletId && <p className="text-[10px] font-medium text-amber-600 mt-1 uppercase tracking-wider">{t('required')}</p>}
                        </div>

                        <div className="space-y-2">
                          <Label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">{t('jobType')}</Label>
                          <Select value={jobTypeId} onValueChange={(v) => {
                            if (v === 'create_new') {
                              const locale = window.location.pathname.split('/')[1] || 'en';
                              window.location.href = `/${locale}/job-types`;
                            } else {
                              setJobTypeId(v || '');
                            }
                          }}>
                            <SelectTrigger className="h-10 rounded-lg border-slate-200 bg-white hover:bg-slate-50 focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 shadow-sm transition-all w-full text-sm">
                              <SelectValue placeholder={t('category')}>
                                {jobTypeId && jobTypeId !== 'create_new' ? jobTypes.find((j: any) => j.id === jobTypeId)?.name : null}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent className="rounded-lg shadow-md border-slate-100">
                              {jobTypes.map((jt: any) => (
                                <SelectItem key={jt.id} value={jt.id}>{jt.name}</SelectItem>
                              ))}
                              <SelectItem value="create_new" className="text-brand-600 font-medium cursor-pointer border-t border-slate-100 mt-1 pt-2 hover:bg-brand-50 focus:bg-brand-50 focus:text-brand-700">
                                <div className="flex items-center gap-2">
                                  <Plus className="w-3.5 h-3.5" />
                                  {t('createNewJobType')}
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">{t('priority')}</Label>
                          <Select value={priority} onValueChange={(v) => setPriority(v || 'Medium')}>
                            <SelectTrigger className="h-10 rounded-lg border-slate-200 bg-white hover:bg-slate-50 focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 shadow-sm transition-all w-full text-sm">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="rounded-lg shadow-md border-slate-100">
                              <SelectItem value="Low">{t('low')}</SelectItem>
                              <SelectItem value="Medium">{t('medium')}</SelectItem>
                              <SelectItem value="High">{t('high')}</SelectItem>
                              <SelectItem value="Urgent">{t('urgent')}</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {/* Scheduled Start & End Time Pickers */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-100">
                        <div className="space-y-2">
                          <Label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">{t('scheduledStart')}</Label>
                          <DateTimePicker
                            date={scheduledStart ? new Date(scheduledStart) : undefined}
                            setDate={(d) => setScheduledStart(d ? d.toISOString() : '')}
                            placeholder={t('selectStartDate')}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">{t('scheduledEnd')}</Label>
                          <DateTimePicker
                            date={scheduledEnd ? new Date(scheduledEnd) : undefined}
                            setDate={(d) => setScheduledEnd(d ? d.toISOString() : '')}
                            placeholder={t('selectEndDate')}
                          />
                        </div>
                        {scheduledStart && scheduledEnd && new Date(scheduledEnd) > new Date(scheduledStart) && (
                          <div className="md:col-span-2 flex items-center gap-2 text-sm text-brand-700 bg-brand-50 p-3 rounded-lg border border-brand-100 mt-2">
                            <Clock className="w-4 h-4" />
                            <span>
                              {t('technicianRequiredFor')} <strong>{(() => {
                                const start = new Date(scheduledStart);
                                const end = new Date(scheduledEnd);
                                const diffMs = end.getTime() - start.getTime();
                                const diffMins = Math.floor(diffMs / 60000);
                                const days = Math.floor(diffMins / (24 * 60));
                                const hours = Math.floor((diffMins % (24 * 60)) / 60);
                                const mins = diffMins % 60;
                                const parts = [];
                                if (days > 0) parts.push(`${days} day${days > 1 ? 's' : ''}`);
                                if (hours > 0) parts.push(`${hours} hr${hours > 1 ? 's' : ''}`);
                                if (mins > 0) parts.push(`${mins} min`);
                                return parts.join(' ');
                              })()}</strong>
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Technician Selection */}
                      <div className="space-y-4 pt-6 border-t border-slate-100">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <Label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Assigned Technician</Label>

                          <div className="flex bg-slate-100 p-1 rounded-lg">
                            <button
                              type="button"
                              onClick={() => { setAssignmentType('internal'); setTechnicianId(''); }}
                              className={`text-xs font-medium px-4 py-1.5 rounded-md transition-all ${assignmentType === 'internal' ? 'bg-white shadow-sm text-slate-800 border border-slate-200' : 'text-slate-500 hover:text-slate-700 border border-transparent'}`}
                            >
                              Internal Technician
                            </button>
                            <button
                              type="button"
                              onClick={() => { setAssignmentType('external_technician'); setTechnicianId(''); }}
                              className={`text-xs font-medium px-4 py-1.5 rounded-md transition-all ${assignmentType === 'external_technician' ? 'bg-white shadow-sm text-slate-800 border border-slate-200' : 'text-slate-500 hover:text-slate-700 border border-transparent'}`}
                            >
                              External Technician
                            </button>
                            <button
                              type="button"
                              onClick={() => { setAssignmentType('vendor'); setTechnicianId(''); }}
                              className={`text-xs font-medium px-4 py-1.5 rounded-md transition-all ${assignmentType === 'vendor' ? 'bg-white shadow-sm text-slate-800 border border-slate-200' : 'text-slate-500 hover:text-slate-700 border border-transparent'}`}
                            >
                              Vendor
                            </button>
                          </div>
                        </div>

                        {assignmentType === 'internal' && (
                          <div className="space-y-3">
                            {internalTechs.length > 0 ? (
                              <>
                                <Select value={technicianId} onValueChange={(v) => setTechnicianId(v || '')}>
                                  <SelectTrigger className="h-10 rounded-lg border-slate-200 bg-white hover:bg-slate-50 focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 shadow-sm transition-all w-full text-sm">
                                    <SelectValue placeholder="Select a technician...">
                                      {technicianId ? (() => {
                                        const tech = internalTechs.find((t: any) => t.id === technicianId);
                                        return tech ? tech.name : null;
                                      })() : null}
                                    </SelectValue>
                                  </SelectTrigger>
                                  <SelectContent className="rounded-lg shadow-md border-slate-100">
                                    {internalTechs.map((tech: any) => (
                                      <SelectItem key={tech.id} value={tech.id}>
                                        <div className="flex items-center gap-3 py-1">
                                          <div className="flex flex-col">
                                            <span className="font-medium">
                                              {tech.name} {tech.hasConflict ? ' (⚠️ Conflict)' : ''}
                                            </span>
                                            <span className="text-xs text-slate-500">
                                              {tech.avgRating > 0 ? `★ ${tech.avgRating}` : 'No rating'}
                                              {' · '}
                                              {tech.completedThisWeek || 0} done this week
                                              {tech.jobsInProgressToday > 0 ? ` · ${tech.jobsInProgressToday} active today` : ''}
                                            </span>
                                          </div>
                                        </div>
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>

                                {/* Selected Technician Detail Card */}
                                {technicianId && (() => {
                                  const selectedTech = internalTechs.find((t: any) => t.id === technicianId);
                                  if (!selectedTech) return null;
                                  return (
                                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                                      <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 font-bold text-sm uppercase shadow-sm">
                                          {selectedTech.name.charAt(0)}
                                        </div>
                                        <div className="flex-1">
                                          <p className="text-sm font-semibold text-slate-900">{selectedTech.name}</p>
                                          <p className="text-xs text-slate-500">Internal Technician</p>
                                        </div>
                                        <div className="flex items-center gap-3 text-xs text-slate-500">
                                          {selectedTech.hasConflict && (
                                            <span className="bg-red-50 text-red-700 px-2 py-1 rounded-md border border-red-200 uppercase font-bold tracking-widest text-[9px]">
                                              ⚠️ Conflict
                                            </span>
                                          )}
                                          {selectedTech.avgRating > 0 && (
                                            <span className="flex items-center gap-1 bg-amber-50 text-amber-700 px-2 py-1 rounded-md border border-amber-200">
                                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                              {selectedTech.avgRating}
                                            </span>
                                          )}
                                          {selectedTech.jobsInProgressToday > 0 && (
                                            <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-md border border-blue-200">
                                              {selectedTech.jobsInProgressToday} active
                                            </span>
                                          )}
                                        </div>
                                      </div>

                                      {selectedTech.hasConflict && selectedTech.conflictDetails && selectedTech.conflictDetails.length > 0 && (
                                        <div className="bg-red-50/40 border border-red-100/50 rounded-lg p-3 space-y-1 text-xs">
                                          <p className="font-bold text-red-800">Overlap Schedule Conflicts:</p>
                                          {selectedTech.conflictDetails.map((conf: any) => (
                                            <div key={conf.id} className="text-slate-600 leading-tight">
                                              • <strong>{conf.jobTypeName}</strong> at {conf.outletName || 'Outlet'}:{' '}
                                              {new Date(conf.scheduledStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} -{' '}
                                              {new Date(conf.scheduledEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })()}
                              </>
                            ) : (
                              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                                <p className="text-sm text-slate-500 text-center py-2">No internal technician is currently available.</p>
                              </div>
                            )}
                          </div>
                        )}

                        {assignmentType === 'external_technician' && (
                          <div className="space-y-3">
                            <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
                              <div className="mt-0.5"><Clock className="w-5 h-5 text-amber-600" /></div>
                              <div>
                                <h4 className="text-sm font-semibold text-amber-900">To Be Determined</h4>
                                <p className="text-xs text-amber-800 mt-1">
                                  You do not need to assign an external technician right now. Once the job is created, an onboarding link will be generated for the technician to self-register and accept the job.
                                </p>
                              </div>
                            </div>

                          </div>
                        )}

                        {assignmentType === 'vendor' && (
                          <div className="space-y-3">
                            {vendors.length > 0 ? (
                              <Select value={technicianId} onValueChange={(v) => {
                                if (v === 'onboard_new') {
                                  const locale = window.location.pathname.split('/')[1] || 'en';
                                  window.location.href = `/${locale}/vendors`;
                                } else {
                                  setTechnicianId(v || '');
                                }
                              }}>
                                <SelectTrigger className="h-10 rounded-lg border-slate-200 bg-white hover:bg-slate-50 focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 shadow-sm transition-all w-full text-sm">
                                  <SelectValue placeholder="Select a vendor organization...">
                                    {technicianId ? (() => {
                                      const v = vendors.find((v: any) => v.id === technicianId);
                                      return v ? v.name : null;
                                    })() : null}
                                  </SelectValue>
                                </SelectTrigger>
                                <SelectContent className="rounded-lg shadow-md border-slate-100">
                                  {vendors.map((v: any) => (
                                    <SelectItem key={v.id} value={v.id}>
                                      <div className="flex items-center gap-3 py-1">
                                        <div className="flex flex-col">
                                          <span className="font-medium">{v.name}</span>
                                          <span className="text-xs text-slate-500">{v.email || v.phone || 'Vendor'}</span>
                                        </div>
                                      </div>
                                    </SelectItem>
                                  ))}
                                  <SelectItem value="onboard_new" className="text-brand-600 font-medium cursor-pointer border-t border-slate-100 mt-1 pt-2 hover:bg-brand-50 focus:bg-brand-50 focus:text-brand-700">
                                    <div className="flex items-center gap-2">
                                      <Plus className="w-3.5 h-3.5" />
                                      Register new vendor organization...
                                    </div>
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            ) : (
                              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex flex-col items-center gap-3">
                                <p className="text-sm text-amber-800 text-center py-1">No vendors are currently registered.</p>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    const locale = window.location.pathname.split('/')[1] || 'en';
                                    window.location.href = `/${locale}/vendors`;
                                  }}
                                  className="bg-white border-amber-300 text-amber-700 hover:bg-amber-100"
                                >
                                  <Plus className="w-3.5 h-3.5 mr-1" /> Register Vendor
                                </Button>
                              </div>
                            )}

                            {/* Selected Vendor Detail Card */}
                            {technicianId && (() => {
                              const selectedVendor = vendors.find((v: any) => v.id === technicianId);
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
                                      <p className="text-xs text-slate-500">Vendor Organization</p>
                                    </div>
                                  </div>
                                </div>
                              );
                            })()}
                          </div>
                        )}



                        {!technicianId && assignmentType !== 'external_technician' && <p className="text-xs text-amber-600">A technician must be selected to proceed.</p>}
                      </div>

                      {/* Job Instructions */}
                      <div className="space-y-3 pt-6 border-t border-slate-100">
                          <div className="flex items-center justify-between mb-2">
                            <Label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">{t('jobInstructions')}</Label>
                            <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">{t('required')}</span>
                          </div>
                          <p className="text-xs text-slate-500 mb-3">{t('provideClearInstructions')}</p>
                          <div className="flex justify-end">
                            <Button
                              variant="outline"
                              size="sm"
                              className="bg-gradient-to-r from-indigo-50 to-purple-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100 font-bold shadow-sm transition-all h-8"
                              onClick={handleAutoFillAI}
                              disabled={isAiGenerating}
                            >
                              {isAiGenerating ? <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 mr-2 text-indigo-500" />}
                              {isAiGenerating ? 'Analyzing...' : 'Auto-fill with AI'}
                            </Button>
                          </div>
                        <Textarea
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder={t('describeProblem')}
                          className="min-h-[140px] rounded-lg border-slate-200 bg-white hover:bg-slate-50 focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 shadow-sm transition-all resize-y text-sm p-4"
                        />
                      </div>

                      {/* Tasks */}
                      <div className="space-y-4 pt-4 border-t border-slate-100 mt-8">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                              <Label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">{t('taskListOptional')}</Label>
                              <span className="text-xs text-slate-500 font-normal ml-2">{t('configureSpecificTasks')}</span>
                            </div>
                            <Button type="button" variant="outline" size="sm" onClick={() => setTasks([...tasks, { id: Date.now().toString(), title: '', description: '', isMandatory: false, requiredMedia: 'none' }])} className="text-brand-700 bg-brand-50 hover:bg-brand-100 border-brand-200">
                              <Plus className="w-4 h-4 mr-1.5" /> {t('addTask')}
                            </Button>
                          </div>

                        {tasks.length > 0 ? (
                          <div className="space-y-4">
                            {tasks.map((task, idx) => (
                              <div key={task.id} className="relative bg-slate-50 border border-slate-200 rounded-lg p-4 group">
                                <div className="absolute top-4 right-4">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setTasks(tasks.filter(t => t.id !== task.id))}
                                    className="h-8 w-8 p-0 text-slate-400 hover:text-red-600 hover:bg-red-50"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>

                                <div className="flex items-start gap-3 mb-3">
                                  <div className="mt-1 cursor-move text-slate-300 hover:text-slate-500 transition-colors">
                                    <GripVertical className="w-4 h-4" />
                                  </div>
                                  <div className="flex-1 space-y-4 pr-8">
                                    <div className="space-y-1.5">
                                      <Label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{t('taskTitle')} <span className="text-red-500">*</span></Label>
                                      <Input
                                        value={task.title}
                                        onChange={(e) => {
                                          const newTasks = [...tasks];
                                          newTasks[idx].title = e.target.value;
                                          setTasks(newTasks);
                                        }}
                                        placeholder={t('taskTitlePlaceholder')}
                                        className="h-9 bg-white"
                                      />
                                    </div>

                                    <div className="space-y-1.5">
                                      <Label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{t('taskDescription')}</Label>
                                      <Textarea
                                        value={task.description}
                                        onChange={(e) => {
                                          const newTasks = [...tasks];
                                          newTasks[idx].description = e.target.value;
                                          setTasks(newTasks);
                                        }}
                                        placeholder={t('taskDescPlaceholder')}
                                        className="h-16 resize-none bg-white text-sm"
                                      />
                                    </div>

                                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-2 border-t border-slate-200/60">
                                      <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={task.isMandatory}
                                          onChange={(e) => {
                                            const newTasks = [...tasks];
                                            newTasks[idx].isMandatory = e.target.checked;
                                            setTasks(newTasks);
                                          }}
                                          className="w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500 cursor-pointer"
                                        />
                                        <Label className="text-[11px] font-medium text-slate-700">{t('mandatoryTask')}</Label>
                                      </label>

                                      <div className="flex items-center">
                                        <Label className="text-[11px] font-medium text-slate-600 mr-2 shrink-0">{t('requiredMedia')}</Label>
                                        <Select
                                          value={task.requiredMedia}
                                          onValueChange={(v) => {
                                            const newTasks = [...tasks];
                                            newTasks[idx].requiredMedia = v || 'none';
                                            setTasks(newTasks);
                                          }}
                                        >
                                          <SelectTrigger className="h-8 w-[140px] text-xs bg-white">
                                            <SelectValue />
                                          </SelectTrigger>
                                          <SelectContent>
                                            <SelectItem value="NONE">{t('none')}</SelectItem>
                                            <SelectItem value="IMAGE">{t('imagePhoto')}</SelectItem>
                                            <SelectItem value="VIDEO">{t('video')}</SelectItem>
                                            <SelectItem value="AUDIO">{t('audio')}</SelectItem>
                                            <SelectItem value="ANY">{t('anyMedia')}</SelectItem>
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
                          <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                                <ListFilter className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                                <p className="text-sm text-slate-500 font-medium">{t('noTasksConfigured')}</p>
                              </div>
                        )}
                      </div>

                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-between items-center rounded-b-xl">
                <Button variant="outline" onClick={() => setStep(2)} className="text-slate-600 bg-white">
                  <ChevronLeft className="w-4 h-4 mr-2" /> {t('back')}
                </Button>
                <Button
                  onClick={() => setStep(4)}
                  disabled={!outletId || !jobTypeId || (!technicianId && assignmentType !== 'external_technician') || !description}
                  className="bg-slate-900 hover:bg-slate-800 text-white"
                >
                  {t('reviewDispatch')} <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: DISPATCH / SUCCESS */}
        {step === 4 && (
          <div className="h-full flex flex-col items-center justify-start pt-12 pb-8 px-4 bg-slate-50 overflow-y-auto">
            {jobCreatedId ? (
              <div className="text-center max-w-sm bg-white p-8 rounded-lg shadow-sm border border-slate-200 animate-fade-in">
                <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-100">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h2 className="text-2xl font-bold font-heading text-slate-900 mb-2">{t('jobDispatched')}!</h2>
                <p className="text-slate-500 mb-8 max-w-md mx-auto">{t('jobDispatchedDesc')}</p>
                <Button onClick={() => {
                  setStep(1);
                  setSelectedTicketId(null);
                  setOutletId('');
                  setJobTypeId('');
                  setTechnicianId('');
                  setDescription('');
                  setTasks([]);
                }} className="bg-brand-600 hover:bg-brand-700 text-white">
                  {t('alignAnotherTicket')} <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            ) : (
              <div className="max-w-2xl w-full bg-white p-8 rounded-lg shadow-sm border border-slate-200 animate-fade-in">
                <div className="mb-6 border-b border-slate-100 pb-4">
                  <h2 className="text-xl font-semibold text-slate-900">{t('confirmDispatch')}</h2>
                  <p className="text-sm text-slate-500 mt-1">{t('confirmDispatchDesc')}</p>
                </div>

                <div className="space-y-6 mb-8">
                  {/* Summary Block */}
                  <div className="bg-slate-50 rounded-md border border-slate-100 p-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{t('targetTicket')}</p>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-mono font-medium text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">{ticketDetail?.ticket?.ticket_no}</span>
                          <span className="text-sm font-medium text-slate-900">{ticketDetail?.ticket?.title}</span>
                        </div>
                      </div>
                      <div className="sm:text-right">
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{t('priority')}</p>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded border ${PRIORITY_COLORS[priority]}`}>
                          {priority}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Details Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 px-1">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5" /> {t('destination')}
                      </p>
                      <p className="text-sm font-medium text-slate-900">{outlets.find((o: any) => o.id === outletId)?.name}</p>
                      <p className="text-sm text-slate-500">{outlets.find((o: any) => o.id === outletId)?.city || 'Location Details'}</p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5" /> {t('jobConfiguration')}
                      </p>
                      <p className="text-sm font-medium text-slate-900">{jobTypes.find((jt: any) => jt.id === jobTypeId)?.name}</p>
                      <p className="text-sm text-slate-500">{tasks.length} {tasks.length === 1 ? t('configuredTask') : t('configuredTasks')}</p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        {assignmentType !== 'internal' ? <BadgeCheck className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />} {t('assignee')}
                      </p>
                      <p className="text-sm font-medium text-slate-900">
                        {assignmentType === 'vendor' ? (vendors.find((v: any) => v.id === technicianId)?.name || t('unknown')) : assignmentType === 'external_technician' ? t('toBeDetermined') : (internalTechs.find((t: any) => t.id === technicianId)?.name || t('unknown'))}
                      </p>
                      <p className="text-sm text-slate-500 capitalize">{assignmentType.replace('_', ' ')}</p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" /> {t('schedule')}
                      </p>
                      <p className="text-sm font-medium text-slate-900">
                        {scheduledStart ? new Date(scheduledStart).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : t('asSoonAsPossible')}
                        {scheduledEnd && ` ${t('until').toLowerCase()} ${new Date(scheduledEnd).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}`}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-slate-100">
                  <Button variant="outline" onClick={() => setStep(3)} className="sm:w-32 h-10 rounded-md" disabled={isSubmitting}>
                    <ChevronLeft className="w-4 h-4 mr-1.5" /> Back
                  </Button>
                  <Button
                    onClick={handleAssign}
                    disabled={isSubmitting}
                    className="flex-1 h-10 rounded-md bg-slate-900 hover:bg-slate-800 text-white"
                  >
                    {isSubmitting ? (
                      <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Processing...</>
                    ) : (
                      <><Send className="w-4 h-4 mr-2" /> Dispatch Job</>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
