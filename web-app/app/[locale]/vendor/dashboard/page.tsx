'use client';

import React from 'react';
import { useSession } from 'next-auth/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { api } from '@/lib/api';
import {
  Briefcase,
  CheckCircle,
  Clock,
  Users,
  FileText,
  Loader2,
  ArrowRight,
  IndianRupee,
  User,
  AlertCircle
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Link from 'next/link';


import { useTranslations } from 'next-intl';

export default function VendorDashboardPage() {
  const t = useTranslations('VendorDashboard');
  const { data: session } = useSession();
  
  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboardStats', 'vendor'],
    queryFn: () => api.get<any>('/jobs/stats'),
    enabled: !!session?.user,
  });

  const { data: amcData } = useQuery({
    queryKey: ['vendorAmc'],
    queryFn: () => api.get<any>('/vendor/amc'),
    enabled: !!session?.user,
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
        Failed to load dashboard statistics
      </div>
    );
  }

  const stats = data?.stats;
  const pendingAmcs = amcData?.data?.filter((amc: any) => !amc.isAccepted) || [];

  if (!stats) return null;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} 
      animate={{ opacity: 1, y: 0 }} 
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="p-4 md:p-8 min-h-[calc(100vh-2rem)] bg-transparent text-slate-800 space-y-8 relative overflow-hidden"
    >
      {pendingAmcs.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="bg-orange-100 p-2 rounded-full text-orange-600">
              <AlertCircle size={20} />
            </div>
            <div>
              <h4 className="font-bold text-orange-800">Action Required</h4>
              <p className="text-sm text-orange-700">You have {pendingAmcs.length} Annual Maintenance Contract(s) pending signature.</p>
            </div>
          </div>
          <Button asChild variant="outline" className="bg-white border-orange-200 text-orange-700 hover:bg-orange-100 rounded-xl">
            <Link href="/vendor/amc">Review Contracts</Link>
          </Button>
        </div>
      )}

      <div className="relative mb-6 pt-2">
        <div className="absolute inset-0 bg-gradient-to-r from-brand-50 via-white to-transparent rounded-2xl -z-10 border border-brand-100/50 shadow-sm" />
        <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-6 py-5 px-6">
          <div>
            <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-white border border-brand-200/60 shadow-sm text-brand-700 text-xs font-semibold uppercase tracking-wider mb-4">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-500"></span>
              </span>
              Live Overview
            </div>
            <h1 className="text-2xl md:text-3xl font-semibold text-slate-800 tracking-tight mb-1.5">
              {t('title')}
            </h1>
            <p className="text-slate-500 text-sm md:text-base font-normal max-w-2xl leading-relaxed">
              {t('welcome')}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {/* Active Jobs */}
        <Card className="rounded-2xl border border-slate-200/60 shadow-sm bg-white hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-100/50">
                <Briefcase size={20} />
              </div>
            </div>
            <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">{t('activeJobs')}</p>
            <h3 className="text-2xl font-bold text-slate-800 tracking-tight">{stats.activeJobs}</h3>
          </CardContent>
        </Card>

        {/* Awaiting Assignment */}
        <Card className="rounded-2xl border border-slate-200/60 shadow-sm bg-white hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center text-orange-600 border border-orange-100/50">
                <Clock size={20} />
              </div>
            </div>
            <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">{t('awaitingAssignment')}</p>
            <h3 className="text-2xl font-bold text-slate-800 tracking-tight">{stats.awaitingAssignment}</h3>
          </CardContent>
        </Card>

        {/* Completed This Month */}
        <Card className="rounded-2xl border border-slate-200/60 shadow-sm bg-white hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 border border-emerald-100/50">
                <CheckCircle size={20} />
              </div>
            </div>
            <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">{t('completedThisMonth')}</p>
            <h3 className="text-2xl font-bold text-slate-800 tracking-tight">{stats.completedThisMonth}</h3>
          </CardContent>
        </Card>

        {/* Earnings */}
        <Card className="rounded-2xl border border-slate-200/60 shadow-sm bg-white hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600 border border-purple-100/50">
                <IndianRupee size={20} />
              </div>
            </div>
            <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">{t('totalEarnings')}</p>
            <h3 className="text-2xl font-bold text-slate-800 tracking-tight">₹{stats.totalEarnings?.toLocaleString()}</h3>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mt-6">
        <Card className="lg:col-span-2 rounded-2xl border border-slate-200/60 shadow-sm bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-slate-100 px-6 pt-6">
            <CardTitle className="text-sm font-bold text-slate-700 uppercase tracking-widest">{t('recentJobs')}</CardTitle>
            <Button variant="ghost" size="sm" asChild className="hover:bg-brand-50 rounded-lg font-semibold text-brand-600 transition-colors">
              <Link href="/vendor/jobs">{t('viewAll')} <ArrowRight className="rtl:rotate-180 w-4 h-4 ms-1" /></Link>
            </Button>
          </CardHeader>
          <CardContent className="px-6 pb-6 pt-2">
            <div className="space-y-1">
              {stats.recentJobs?.length === 0 && <p className="text-sm text-slate-500 font-medium py-4 text-center">{t('noRecentJobs')}</p>}
              {stats.recentJobs?.map((job: any) => (
                <div key={job.id} className="group flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer border border-transparent hover:border-slate-200/60">
                  <div>
                    <p className="font-bold text-slate-800 text-sm tracking-tight">{job.outlet?.name || 'Unknown Outlet'}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">{job.jobType?.name}</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1 uppercase tracking-wider">
                        <User size={12} />
                        {job.externalTechnician?.name || t('unassigned')}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md border border-slate-200 bg-white text-slate-700 shadow-sm shrink-0">
                    {job.state}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Quick Stats Column */}
        <Card className="rounded-2xl border border-slate-200/60 shadow-sm bg-white">
          <CardHeader className="pb-4 border-b border-slate-100 px-6 pt-6">
            <CardTitle className="text-sm font-bold text-slate-700 uppercase tracking-widest">{t('technicians')}</CardTitle>
          </CardHeader>
          <CardContent className="px-6 py-8 flex flex-col items-center justify-center">
            <div className="w-16 h-16 rounded-2xl bg-brand-50 flex items-center justify-center text-brand-600 mb-4 border border-brand-100/50">
              <Users size={32} />
            </div>
            <h2 className="text-3xl font-bold text-slate-800 tracking-tight mb-1">{stats.technicians}</h2>
            <p className="text-slate-500 text-[11px] font-bold uppercase tracking-widest">Active Techs</p>
          </CardContent>
        </Card>
      </div>

    </motion.div>
  );
}
