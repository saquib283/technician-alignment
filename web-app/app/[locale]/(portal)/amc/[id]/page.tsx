'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useParams } from 'next/navigation';
import { Link } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { useTranslations } from 'next-intl';
import { useSession } from 'next-auth/react';
import { suspendAmcContract, cancelAmcContract, reactivateAmcContract, addDocumentToAmcContract, deleteDocumentFromAmcContract } from '@/actions/amc';
import {
  ArrowLeft, FileText, Calendar, Building2, Clock, Upload, Trash2,
  Pause, XCircle, Play, ReceiptText, Briefcase, TrendingDown, CheckCircle2, ChevronRight, Store
} from 'lucide-react';
import { useState, useMemo } from 'react';

const STATUS_COLORS: Record<string, string> = {
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Expired: 'bg-red-50 text-red-700 border-red-200',
  Suspended: 'bg-amber-50 text-amber-700 border-amber-200',
  Cancelled: 'bg-slate-100 text-slate-600 border-slate-300',
};

export default function AmcDetailPage() {
  const { data: session } = useSession();
  const user = session?.user;
  const params = useParams();
  const amcId = params.id as string;
  const queryClient = useQueryClient();
  const t = useTranslations('AMC');
  const [activeTab, setActiveTab] = useState<'overview' | 'consumption' | 'invoices' | 'documents'>('overview');
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setUploading(true);
    const formData = new FormData(e.currentTarget);
    const res = await addDocumentToAmcContract(amcId, formData);
    if (res.success) {
      toast.success('Document uploaded');
      queryClient.invalidateQueries({ queryKey: ['amc', amcId] });
      setIsUploadOpen(false);
    } else {
      toast.error(res.error || 'Upload failed');
    }
    setUploading(false);
  };

  const handleDeleteDoc = async (url: string) => {
    const res = await deleteDocumentFromAmcContract(amcId, url);
    if (res.success) {
      toast.success('Document deleted');
      queryClient.invalidateQueries({ queryKey: ['amc', amcId] });
    } else {
      toast.error(res.error || 'Delete failed');
    }
  };

  const { data: amc, isLoading } = useQuery<any>({
    queryKey: ['amc', amcId],
    queryFn: () => api.get(`/amc/${amcId}`),
  });

  const suspendMutation = useMutation({
    mutationFn: () => suspendAmcContract(amcId),
    onSuccess: (res: any) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: ['amc', amcId] });
        toast.success('Contract suspended');
      } else toast.error(res.error);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => cancelAmcContract(amcId),
    onSuccess: (res: any) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: ['amc', amcId] });
        toast.success('Contract cancelled');
      } else toast.error(res.error);
    },
  });

  const reactivateMutation = useMutation({
    mutationFn: () => reactivateAmcContract(amcId),
    onSuccess: (res: any) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: ['amc', amcId] });
        toast.success('Contract reactivated');
      } else toast.error(res.error);
    },
  });

  const now = useMemo(() => new Date().getTime(), []);
  const today = useMemo(() => new Date(), []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600" />
      </div>
    );
  }

  if (!amc) {
    return (
      <div className="text-center py-20 flex flex-col items-center">
        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-6">
          <FileText className="w-10 h-10 text-slate-400" />
        </div>
        <p className="text-slate-500 text-lg font-medium">Contract not found</p>
        <Link href="/amc"><Button className="mt-6 rounded-xl">Back to AMC Contracts</Button></Link>
      </div>
    );
  }

  const canEdit = user && (
    ['admin', 'sub_admin'].includes(user.role) ||
    (user.role === 'outlet' && amc.createdById === user.id && !amc.isGlobal)
  );

  const remainingServices = amc.totalServices - amc.usedServices;
  const progress = Math.min(100, Math.round((amc.usedServices / amc.totalServices) * 100));
  const isExpired = new Date(amc.endDate) < today;
  const daysRemaining = Math.max(0, Math.ceil((new Date(amc.endDate).getTime() - now) / (1000 * 60 * 60 * 24)));

  const tabs = [
    { key: 'overview', label: 'Overview', icon: FileText },
    { key: 'consumption', label: 'Service History', count: amc.consumptions?.length || 0, icon: TrendingDown },
    { key: 'invoices', label: 'Invoices', count: amc.invoices?.length || 0, icon: ReceiptText },
    { key: 'documents', label: 'Proofs & Documents', count: amc.documentUrls?.length || 0, icon: FileText },
  ] as const;

  return (
    <div className="max-w-6xl mx-auto pb-12 animate-fade-in relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 mb-10">
        <Link href="/amc">
          <Button variant="outline" size="icon" className="rounded-lg h-10 w-10 border-slate-200 shadow-sm shrink-0 bg-white hover:bg-slate-50 transition-all hover:-translate-x-1">
            <ArrowLeft size={20} className="text-slate-600" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <p className="font-mono text-xs font-bold text-slate-400 tracking-wider bg-slate-100 px-2 py-1 rounded-md inline-block mb-3">{amc.contractNumber}</p>
          <div className="flex items-center gap-4 flex-wrap">
            <h1 className="text-4xl font-bold font-heading tracking-tight text-slate-900 truncate">
              {amc.contractName || `AMC Contract`}
            </h1>
            <Badge variant="outline" className={`px-3 py-1 rounded-md text-sm font-semibold border flex items-center gap-1.5 ${STATUS_COLORS[amc.status] || STATUS_COLORS.Active}`}>
              {amc.status === 'Active' && !isExpired && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />}
              {amc.status === 'Suspended' && <span className="w-2 h-2 rounded-full bg-amber-500" />}
              {amc.status}
            </Badge>
          </div>
        </div>
        {canEdit && (
          <div className="flex gap-3 shrink-0 bg-slate-50 p-1.5 rounded-lg border border-slate-200 shadow-sm">
            {amc.status === 'Active' && (
              <>
                <Button
                  variant="outline"
                  className="gap-2 rounded-md h-9 text-amber-600 border-amber-200 hover:bg-amber-50 hover:border-amber-300 font-semibold"
                  onClick={() => suspendMutation.mutate()}
                >
                  <Pause size={16} /> Suspend
                </Button>
                <Button
                  variant="outline"
                  className="gap-2 rounded-md h-9 text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300 font-semibold"
                  onClick={() => cancelMutation.mutate()}
                >
                  <XCircle size={16} /> Cancel
                </Button>
              </>
            )}
            {(amc.status === 'Suspended' || amc.status === 'Cancelled') && (
              <Button
                variant="outline"
                className="gap-2 rounded-md h-9 text-emerald-600 border-emerald-200 hover:bg-emerald-50 hover:border-emerald-300 font-semibold"
                onClick={() => reactivateMutation.mutate()}
              >
                <Play size={16} /> Reactivate
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mb-10">
        {[
          {
            label: 'Remaining', value: remainingServices,
            sub: `of ${amc.totalServices}`,
            icon: Briefcase,
            color: remainingServices <= 2 ? 'text-red-600' : 'text-emerald-600',
            bg: remainingServices <= 2 ? 'bg-red-50/80' : 'bg-emerald-50/80',
            border: remainingServices <= 2 ? 'border-red-100/50' : 'border-emerald-100/50'
          },
          { label: 'Used', value: amc.usedServices, sub: 'services', icon: TrendingDown, color: 'text-blue-600', bg: 'bg-blue-50/80', border: 'border-blue-100/50' },
          {
            label: 'Days Left', value: daysRemaining,
            sub: isExpired ? 'EXPIRED' : 'remaining',
            icon: Clock,
            color: isExpired ? 'text-red-600' : 'text-purple-600',
            bg: isExpired ? 'bg-red-50/80' : 'bg-purple-50/80',
            border: isExpired ? 'border-red-100/50' : 'border-purple-100/50'
          },
          {
            label: 'Jobs', value: amc._count?.jobs || 0,
            sub: 'linked',
            icon: CheckCircle2, color: 'text-amber-600', bg: 'bg-amber-50/80', border: 'border-amber-100/50'
          },
        ].map((stat) => (
          <div key={stat.label} className={`relative overflow-hidden border ${stat.border} rounded-lg bg-white shadow-sm hover:shadow-md transition-all`}>
            <div className="p-6 flex items-center gap-4 relative z-10">
              <div className={`p-3 rounded-md border border-white/50 ${stat.bg} ${stat.color} shadow-sm`}>
                <stat.icon size={24} />
              </div>
              <div>
                <p className="text-3xl font-bold font-heading tracking-tight text-slate-900">{stat.value}</p>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">{stat.sub}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Premium Utilization Bar */}
      <div className="bg-white border border-slate-200 shadow-sm rounded-lg p-6 mb-10 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-lg font-bold font-heading text-slate-900">Service Utilization</p>
              <p className="text-sm font-medium text-slate-500 mt-1">Track prepaid services deducted across completed jobs</p>
            </div>
            <p className="text-3xl font-bold font-heading text-brand-600">{progress}%</p>
          </div>
          <div className="relative h-4 w-full bg-slate-100 rounded-full overflow-hidden shadow-inner my-6">
            <div className={`absolute top-0 left-0 h-full rounded-full transition-all duration-1000 ${
              remainingServices <= 0 ? 'bg-gradient-to-r from-red-500 to-red-400' :
              remainingServices <= 2 ? 'bg-gradient-to-r from-amber-500 to-amber-400' :
              'bg-gradient-to-r from-brand-600 to-brand-400'
            }`} style={{ width: `${progress}%` }} />
          </div>
          <div className="flex justify-between mt-2 text-sm font-bold uppercase tracking-wider">
            <span className="text-slate-500">{amc.usedServices} services used</span>
            <span className={remainingServices <= 2 ? 'text-red-500' : 'text-brand-600'}>{remainingServices} services remaining</span>
          </div>
        </div>
      </div>

      {/* Modern Tabs */}
      <div className="flex gap-2 mb-8 bg-slate-50 p-1.5 rounded-lg overflow-x-auto border border-slate-200">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2.5 px-6 py-3 text-sm font-semibold rounded-md transition-all whitespace-nowrap ${
              activeTab === tab.key
                ? 'bg-white text-brand-700 shadow-sm border border-slate-200/50'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'
            }`}
          >
            <tab.icon size={16} className={activeTab === tab.key ? 'text-brand-600' : 'text-slate-400'} />
            {tab.label}
            {'count' in tab && tab.count > 0 && (
              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${activeTab === tab.key ? 'bg-brand-100 text-brand-700' : 'bg-slate-200 text-slate-500'}`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content Area */}
      <div className="bg-white border border-slate-200 shadow-sm rounded-lg p-2 min-h-[400px]">
        
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4">
            <Card className="border-slate-200 shadow-sm rounded-lg bg-white">
              <CardHeader className="border-b border-slate-100 pb-4">
                <CardTitle className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <div className="p-1.5 bg-brand-50 rounded-lg text-brand-600"><FileText size={16} /></div>
                  Contract Details
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-6">
                  {[
                    { label: 'Contract Number', value: amc.contractNumber, mono: true },
                    { label: 'Contract Name', value: amc.contractName || '—' },
                    { label: 'Contract Value', value: amc.contractValue ? `₹${amc.contractValue.toLocaleString()}` : '—', highlight: true },
                    { label: 'Total Services Included', value: amc.totalServices },
                    { label: 'Status', value: amc.status, badge: true },
                  ].map((row) => (
                    <div key={row.label} className="flex justify-between items-center border-b border-slate-50 pb-4 last:border-0 last:pb-0">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{row.label}</span>
                      {row.badge ? (
                         <Badge variant="outline" className={`text-xs ${STATUS_COLORS[amc.status] || STATUS_COLORS.Active}`}>{row.value}</Badge>
                      ) : row.mono ? (
                         <span className="text-sm font-mono font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-700">{row.value}</span>
                      ) : (
                        <span className={`text-sm font-semibold ${row.highlight ? 'text-brand-600 text-base' : 'text-slate-800'}`}>{row.value}</span>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-sm rounded-lg bg-white">
              <CardHeader className="border-b border-slate-100 pb-4">
                <CardTitle className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <div className="p-1.5 bg-brand-50 rounded-lg text-brand-600"><Building2 size={16} /></div>
                  Associated Parties
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div className="flex items-start gap-4">
                  <div className="p-2.5 bg-slate-50 rounded-md text-slate-400 border border-slate-100 mt-0.5"><Store size={18} /></div>
                  <div>
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Outlets</p>
                    {amc.isGlobal ? (
                      <p className="text-sm font-bold text-brand-600 mt-1 flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-brand-500 inline-block"></span> Global Contract</p>
                    ) : amc.outlets?.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {amc.outlets.map((o: any) => (
                          <span key={o.id} className="text-xs font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded-md">{o.name}</span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm font-medium text-slate-500 mt-1">No outlets assigned</p>
                    )}
                  </div>
                </div>
                
                <div className="flex items-start gap-4">
                  <div className="p-2.5 bg-slate-50 rounded-md text-slate-400 border border-slate-100 mt-0.5"><Building2 size={18} /></div>
                  <div>
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Vendor</p>
                    {amc.vendor ? (
                      <Link href={`/vendors/${amc.vendor.id}`} className="text-sm font-bold text-brand-600 hover:text-brand-700 hover:underline mt-1 inline-block transition-all">
                        {amc.vendor.name} <ChevronRight size={14} className="inline -mt-0.5" />
                      </Link>
                    ) : (
                      <p className="text-sm font-medium text-slate-500 mt-1">No vendor linked</p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-4 pt-4 border-t border-slate-100">
                  <div className="p-2.5 bg-brand-50 rounded-md text-brand-600 border border-brand-100 mt-0.5"><Calendar size={18} /></div>
                  <div>
                    <p className="text-[11px] font-bold text-brand-600/60 uppercase tracking-widest">Validity Period</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-sm font-bold text-slate-800">
                        {format(new Date(amc.startDate), 'MMM d, yyyy')} <span className="text-slate-300 mx-1 font-normal">—</span> {format(new Date(amc.endDate), 'MMM d, yyyy')}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {(amc.terms || amc.notes) && (
              <Card className="border-slate-200 shadow-sm rounded-lg bg-white md:col-span-2">
                <CardHeader className="border-b border-slate-100 pb-4">
                  <CardTitle className="text-base font-bold text-slate-800">Terms & Notes</CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  {amc.terms && (
                    <div className="bg-slate-50 p-5 rounded-lg border border-slate-100">
                      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">Terms of Contract</p>
                      <p className="text-sm font-medium text-slate-700 whitespace-pre-wrap leading-relaxed">{amc.terms}</p>
                    </div>
                  )}
                  {amc.notes && (
                    <div className="bg-brand-50/50 p-5 rounded-lg border border-brand-100/50">
                      <p className="text-[11px] font-bold text-brand-600/60 uppercase tracking-widest mb-2">Internal Notes</p>
                      <p className="text-sm font-medium text-brand-900 whitespace-pre-wrap leading-relaxed">{amc.notes}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Consumption History Tab */}
        {activeTab === 'consumption' && (
          <div className="p-4 space-y-6">
            <h3 className="text-lg font-bold font-heading text-slate-800 ml-2">Service Consumption History</h3>
            {amc.consumptions?.length > 0 ? (
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200/60">
                    <tr>
                      <th className="text-left px-6 py-4 font-bold text-slate-500 text-[11px] uppercase tracking-widest">Date & Time</th>
                      <th className="text-left px-6 py-4 font-bold text-slate-500 text-[11px] uppercase tracking-widest">Linked Job</th>
                      <th className="text-left px-6 py-4 font-bold text-slate-500 text-[11px] uppercase tracking-widest">Deduction</th>
                      <th className="text-left px-6 py-4 font-bold text-slate-500 text-[11px] uppercase tracking-widest">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {amc.consumptions.map((c: any) => (
                      <tr key={c.id} className="hover:bg-brand-50/30 transition-colors group">
                        <td className="px-6 py-4">
                          <p className="font-bold text-slate-800">{format(new Date(c.createdAt), 'MMM d, yyyy')}</p>
                          <p className="text-xs font-medium text-slate-400 mt-0.5">{format(new Date(c.createdAt), 'h:mm a')}</p>
                        </td>
                        <td className="px-6 py-4">
                          <Link href={`/jobs/${c.job?.id}`} prefetch={false} className="inline-flex items-center gap-1.5 text-brand-600 hover:text-brand-700 font-bold hover:underline transition-colors">
                            {c.job?.description?.substring(0, 40) || c.jobId}
                            {c.job?.description?.length > 40 ? '...' : ''}
                            <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
                          </Link>
                          {c.job?.state && (
                            <p className="mt-1.5"><Badge variant="outline" className="text-[10px] font-bold px-1.5 py-0 uppercase tracking-wider">{c.job.state}</Badge></p>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-700 px-3 py-1 rounded-full text-xs font-bold border border-red-100">
                            <TrendingDown size={14} /> -{c.servicesUsed}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-500 text-sm font-medium max-w-[250px] truncate" title={c.remarks || '—'}>
                          {c.remarks || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-20 flex flex-col items-center justify-center text-slate-500 border-2 border-dashed border-slate-200 rounded-lg bg-slate-50">
                <div className="w-16 h-16 bg-white border border-slate-100 shadow-sm rounded-md flex items-center justify-center mb-4">
                  <TrendingDown className="w-8 h-8 text-slate-400" />
                </div>
                <p className="text-lg font-bold text-slate-700">No services consumed</p>
                <p className="text-sm text-slate-500 mt-1">Services will be deducted automatically when linked jobs are completed.</p>
              </div>
            )}
          </div>
        )}

        {/* Invoices Tab */}
        {activeTab === 'invoices' && (
          <div className="p-4 space-y-6">
            <h3 className="text-lg font-bold font-heading text-slate-800 ml-2">Linked Invoices</h3>
            {amc.invoices?.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {amc.invoices.map((inv: any) => (
                  <a key={inv.id} href={inv.fileUrl} target="_blank" rel="noreferrer"
                    className="flex flex-col p-6 rounded-lg border border-slate-200 shadow-sm hover:border-brand-300 hover:shadow-md hover:-translate-y-1 bg-white transition-all group relative overflow-hidden"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="p-3 bg-slate-50 rounded-md text-slate-400 border border-slate-100">
                        <ReceiptText size={20} />
                      </div>
                      {inv.amount && <span className="text-base font-bold font-heading text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded-lg">₹{inv.amount.toLocaleString()}</span>}
                    </div>
                    
                    <div>
                      <p className="text-base font-bold text-slate-800">{inv.type.replace(/([A-Z])/g, ' $1').trim()}</p>
                      <div className="flex items-center gap-2 mt-2 pt-3 border-t border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                        <span>{format(new Date(inv.createdAt), 'MMM d, yy')}</span>
                        <span className="w-1 h-1 rounded-full bg-slate-300" />
                        <span className="truncate flex-1">By {inv.uploader?.name || 'Unknown'}</span>
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <div className="py-20 flex flex-col items-center justify-center text-slate-500 border-2 border-dashed border-slate-200 rounded-lg bg-slate-50">
                <div className="w-16 h-16 bg-white border border-slate-100 shadow-sm rounded-md flex items-center justify-center mb-4">
                  <ReceiptText className="w-8 h-8 text-slate-400" />
                </div>
                <p className="text-lg font-bold text-slate-700">No invoices linked</p>
                <p className="text-sm text-slate-500 mt-1">AMC invoices and receipts will appear here.</p>
              </div>
            )}
          </div>
        )}

        {/* Documents Tab */}
        {activeTab === 'documents' && (
          <div className="p-4 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50 p-6 rounded-lg border border-slate-200 shadow-sm">
              <div>
                <h3 className="text-lg font-bold text-slate-800 font-heading">Contract Proofs & Documents</h3>
                <p className="text-slate-500 text-sm mt-1">Manage proofs and related documents for this AMC contract.</p>
              </div>
              {canEdit && (
                <Button className="gap-2 bg-brand-600 hover:bg-brand-700 shadow-sm hover:shadow-md rounded-md h-10 px-5 transition-all" onClick={() => setIsUploadOpen(true)}>
                  <Upload size={16} /> Upload Document
                </Button>
              )}
            </div>

            {amc.documentUrls?.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {amc.documentUrls.map((url: string, index: number) => (
                  <div key={index} className="bg-white border border-slate-200 rounded-lg p-5 hover:shadow-md hover:border-brand-200 transition-all group">
                    <div className="flex items-start gap-4">
                      <div className="p-3 bg-brand-50 text-brand-600 rounded-md group-hover:scale-110 transition-transform">
                        <FileText size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-800 truncate" title={`Document ${index + 1}`}>
                          Document {index + 1}
                        </p>
                        <p className="text-xs font-medium text-slate-500 mt-1 truncate" title={url}>{url.split('/').pop() || 'File'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-5 pt-4 border-t border-slate-100">
                      <a href={url} target="_blank" rel="noreferrer" className="flex-1">
                        <Button variant="outline" className="w-full rounded-md text-xs font-semibold h-9 bg-slate-50 hover:bg-slate-100">
                          View
                        </Button>
                      </a>
                      {canEdit && (
                        <Button
                          variant="outline"
                          className="rounded-md h-9 w-9 p-0 text-red-600 border-red-100 hover:bg-red-50 hover:border-red-200 shrink-0"
                          onClick={() => handleDeleteDoc(url)}
                        >
                          <Trash2 size={14} />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-20 flex flex-col items-center justify-center text-slate-500 border-2 border-dashed border-slate-200 rounded-lg bg-slate-50">
                <div className="w-16 h-16 bg-white border border-slate-100 shadow-sm rounded-md flex items-center justify-center mb-4">
                  <FileText className="w-8 h-8 text-slate-400" />
                </div>
                <p className="text-lg font-bold text-slate-700">No documents found</p>
                <p className="text-sm text-slate-500 mt-1">There are no uploaded proofs for this AMC contract.</p>
              </div>
            )}

            <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
              <DialogContent className="sm:max-w-md rounded-lg">
                <DialogHeader>
                  <DialogTitle className="text-xl font-heading">Upload Document</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleUpload} className="space-y-5 mt-4">
                  <div className="space-y-2.5">
                    <Label className="text-slate-600 font-bold text-xs uppercase tracking-wider">File</Label>
                    <Input type="file" name="file" required accept="image/*,application/pdf,.doc,.docx" className="h-11 rounded-md file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 cursor-pointer" />
                  </div>
                  <div className="flex justify-end gap-3 mt-8">
                    <Button type="button" variant="outline" className="rounded-md h-11 px-5" onClick={() => setIsUploadOpen(false)}>Cancel</Button>
                    <Button type="submit" className="bg-brand-600 rounded-md h-11 px-6 shadow-lg shadow-brand-500/20" disabled={uploading}>
                      {uploading ? 'Uploading...' : 'Upload File'}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </div>
    </div>
  );
}
