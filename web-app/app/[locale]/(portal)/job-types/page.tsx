'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Plus, Edit, ShieldCheck, FileCheck } from 'lucide-react';
import { JobType } from '@/types';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { CreateJobTypeModal } from '@/components/job-types/create-modal';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';

// Removed getRoleColor helper since allowedRoles is removed
export default function JobTypesPage() {
  const t = useTranslations('JobTypes');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data: jobTypes = [], isLoading } = useQuery<JobType[]>({
    queryKey: ['job-types'],
    queryFn: () => api.get('/job-types'),
  });

  return (
    <div className="space-y-8 animate-fade-in max-w-7xl mx-auto pb-10">
      <div className="relative mb-6 pb-6 pt-4">
        <div className="absolute inset-0 bg-gradient-to-r from-brand-50 via-white to-transparent rounded-2xl -z-10 border border-brand-100/50 shadow-sm" />
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 py-4 px-6">
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex h-12 w-12 rounded-xl bg-white border border-brand-100 shadow-sm items-center justify-center text-brand-600 shrink-0">
              <FileCheck size={24} />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-semibold text-slate-800 tracking-tight">{t('jobTypesAndChecklists')}</h1>
              <p className="text-slate-500 text-sm md:text-base mt-1 font-normal max-w-2xl">
                {t('jobTypesDescription')}
              </p>
            </div>
          </div>
          <Button 
            onClick={() => setIsModalOpen(true)}
            className="gap-2 bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-700 hover:to-brand-600 shadow-md shadow-brand-500/10 hover:shadow-lg transition-all h-11 px-5 rounded-xl font-semibold text-sm cursor-pointer border border-brand-500/20 shrink-0"
          >
            <Plus size={16} /> {t('newJobType')}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {jobTypes.map(jobType => (
          <div 
            key={jobType.id} 
            className="group relative flex flex-col bg-white rounded-2xl border border-slate-200/60 shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-brand-300 transition-all duration-300 overflow-hidden"
          >
            {/* Top decorative gradient bar */}
            <div className="absolute top-0 start-0 w-full h-1.5 bg-gradient-to-r from-slate-200 to-slate-300 group-hover:from-brand-400 group-hover:to-blue-500 transition-all duration-500" />
            
            <div className="p-6 flex-1 flex flex-col">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-brand-50 rounded-xl text-brand-600 group-hover:bg-brand-500 group-hover:text-white transition-colors duration-300">
                    <FileCheck size={20} />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 leading-tight">{jobType.name}</h3>
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-brand-600 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Edit size={16} />
                </Button>
              </div>
              
              <p className="text-sm text-slate-600 line-clamp-3 mb-6 flex-1 leading-relaxed">
                {jobType.description}
              </p>

            </div>
          </div>
        ))}

        {jobTypes.length === 0 && !isLoading && (
          <div className="col-span-full py-20 flex flex-col items-center justify-center text-slate-500 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
            <FileCheck className="w-12 h-12 text-slate-300 mb-4" />
            <p className="text-lg font-medium text-slate-600">{t('noJobTypesConfigured')}</p>
            <p className="text-sm mt-1 mb-6">{t('createFirstCategory')}</p>
            <Button onClick={() => setIsModalOpen(true)} className="bg-brand-600">
              <Plus size={16} className="me-2" /> {t('createJobType')}
            </Button>
          </div>
        )}
      </div>

      <CreateJobTypeModal 
        open={isModalOpen} 
        onOpenChange={setIsModalOpen} 
      />
    </div>
  );
}
