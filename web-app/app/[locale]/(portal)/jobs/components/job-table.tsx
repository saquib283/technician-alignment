'use client';

import { useMemo } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Job } from '@/types';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MapPin, Briefcase, Loader2, ArrowRight, Star, ChevronDown, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { getJobStateBadgeColors } from '@/lib/theme-utils';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

interface JobBoardTableProps {
  isLoading: boolean;
  filteredJobs: Job[];
  paginatedJobs: Job[];
  currentPage: number;
  itemsPerPage: number;
  totalPages: number;
  setCurrentPage: (page: number) => void;
  isOutlet: boolean;
  isVendor?: boolean;
  jobUrlPrefix?: string;
  layoutMode?: 'table' | 'grid';
}

const getRelativeTime = (date: Date, locale: string) => {
  const diffInSeconds = (date.getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const diffInMinutes = diffInSeconds / 60;
  if (Math.abs(diffInSeconds) < 60) return rtf.format(Math.round(diffInSeconds), 'second');
  const diffInHours = diffInMinutes / 60;
  if (Math.abs(diffInMinutes) < 60) return rtf.format(Math.round(diffInMinutes), 'minute');
  const diffInDays = diffInHours / 24;
  if (Math.abs(diffInHours) < 24) return rtf.format(Math.round(diffInHours), 'hour');
  return rtf.format(Math.round(diffInDays), 'day');
};

export function JobBoardTable({
  isLoading,
  filteredJobs,
  paginatedJobs,
  currentPage,
  itemsPerPage,
  totalPages,
  setCurrentPage,
  isOutlet,
  isVendor = false,
  jobUrlPrefix = '/jobs',
  layoutMode = 'table',
}: JobBoardTableProps) {
  const t = useTranslations('JobsBoard');
  const tState = useTranslations('JobStates');
  const localeStr = useLocale();
  const router = useRouter();

  const getPriorityStyles = (priority: string) => {
    switch (priority.toUpperCase()) {
      case 'URGENT': 
        return {
          bg: 'bg-red-50 text-red-700 ring-red-650/10 border-red-100',
          dot: 'bg-red-500 animate-pulse'
        };
      case 'HIGH': 
        return {
          bg: 'bg-orange-50 text-orange-700 ring-orange-650/10 border-orange-100',
          dot: 'bg-orange-500 animate-pulse'
        };
      case 'MEDIUM': 
        return {
          bg: 'bg-blue-50 text-blue-750 ring-blue-650/10 border-blue-100',
          dot: 'bg-blue-500'
        };
      case 'LOW': 
        return {
          bg: 'bg-slate-50 text-slate-650 ring-slate-650/10 border-slate-100',
          dot: 'bg-slate-400'
        };
      default: 
        return {
          bg: 'bg-slate-50 text-slate-650 ring-slate-650/10 border-slate-100',
          dot: 'bg-slate-400'
        };
    }
  };

  const getTechInitials = (name?: string) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  // Check state colors from theme-utils, but add light styling
  const getStateDotColor = (state: string) => {
    switch (state) {
      case 'Created': return 'bg-slate-400';
      case 'Assigned':
      case 'EnRoute':
      case 'QRIssued':
      case 'Onboarded':
      case 'OnSite':
        return 'bg-blue-500';
      case 'InProgress': return 'bg-amber-500';
      case 'AwaitingConfirmation':
      case 'AwaitingRating':
        return 'bg-purple-500';
      case 'Completed': return 'bg-emerald-500';
      case 'OnHold': return 'bg-orange-500';
      case 'Cancelled': return 'bg-red-500';
      default: return 'bg-slate-400';
    }
  };

  const tableVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.03 } }
  };

  const rowVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.25, ease: 'easeOut' as const } },
    exit: { opacity: 0, y: -10, transition: { duration: 0.15 } }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[400px] gap-3">
        <Loader2 className="w-10 h-10 animate-spin text-brand-500" />
        <span className="text-sm font-semibold text-slate-500 animate-pulse">Loading jobs directory...</span>
      </div>
    );
  }

  if (filteredJobs.length === 0) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center justify-center min-h-[400px] text-center p-8 bg-slate-50/50"
      >
        <div className="w-24 h-24 mb-6 bg-slate-100 border border-slate-200 text-slate-400 rounded-full flex items-center justify-center shadow-inner">
          <Briefcase size={40} className="stroke-[1.5]" />
        </div>
        <h3 className="text-xl font-bold text-slate-800 mb-2">No Jobs Found</h3>
        <p className="text-slate-500 max-w-sm mb-6 text-sm font-medium leading-relaxed">
          {isVendor ? "There are no jobs matching your current filters. Try clearing them."
            : isOutlet 
              ? "There are no jobs matching your current filters. Try clearing them or assign an external technician." 
              : "There are no jobs matching your current filters. Try clearing them or create a new job."
          }
        </p>
        {(!isOutlet && !isVendor) && (
          <Button asChild variant="outline" className="bg-white border-purple-200 text-purple-750 hover:bg-purple-50 font-semibold rounded-xl px-5 h-10 shadow-sm transition-all duration-200 hover:shadow">
            <Link href="/jobs/assign-vendor">
              <Briefcase size={16} className="mr-2" /> 
              {t('assignExternalVendor')}
            </Link>
          </Button>
        )}
      </motion.div>
    );
  }

  return (
    <div className="flex-1 flex flex-col justify-between overflow-hidden">
      {layoutMode === 'grid' ? (
        /* Grid Card View */
        <div className="flex-1 overflow-auto min-h-[350px] p-6 bg-slate-50/50">
          <motion.div 
            variants={tableVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            <AnimatePresence mode="popLayout">
              {paginatedJobs.map(job => {
                const priorityStyles = getPriorityStyles(job.priority);
                const isOverdue = (job as any).isOverdue && !['Completed', 'Cancelled'].includes(job.state);
                return (
                  <motion.div
                    key={job.id}
                    layout="position"
                    variants={rowVariants}
                    onClick={() => router.push(`${jobUrlPrefix}/${job.id}`)}
                    className={cn(
                      "group bg-white rounded-2xl border border-slate-200/60 p-5 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between relative overflow-hidden",
                      isOverdue && "hover:border-red-200",
                      !isOverdue && "hover:border-brand-200"
                    )}
                  >
                    {/* Top Glow Highlight */}
                    <div className={cn(
                      "absolute top-0 left-0 right-0 h-1.5 transition-all duration-200 opacity-80 group-hover:opacity-100",
                      isOverdue ? "bg-red-500" : (job.priority.toUpperCase() === 'URGENT' ? "bg-red-500" : (job.priority.toUpperCase() === 'HIGH' ? "bg-orange-500" : "bg-brand-500"))
                    )} />

                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-2 mb-4">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-bold font-mono text-slate-400 group-hover:text-brand-600 transition-colors">
                          #{job.id.slice(-8).toUpperCase()}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {job.isExternal ? (
                            <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-purple-50 text-purple-750 ring-1 ring-inset ring-purple-650/15 uppercase">EXT</span>
                          ) : (
                            <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-650/15 uppercase">INT</span>
                          )}
                          {job.createdByUser?.role === 'outlet' && (
                            <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 uppercase" title="Requested by Outlet">OUTLET REQ</span>
                          )}
                          <span className={`inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${priorityStyles.bg}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${priorityStyles.dot}`} />
                            {job.priority}
                          </span>
                        </div>
                      </div>
                      
                      <span className={`inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border shadow-sm ${getJobStateBadgeColors(job.state)}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${getStateDotColor(job.state)}`} />
                        {tState(job.state)}
                      </span>
                    </div>

                    {/* Card Body */}
                    <div className="flex-1 mb-6">
                      <p className="font-bold text-slate-700 text-[14px] leading-snug line-clamp-3 group-hover:text-slate-900 transition-colors">
                        {job.description === 'Assign work' ? t('assignWork') : 
                         job.description === '.onboard a new one' ? t('onboardNew') : 
                         job.description === '.External Technicians' ? t('externalTechnicians') : 
                         job.description === 'Job Details' ? t('jobDetails') : 
                         job.description}
                      </p>
                    </div>

                    {/* Card Footer */}
                    <div className="space-y-3 pt-4 border-t border-slate-100 mt-auto">
                      <div className="flex items-center gap-2 text-slate-500">
                        <MapPin size={14} className="text-slate-400 shrink-0" />
                        <span className="text-xs font-semibold truncate">{job.outlet?.name || `Outlet ${job.outletId.slice(0, 4)}...`}</span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-2">
                          <Avatar className="ring-2 ring-white shadow-sm h-7 w-7">
                            <AvatarImage src={(job.isExternal ? job.externalTechnician?.selfieUrl : job.technician?.profilePhotoUrl) ?? undefined} />
                            <AvatarFallback className="bg-slate-100 text-slate-600 text-[9px] font-bold">
                              {getTechInitials(job.isExternal ? job.externalTechnician?.name : job.technician?.name)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-xs font-bold text-slate-650 truncate max-w-[120px]">
                            {job.isExternal 
                              ? (job.externalTechnician?.name || <span className="text-slate-400 italic font-normal">{t('pendingOcr')}</span>) 
                              : (job.technician?.name || <span className="text-slate-400 italic font-normal">{t('unassigned')}</span>)}
                          </span>
                        </div>

                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{getRelativeTime(new Date(job.updatedAt), localeStr)}</span>
                      </div>
                    </div>

                    {isOverdue && (
                      <div className="absolute bottom-0 left-0 right-0 py-0.5 bg-red-500 text-[8px] font-black text-center text-white uppercase tracking-widest select-none">
                        Overdue Alert
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        </div>
      ) : (
        /* Sleek Table View */
        <div className="flex-1 overflow-auto min-h-[350px]">
          <table className="w-full text-start border-collapse min-w-[700px]">
            <thead className="bg-white sticky top-0 z-10 border-b border-slate-200/80 shadow-[0_1px_0_rgba(226,232,240,0.5)]">
              <tr>
                <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-start w-32">{t('idPriority')}</th>
                <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-start">{t('description')}</th>
                <th className="hidden md:table-cell py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-start w-48">{t('location')}</th>
                <th className="hidden sm:table-cell py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-start w-48">{t('assignee')}</th>
                <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-start w-40">{t('status')}</th>
                <th className="hidden lg:table-cell py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] text-end w-40">{t('lastUpdate')}</th>
              </tr>
            </thead>
            <motion.tbody 
              variants={tableVariants}
              initial="hidden"
              animate="visible"
              className="divide-y divide-slate-100 bg-white"
            >
              <AnimatePresence mode="popLayout">
                {paginatedJobs.map(job => {
                  const priorityStyles = getPriorityStyles(job.priority);
                  const isOverdue = (job as any).isOverdue && !['Completed', 'Cancelled'].includes(job.state);
                  return (
                    <motion.tr 
                      key={job.id} 
                      layout="position"
                      variants={rowVariants}
                      onClick={() => router.push(`${jobUrlPrefix}/${job.id}`)}
                      className={cn(
                        "group border-b border-slate-100 last:border-0 transition-all duration-200 cursor-pointer bg-white",
                        isOverdue
                          ? 'bg-red-50/20 hover:bg-red-50/40 hover:shadow-[inset_4px_0_0_#ef4444]'
                          : 'hover:bg-slate-50/60 hover:shadow-[inset_4px_0_0_#4f46e5]'
                      )}
                    >
                      <td className="py-5 px-6 align-top">
                        <div className="flex flex-col items-start gap-1.5">
                          <span className="font-semibold text-slate-650 group-hover:text-brand-600 transition-colors font-mono text-xs">
                            #{job.id.slice(-8).toUpperCase()}
                          </span>
                          <span className={`inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider px-2 py-0.75 rounded-md border ${priorityStyles.bg}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${priorityStyles.dot}`} />
                            {job.priority.toUpperCase() === 'HIGH' ? t('high') : job.priority.toUpperCase() === 'MEDIUM' ? t('medium') : job.priority.toUpperCase() === 'LOW' ? t('low') : job.priority}
                          </span>
                          {isOverdue && (
                            <span className="inline-flex items-center text-[9px] font-bold uppercase tracking-wider px-2 py-0.75 rounded-md border bg-red-105 text-red-700 border-red-200 animate-pulse">
                              OVERDUE
                            </span>
                          )}
                        </div>
                      </td>
                      
                      <td className="py-5 px-6 align-top">
                        <div className="flex items-start gap-2.5">
                          {job.isExternal ? (
                            <span className="shrink-0 mt-0.5 text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-purple-50 text-purple-750 ring-1 ring-inset ring-purple-650/15 uppercase shadow-sm">EXT</span>
                          ) : (
                            <span className="shrink-0 mt-0.5 text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-650/15 uppercase shadow-sm">INT</span>
                          )}
                          {job.createdByUser?.role === 'outlet' && (
                            <span className="shrink-0 mt-0.5 text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 uppercase shadow-sm" title="Requested by Outlet">OUTLET REQ</span>
                          )}
                          <p className="font-semibold text-slate-700 text-sm leading-snug line-clamp-2 group-hover:text-slate-900 transition-colors">
                            {job.description === 'Assign work' ? t('assignWork') : 
                             job.description === '.onboard a new one' ? t('onboardNew') : 
                             job.description === '.External Technicians' ? t('externalTechnicians') : 
                             job.description === 'Job Details' ? t('jobDetails') : 
                             job.description}
                          </p>
                        </div>
                      </td>
                      
                      <td className="hidden md:table-cell py-5 px-6 align-top">
                        <div className="flex items-center gap-2">
                          <MapPin size={15} className="text-slate-400 shrink-0" />
                          <span className="text-sm font-medium text-slate-655 truncate">{job.outlet?.name || `Outlet ${job.outletId.slice(0, 4)}...`}</span>
                        </div>
                      </td>
                      
                      <td className="hidden sm:table-cell py-5 px-6 align-top">
                        <div className="flex items-center gap-3">
                          <Avatar className="ring-2 ring-white shadow-sm h-8 w-8">
                            <AvatarImage src={(job.isExternal ? job.externalTechnician?.selfieUrl : job.technician?.profilePhotoUrl) ?? undefined} />
                            <AvatarFallback className="bg-slate-100 text-slate-600 text-[10px] font-bold">
                              {getTechInitials(job.isExternal ? job.externalTechnician?.name : job.technician?.name)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm font-medium text-slate-755 truncate">
                            {job.isExternal 
                              ? (job.externalTechnician?.name || <span className="text-slate-400 italic font-normal">{t('pendingOcr')}</span>) 
                              : (job.technician?.name || <span className="text-slate-400 italic font-normal">{t('unassigned')}</span>)}
                          </span>
                        </div>
                      </td>

                      <td className="py-5 px-6 align-top">
                        <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border shadow-sm ${getJobStateBadgeColors(job.state)}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${getStateDotColor(job.state)}`} />
                          {tState(job.state)}
                        </span>
                      </td>

                      <td className="hidden lg:table-cell py-5 px-6 align-top text-end">
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-xs font-bold text-slate-755">{getRelativeTime(new Date(job.updatedAt), localeStr)}</span>
                          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{format(new Date(job.updatedAt), 'MMM d, h:mm a')}</span>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </motion.tbody>
          </table>
        </div>
      )}
      
      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between p-4 border-t border-slate-100 bg-white gap-4">
          <p className="text-sm text-slate-500 font-medium">
            Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredJobs.length)} of {filteredJobs.length} jobs
          </p>
          <div className="flex gap-1.5">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="rounded-lg border-slate-200 hover:bg-slate-50 text-slate-650 cursor-pointer font-semibold shadow-sm h-8"
            >
              Previous
            </Button>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <Button
                  key={page}
                  variant={currentPage === page ? "default" : "ghost"}
                  size="sm"
                  className={`w-8 h-8 p-0 rounded-lg cursor-pointer font-bold transition-all ${
                    currentPage === page 
                      ? 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm shadow-brand-500/10' 
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </Button>
              ))}
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="rounded-lg border-slate-200 hover:bg-slate-50 text-slate-650 cursor-pointer font-semibold shadow-sm h-8"
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
