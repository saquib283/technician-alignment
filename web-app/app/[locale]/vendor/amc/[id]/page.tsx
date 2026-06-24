'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, CheckCircle2, ArrowLeft, FileSignature, AlertTriangle, Download, CalendarDays, Receipt } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

export default function VendorAMCDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const amcId = params?.id as string;
  const queryClient = useQueryClient();
  const [hasScrolled, setHasScrolled] = useState(false);

  const { data: responseData, isLoading, error } = useQuery({
    queryKey: ['vendorAmc', amcId],
    queryFn: () => api.get<any>(`/vendor/amc/${amcId}`),
    enabled: !!amcId,
  });

  const acceptMutation = useMutation({
    mutationFn: () => api.post(`/vendor/amc/${amcId}/accept`),
    onSuccess: () => {
      toast.success('AMC Contract Accepted Successfully');
      queryClient.invalidateQueries({ queryKey: ['vendorAmc'] });
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to accept contract');
    }
  });

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
      </div>
    );
  }

  const amc = responseData?.data || responseData;

  if (error || !amc) {
    return (
      <div className="flex flex-col h-[50vh] items-center justify-center text-slate-500 gap-4">
        <AlertTriangle size={48} className="text-red-400" />
        <h2 className="text-xl font-bold">AMC Contract not found</h2>
        <Button variant="outline" onClick={() => router.back()}>Go Back</Button>
      </div>
    );
  }

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const bottom = e.currentTarget.scrollHeight - e.currentTarget.scrollTop <= e.currentTarget.clientHeight + 20;
    if (bottom) setHasScrolled(true);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} 
      animate={{ opacity: 1, y: 0 }} 
      transition={{ duration: 0.4 }}
      className="space-y-6 max-w-4xl mx-auto pb-20"
    >
      <div className="relative mb-8 pb-8 border-b border-slate-200/60">
        <div className="absolute inset-0 bg-gradient-to-r from-brand-50/50 to-transparent -z-10 rounded-3xl" />
        <div className="flex items-start gap-6 pt-2 pl-2">
          <Button variant="outline" size="icon" asChild className="rounded-xl bg-white shadow-sm hover:bg-brand-50 border-slate-200 h-11 w-11 shrink-0 transition-colors">
            <Link href="/vendor/amc">
              <ArrowLeft size={18} className="text-slate-600" />
            </Link>
          </Button>
          <div className="flex-1 space-y-2">
            <div className="flex flex-col md:flex-row md:items-center gap-4">
              <h1 className="text-3xl font-black font-heading text-slate-900 tracking-tight">
                {amc.contractNumber}
              </h1>
              {amc.isAccepted ? (
                <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 text-sm font-semibold flex items-center gap-1.5 w-fit rounded-md uppercase tracking-wider shadow-sm">
                  <CheckCircle2 size={16} />
                  Executed
                </Badge>
              ) : (
                <Badge className="bg-amber-50 text-amber-700 border border-amber-200 px-3 py-1 text-sm font-semibold flex items-center gap-1.5 w-fit rounded-md uppercase tracking-wider shadow-sm">
                  <AlertTriangle size={16} />
                  Awaiting Signature
                </Badge>
              )}
            </div>
            <p className="text-slate-500 font-medium text-lg tracking-tight">{amc.contractName || 'Annual Maintenance Contract'}</p>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <Card className="rounded-2xl border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white md:col-span-2 overflow-hidden ring-1 ring-slate-900/5">
          <CardHeader className="bg-slate-50/80 border-b border-slate-100/80 pb-5 pt-6 px-8">
            <CardTitle className="text-lg font-bold text-slate-800 uppercase tracking-widest flex items-center gap-3">
              <div className="p-2 bg-brand-100/80 text-brand-700 rounded-lg shadow-sm">
                <FileSignature size={20} />
              </div>
              Terms & Conditions
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div 
              className="p-10 max-h-[600px] overflow-y-auto custom-scrollbar text-[15px] text-slate-700 leading-[2] space-y-6 bg-white"
              onScroll={handleScroll}
            >
              {amc.terms ? (
                <div className="prose prose-slate prose-p:mb-6 prose-strong:text-slate-900 max-w-none" dangerouslySetInnerHTML={{ __html: amc.terms.replace(/\n/g, '<br/>') }} />
              ) : (
                <div className="text-center py-16 text-slate-400 italic bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  No specific terms provided for this contract. Standard terms apply.
                </div>
              )}
            </div>
            
            {!amc.isAccepted && (
              <div className="bg-white border-t border-slate-100/80 p-6 flex flex-col sm:flex-row items-center justify-between gap-6 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-50 to-white">
                <div className="flex items-center gap-3.5 bg-slate-100/50 p-3 rounded-2xl border border-slate-200/50 flex-1">
                  <div className={`w-3 h-3 rounded-full shrink-0 shadow-sm ${hasScrolled || !amc.terms ? 'bg-emerald-500 shadow-emerald-500/50' : 'bg-amber-400 animate-pulse shadow-amber-400/50'}`} />
                  <p className="text-[14px] font-semibold text-slate-700">
                    {hasScrolled || !amc.terms ? 'You have reviewed the terms and conditions in full.' : 'Scroll to read through the complete terms before executing this document.'}
                  </p>
                </div>
                <Button 
                  onClick={() => acceptMutation.mutate()} 
                  disabled={acceptMutation.isPending || (!!amc.terms && !hasScrolled)}
                  className="w-full sm:w-auto rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold px-8 h-12 shadow-lg shadow-brand-500/25 transition-all disabled:opacity-50 tracking-wide"
                >
                  {acceptMutation.isPending ? (
                    <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Executing...</>
                  ) : (
                    <><FileSignature className="w-5 h-5 mr-2" /> Execute Contract</>
                  )}
                </Button>
              </div>
            )}

            {amc.isAccepted && (
              <div className="bg-emerald-50/80 border-t border-emerald-100/60 p-6 flex items-start gap-4">
                <div className="bg-white text-emerald-600 p-2.5 rounded-xl shadow-sm border border-emerald-100 shrink-0 mt-0.5">
                  <CheckCircle2 size={24} />
                </div>
                <div>
                  <h4 className="font-bold text-emerald-900 text-base uppercase tracking-wide">Contract Formally Executed</h4>
                  <p className="text-[14px] text-emerald-700/90 mt-1 font-medium">
                    Signed electronically on {new Date(amc.acceptedAt).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="rounded-2xl border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white overflow-hidden ring-1 ring-slate-900/5">
            <CardHeader className="bg-slate-50/80 border-b border-slate-100/80 pb-4 pt-5 px-6">
              <CardTitle className="text-[12px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                <Receipt size={14} className="text-brand-500" />
                Contract Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6 pb-6 pt-6 space-y-7">
              <div>
                <p className="text-[11px] font-bold text-slate-400 mb-2 uppercase tracking-widest">Status</p>
                <div className={`inline-flex px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-md border ${amc.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                  {amc.status}
                </div>
              </div>
              <div className="border-t border-slate-100/80 pt-5">
                <p className="text-[11px] font-bold text-slate-400 mb-2 uppercase tracking-widest">Validity Period</p>
                <div className="flex items-center gap-3 text-[14px] font-bold text-slate-800">
                  <div className="p-1.5 bg-brand-50 text-brand-600 rounded-md">
                    <CalendarDays size={16} />
                  </div>
                  {new Date(amc.startDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} 
                  <span className="text-slate-300">to</span> 
                  {new Date(amc.endDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                </div>
              </div>
              <div className="border-t border-slate-100/80 pt-5">
                <p className="text-[11px] font-bold text-slate-400 mb-2 uppercase tracking-widest">Contract Value</p>
                <div className="text-2xl font-black font-heading text-slate-900 tracking-tight flex items-center gap-1.5">
                  <span className="text-brand-600">₹</span>
                  {amc.contractValue ? `${amc.contractValue.toLocaleString()}` : 'Not Specified'}
                </div>
              </div>
              <div className="pt-5 border-t border-slate-100/80">
                <div className="flex justify-between items-center mb-3">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Services Quota</p>
                  <span className="text-xs font-black text-brand-700 bg-brand-50 border border-brand-100 px-2.5 py-1 rounded-lg">
                    {amc.usedServices} / {amc.totalServices} Utilized
                  </span>
                </div>
                <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden shadow-inner">
                  <div 
                    className="h-full bg-brand-500 rounded-full transition-all duration-1000 ease-out"
                    style={{ width: `${Math.min(100, (amc.usedServices / amc.totalServices) * 100)}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>



          {amc.documentUrls && amc.documentUrls.length > 0 && (
            <Card className="rounded-2xl border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white overflow-hidden ring-1 ring-slate-900/5">
              <CardHeader className="bg-slate-50/80 border-b border-slate-100/80 pb-4 pt-5 px-6">
                <CardTitle className="text-[12px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                  <FileSignature size={14} className="text-brand-500" />
                  Attachments
                </CardTitle>
              </CardHeader>
              <CardContent className="px-6 pb-6 pt-5">
                <div className="space-y-3">
                  {amc.documentUrls.map((url: string, index: number) => (
                    <a 
                      key={index} 
                      href={url} 
                      target="_blank" 
                      rel="noreferrer"
                      className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200/60 hover:border-brand-300 hover:bg-brand-50 transition-all duration-200 group shadow-sm hover:shadow-md"
                    >
                      <div className="flex items-center gap-3.5 overflow-hidden">
                        <div className="bg-white group-hover:bg-brand-100 p-2.5 rounded-xl text-brand-600 transition-colors shadow-sm border border-slate-100">
                          <FileSignature size={18} />
                        </div>
                        <span className="text-[13px] font-bold text-slate-700 truncate group-hover:text-brand-800 transition-colors">
                          Document_{index + 1}.pdf
                        </span>
                      </div>
                      <div className="bg-slate-100 p-2 rounded-xl group-hover:bg-brand-600 group-hover:text-white text-slate-500 transition-colors">
                        <Download size={14} />
                      </div>
                    </a>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </motion.div>
  );
}
