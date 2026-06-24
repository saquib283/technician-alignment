'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, FileText, AlertCircle, Calendar } from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';

import { useTranslations } from 'next-intl';

export default function VendorAMCPage() {
  const t = useTranslations('VendorAMC');
  const { data, isLoading, error } = useQuery({
    queryKey: ['vendorAmc'],
    queryFn: () => api.get<any>('/vendor/amc'),
  });

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-[50vh] items-center justify-center text-red-500">
        Failed to load AMC Contracts
      </div>
    );
  }

  const amcs = Array.isArray(data) ? data : (data?.data || []);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} 
      animate={{ opacity: 1, y: 0 }} 
      transition={{ duration: 0.4 }}
      className="space-y-8"
    >
      <div className="relative mb-6 pb-6 pt-4">
        <div className="absolute inset-0 bg-gradient-to-r from-brand-50 via-white to-transparent rounded-2xl -z-10 border border-brand-100/50 shadow-sm" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-4 px-6">
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex h-12 w-12 rounded-xl bg-white border border-brand-100 shadow-sm items-center justify-center text-brand-600 shrink-0">
              <FileText size={24} />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-semibold text-slate-800 tracking-tight">
                {t('title')}
              </h1>
              <p className="text-slate-500 text-sm md:text-base mt-1 font-normal max-w-2xl">
                {t('subtitle')}
              </p>
            </div>
          </div>
        </div>
      </div>

      {amcs.length === 0 ? (
        <Card className="rounded-3xl border-0 shadow-sm bg-white">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mb-4">
              <FileText size={32} />
            </div>
            <h3 className="text-xl font-bold text-slate-700">{t('noAmcsFound')}</h3>
            <p className="text-slate-500 mt-2">{t('noAmcsDesc')}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 overflow-hidden flex flex-col relative">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse min-w-[800px]">
              <thead className="bg-slate-50/90 border-b border-slate-200/60">
                <tr>
                  <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-start">{t('contract')}</th>
                  <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-start">{t('validity')}</th>
                  <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-start">{t('value')}</th>
                  <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-start">{t('usage')}</th>
                  <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-start">{t('status')}</th>
                  <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-end">{t('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {amcs.map((amc: any) => (
                  <tr key={amc.id} className="hover:bg-slate-50/60 transition-colors group">
                    <td className="py-4 px-6">
                      <p className="font-semibold text-slate-900 text-sm">{amc.contractNumber}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{amc.contractName || t('generalAmc')}</p>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-1.5 text-sm text-slate-600">
                        <Calendar size={14} className="text-brand-500" />
                        <span>{new Date(amc.startDate).toLocaleDateString()} - {new Date(amc.endDate).toLocaleDateString()}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className="font-semibold text-slate-800 text-sm">
                        {amc.contractValue ? `₹${amc.contractValue.toLocaleString()}` : t('notApplicable')}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-sm font-medium text-slate-600">
                        {amc.usedServices} <span className="text-slate-400">/</span> {amc.totalServices}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      {!amc.isAccepted ? (
                        <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200 gap-1 px-2.5 py-1">
                          <AlertCircle size={12} />
                          {t('actionRequired')}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className={`px-2.5 py-1 ${amc.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-700 border-slate-200'}`}>
                          {amc.status}
                        </Badge>
                      )}
                    </td>
                    <td className="py-4 px-6 text-end">
                      {!amc.isAccepted ? (
                        <Button asChild size="sm" className="rounded-lg bg-brand-600 hover:bg-brand-700" variant="default">
                          <Link href={`/vendor/amc/${amc.id}`}>
                            {t('reviewSign')}
                          </Link>
                        </Button>
                      ) : (
                        <div className="flex items-center justify-end gap-2">
                          <Button asChild size="sm" className="rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm" variant="outline">
                            <Link href={`/vendor/amc/${amc.id}`}>
                              {t('contractDetails') || 'Contract Details'}
                            </Link>
                          </Button>
                          <Button asChild size="sm" className="rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100 border-0 font-semibold" variant="outline">
                            <Link href={`/vendor/amc/${amc.id}/history`}>
                              {t('serviceHistory') || 'Service History'}
                            </Link>
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </motion.div>
  );
}
