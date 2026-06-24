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
  Loader2,
  ArrowRight,
  User,
  Clock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

// Simple translation placeholder
const t = (key: string) => {
  const dictionary: Record<string, string> = {
    title: 'Technician Dashboard',
    welcome: 'Manage your assigned jobs and operations',
    activeJobs: 'Active Jobs',
    completedThisMonth: 'Completed This Month',
    recentJobs: 'Recent Jobs',
    viewAll: 'View All',
    noRecentJobs: 'No recent jobs found.',
  };
  return dictionary[key] || key;
};

export default function ExternalTechDashboardPage() {
  const { data: session } = useSession();
  
  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboardStats', 'external_technician'],
    queryFn: () => api.get<any>('/jobs/stats'),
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

  if (!stats) return null;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} 
      animate={{ opacity: 1, y: 0 }} 
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="p-4 md:p-8 min-h-[calc(100vh-2rem)] bg-transparent text-slate-800 space-y-8 relative overflow-hidden"
    >
      <div className="flex justify-between items-center mb-8 mt-2">
        <div>
          <h1 className="text-4xl md:text-5xl font-semibold font-heading tracking-tight text-slate-900">{t('title')}</h1>
          <p className="text-slate-500 mt-3 text-base md:text-xl font-normal leading-relaxed">{t('welcome')}</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Active Jobs */}
        <Card className="rounded-3xl border-0 shadow-sm bg-white/90 backdrop-blur-xl hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-100 flex items-center justify-center text-blue-600">
                <Briefcase size={24} />
              </div>
            </div>
            <p className="text-sm font-semibold text-slate-500 mb-1">{t('activeJobs')}</p>
            <h3 className="text-3xl font-bold font-heading text-slate-800">{stats.activeJobs}</h3>
          </CardContent>
        </Card>

        {/* Completed This Month */}
        <Card className="rounded-3xl border-0 shadow-sm bg-white/90 backdrop-blur-xl hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-600">
                <CheckCircle size={24} />
              </div>
            </div>
            <p className="text-sm font-semibold text-slate-500 mb-1">{t('completedThisMonth')}</p>
            <h3 className="text-3xl font-bold font-heading text-slate-800">{stats.completedThisMonth}</h3>
          </CardContent>
        </Card>
      </div>

      <div className="mt-8">
        <Card className="rounded-3xl border-0 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.06)] bg-white/90 backdrop-blur-xl">
          <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-slate-100/50 mb-4 px-8 pt-8">
            <CardTitle className="text-lg font-bold text-slate-700">{t('recentJobs')}</CardTitle>
            <Button variant="ghost" size="sm" asChild className="hover:bg-brand-50 rounded-xl font-medium text-brand-600 transition-colors">
              <Link href="/external-tech/jobs">{t('viewAll')} <ArrowRight className="rtl:rotate-180 w-4 h-4 ms-1" /></Link>
            </Button>
          </CardHeader>
          <CardContent className="px-8 pb-8">
            <div className="space-y-2">
              {stats.recentJobs?.length === 0 && <p className="text-sm text-slate-500 font-medium">{t('noRecentJobs')}</p>}
              {stats.recentJobs?.map((job: any) => (
                <div key={job.id} className="group flex items-center justify-between p-4 rounded-2xl hover:bg-slate-50 transition-all duration-300 hover:translate-x-1 cursor-pointer">
                  <div>
                    <p className="font-bold text-slate-700 text-sm">{job.outlet?.name || 'Unknown Outlet'}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-slate-500 font-medium">{job.jobType?.name}</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-medium uppercase tracking-wider px-2.5 py-1 rounded-md border border-slate-200 bg-white text-slate-700 shadow-sm shrink-0">
                    {job.state}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

    </motion.div>
  );
}
