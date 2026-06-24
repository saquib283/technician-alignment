'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, ArrowLeft, History, MapPin, Briefcase } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import { motion } from 'framer-motion';

export default function VendorAMCHistoryPage() {
  const router = useRouter();
  const params = useParams();
  const amcId = params?.id as string;

  const { data: responseData, isLoading, error } = useQuery({
    queryKey: ['vendorAmc', amcId],
    queryFn: () => api.get<any>(`/vendor/amc/${amcId}`),
    enabled: !!amcId,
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
        <h2 className="text-xl font-bold">AMC Contract not found</h2>
        <Button variant="outline" onClick={() => router.back()}>Go Back</Button>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} 
      animate={{ opacity: 1, y: 0 }} 
      transition={{ duration: 0.4 }}
      className="space-y-6 max-w-5xl mx-auto pb-20"
    >
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="icon" asChild className="rounded-full bg-white shadow-sm hover:bg-slate-50">
          <Link href="/vendor/amc">
            <ArrowLeft size={18} />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-3">
            Service History
            <Badge className="bg-brand-100 text-brand-800 border-0">
              {amc.contractNumber}
            </Badge>
          </h1>
          <p className="text-slate-500 font-medium">Log of all service quota usage for this contract.</p>
        </div>
      </div>

      <Card className="rounded-3xl border-0 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white overflow-hidden">
        <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4 pt-6 px-8">
          <CardTitle className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <div className="p-2 bg-brand-100 text-brand-600 rounded-xl">
              <History size={18} />
            </div>
            Quota Utilisation Log
            <span className="ml-auto text-sm font-semibold text-slate-500 bg-white px-3 py-1 rounded-full border border-slate-200">
              {amc.usedServices} / {amc.totalServices} Used
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {!amc.consumptions || amc.consumptions.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <History size={48} className="mx-auto mb-4 opacity-20" />
              <p className="text-lg font-semibold text-slate-600">No services utilized yet.</p>
              <p className="text-sm">Service usage will appear here once jobs are completed under this contract.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {amc.consumptions.map((consumption: any) => (
                <div key={consumption.id} className="p-6 hover:bg-slate-50/50 transition-colors flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
                  <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center shrink-0 border border-slate-200">
                    <span className="text-xl font-bold text-slate-600">{new Date(consumption.createdAt).getDate()}</span>
                    <span className="text-xs font-semibold text-slate-400 ml-1 uppercase">{new Date(consumption.createdAt).toLocaleString('default', { month: 'short' })}</span>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="text-base font-bold text-slate-800 truncate">
                        {consumption.job?.jobType?.name || 'General Service Visit'}
                      </h4>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-sm text-slate-500 mt-2">
                      <span className="flex items-center gap-1.5 font-medium">
                        <MapPin size={14} className="text-slate-400" />
                        {consumption.job?.outlet?.name || 'Unknown Outlet'}
                      </span>
                      {consumption.remarks && (
                        <span className="flex items-center gap-1.5 italic">
                          <Briefcase size={14} className="text-slate-400" />
                          "{consumption.remarks}"
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center justify-between sm:flex-col sm:items-end gap-2 sm:gap-1 bg-slate-50 sm:bg-transparent p-3 sm:p-0 rounded-xl mt-2 sm:mt-0">
                    <Badge variant="outline" className="bg-brand-50 text-brand-700 border-brand-200 px-3 py-1 font-bold text-sm">
                      -{consumption.servicesUsed} Quota
                    </Badge>
                    <span className="text-xs font-semibold text-slate-400">
                      {new Date(consumption.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
