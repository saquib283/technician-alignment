'use client';

import { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Users, Activity, MapPinOff, Navigation, Phone, CheckCircle2, AlertCircle } from 'lucide-react';
import { getTechnicianLocations } from '@/actions/tracking';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';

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

const MapView = dynamic(() => import('./map-view'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-slate-100 animate-pulse flex items-center justify-center text-slate-400">
      Loading Live Map...
    </div>
  ),
});

export default function MapWrapper() {
  const t = useTranslations('Tracking');
  const localeStr = useLocale();

  const [technicians, setTechnicians] = useState<any[]>([]);
  const [isOutlet, setIsOutlet] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>('all');
  const [selectedTechId, setSelectedTechId] = useState<string | null>(null);
  const [showWeather, setShowWeather] = useState(false);

  const fetchLocations = useCallback(async () => {
    const res = await getTechnicianLocations();
    if ('error' in res) {
      console.error(res.error);
    } else {
      if (res.technicians) {
        setTechnicians(res.technicians);
      }
      setIsOutlet(res.isOutlet || false);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
     
    fetchLocations();
    // Poll every 15 seconds
    const interval = setInterval(fetchLocations, 15000);
    return () => clearInterval(interval);
  }, [fetchLocations]);

  const filtered = technicians.filter(tech => {
    if (search && !tech.name.toLowerCase().includes(search.toLowerCase())) return false;
    const isActive = tech.assignedJobs && tech.assignedJobs.length > 0;
    if (status === 'active' && !isActive) return false;
    if (status === 'offline' && isActive) return false;
    return true;
  });

  const activeCount = technicians.filter(t => t.assignedJobs?.length > 0).length;
  const offlineCount = technicians.length - activeCount;

  return (
    <div className="flex h-full w-full bg-white divide-x divide-slate-200">
      {/* Sidebar Area */}
      <div className="w-[320px] md:w-[380px] shrink-0 flex flex-col h-full bg-slate-50/50 relative z-10">
        
        {/* Header Stats */}
        <div className="p-4 border-b border-slate-200 bg-white">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">{t('title')}</h2>
          <div className="grid grid-cols-3 gap-3">
            <div className="flex flex-col bg-white p-3 rounded-md border border-slate-200 text-center">
              <span className="text-xl font-medium text-slate-800">{technicians.length}</span>
              <span className="text-xs text-slate-500 flex items-center justify-center gap-1 mt-1"><Users className="h-3 w-3" /> {t('total')}</span>
            </div>
            <div className="flex flex-col bg-white p-3 rounded-md border border-slate-200 text-center">
              <span className="text-xl font-medium text-brand-600">{activeCount}</span>
              <span className="text-xs text-slate-500 flex items-center justify-center gap-1 mt-1"><Activity className="h-3 w-3 text-brand-500" /> {t('active')}</span>
            </div>
            <div className="flex flex-col bg-white p-3 rounded-md border border-slate-200 text-center">
              <span className="text-xl font-medium text-slate-600">{offlineCount}</span>
              <span className="text-xs text-slate-500 flex items-center justify-center gap-1 mt-1"><MapPinOff className="h-3 w-3" /> {t('idle')}</span>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="p-4 border-b border-slate-200 space-y-3 bg-white/50 backdrop-blur-sm sticky top-0 z-20">
          <div className="relative">
            <Search className="absolute start-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input 
              placeholder={t('searchByName')} 
              className="ps-9 h-9 bg-white border-slate-200"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={status} onValueChange={(val) => setStatus(val || 'all')}>
            <SelectTrigger className="h-9 bg-white border-slate-200 [&>span]:flex [&>span]:items-center [&>span]:gap-2">
              <SelectValue placeholder="Status">
                {status === 'all' && <Users className="h-4 w-4 text-slate-500" />}
                {status === 'active' && <Activity className="h-4 w-4 text-brand-500" />}
                {status === 'offline' && <MapPinOff className="h-4 w-4 text-slate-500" />}
                <span className="capitalize">{t(status === 'offline' ? 'idle' : status)}</span>
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="font-medium text-slate-700">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-slate-500" />
                  {t('all')}
                </div>
              </SelectItem>
              <SelectItem value="active" className="font-medium text-slate-700">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-brand-500" />
                  {t('active')}
                </div>
              </SelectItem>
              <SelectItem value="offline" className="font-medium text-slate-700">
                <div className="flex items-center gap-2">
                  <MapPinOff className="h-4 w-4 text-slate-500" />
                  {t('idle')}
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Technician List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {loading && technicians.length === 0 ? (
            <div className="text-center p-8 text-slate-400 text-sm">Loading technicians...</div>
          ) : filtered.length === 0 ? (
            <div className="text-center p-8 text-slate-500 text-sm">No technicians found.</div>
          ) : (
            filtered.map(tech => {
              const isActive = tech.assignedJobs && tech.assignedJobs.length > 0;
              const activeJob = isActive ? tech.assignedJobs[0] : null;
              
              const dateToUse = (tech.lastLocationLat && tech.updatedAt) 
                ? new Date(tech.updatedAt) 
                : (tech.jobEvents?.[0]?.timestamp ? new Date(tech.jobEvents[0].timestamp) : null);
              const lastUpdated = dateToUse 
                ? getRelativeTime(dateToUse, localeStr)
                : t('updatedUnknown');

              return (
                <div 
                  key={tech.id}
                  onClick={() => setSelectedTechId(selectedTechId === tech.id ? null : tech.id)}
                  className={cn(
                    "flex flex-col p-3 rounded-md border bg-white cursor-pointer transition-colors",
                    selectedTechId === tech.id 
                      ? "border-l-4 border-l-brand-600 border-y-slate-200 border-r-slate-200 bg-slate-50" 
                      : "border-slate-200 hover:bg-slate-50"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Avatar className="h-10 w-10 border border-slate-100">
                        <AvatarImage src={tech.profilePhotoUrl || ''} />
                        <AvatarFallback className="bg-slate-100 text-slate-600 font-bold">
                          {tech.name.substring(0,2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className={cn(
                        "absolute -bottom-1 -end-1 h-3.5 w-3.5 rounded-full border-2 border-white",
                        isActive ? "bg-emerald-500" : "bg-slate-300"
                      )} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-slate-800 truncate">{tech.name}</h4>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        {isActive ? (
                          <span className="text-emerald-600 font-medium truncate flex items-center gap-1">
                            <Navigation className="h-3 w-3 animate-pulse" /> {t('enRoute')}
                          </span>
                        ) : (
                          t('idle')
                        )}
                      </p>
                    </div>
                  </div>
                  {isActive && tech.assignedJobs[0]?.outlet && (
                    <div className="mt-2 pt-2 border-t border-slate-100 text-xs text-slate-600 flex items-center gap-1.5 truncate">
                      <div className="h-1.5 w-1.5 bg-brand-400 shrink-0" />
                      <span className="truncate font-medium">{tech.assignedJobs[0].outlet.name}</span>
                    </div>
                  )}
                  <div className="mt-2 text-xs text-slate-400 text-end">
                    {lastUpdated === t('updatedUnknown') ? lastUpdated : lastUpdated === 'now' ? t('updatedJustNow') : `${lastUpdated}`}
                  </div>

                  {/* Expanded Operation details when selected */}
                  {selectedTechId === tech.id && (
                    <div 
                      className="mt-3 pt-3 border-t border-slate-100 space-y-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isActive && activeJob ? (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-slate-500 text-xs">Active Operation</span>
                            <Badge className={cn(
                              "text-[10px] font-medium px-2 py-0.5 rounded-sm border shadow-none",
                              activeJob.state === 'InProgress' ? "bg-amber-50 text-amber-700 border-amber-200" :
                              activeJob.state === 'OnSite' ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                              activeJob.state === 'EnRoute' ? "bg-blue-50 text-blue-700 border-blue-200" :
                              "bg-slate-50 text-slate-700 border-slate-200"
                            )}>
                              {activeJob.state}
                            </Badge>
                          </div>
                          
                          <div className="bg-slate-50 p-3 rounded-md border border-slate-200">
                            <h5 className="font-medium text-sm text-slate-800 truncate">{activeJob.jobType?.name || 'Service Job'}</h5>
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed line-clamp-2">{activeJob.description}</p>
                            
                            {/* SLA Compliance Prediction */}
                            {activeJob.predictedArrival && activeJob.scheduledEnd && (
                              <div className="mt-2 pt-2 border-t border-slate-200">
                                {(() => {
                                  const estimatedCompletion = new Date(activeJob.predictedArrival);
                                  if (activeJob.predictedDuration) {
                                    estimatedCompletion.setMinutes(estimatedCompletion.getMinutes() + activeJob.predictedDuration);
                                  } else {
                                    estimatedCompletion.setMinutes(estimatedCompletion.getMinutes() + 60); // Default 1 hr
                                  }
                                  const endLimit = new Date(activeJob.scheduledEnd);
                                  
                                  let slaStatus = 'Safe';
                                  let slaColor = 'text-emerald-600 bg-emerald-50 border-emerald-200';
                                  
                                  if (estimatedCompletion > endLimit) {
                                    const lateMins = Math.round((estimatedCompletion.getTime() - endLimit.getTime()) / 60000);
                                    if (lateMins > 30) {
                                      slaStatus = `SLA Breach Risk (>${lateMins}m late)`;
                                      slaColor = 'text-red-600 bg-red-50 border-red-200';
                                    } else {
                                      slaStatus = `At Risk (${lateMins}m late)`;
                                      slaColor = 'text-amber-600 bg-amber-50 border-amber-200';
                                    }
                                  }

                                  return (
                                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-200">
                                      <span className="text-xs font-medium text-slate-500">SLA Prediction</span>
                                      <span className={cn("text-xs font-medium", slaColor.replace('bg-', 'bg-transparent border-none text-').split(' ')[0])}>
                                        {slaStatus}
                                      </span>
                                    </div>
                                  );
                                })()}
                              </div>
                            )}
                          </div>

                          {/* Task progress tracker */}
                          {activeJob.tasks && activeJob.tasks.length > 0 ? (
                            <div className="space-y-2">
                              {(() => {
                                const tasks = activeJob.tasks;
                                const completedCount = tasks.filter((tk: any) => tk.status === 'completed').length;
                                const totalCount = tasks.length;
                                const progressPct = Math.round((completedCount / totalCount) * 100);
                                
                                return (
                                  <>
                                    <div className="flex justify-between items-center text-xs font-medium text-slate-600">
                                      <span>Checklist</span>
                                      <span>{completedCount}/{totalCount} ({progressPct}%)</span>
                                    </div>
                                    <div className="w-full bg-slate-200 rounded-sm h-1">
                                      <div 
                                        className="bg-brand-600 h-1 rounded-sm transition-all duration-500" 
                                        style={{ width: `${progressPct}%` }}
                                      />
                                    </div>
                                    <div className="space-y-1.5 mt-2 max-h-[140px] overflow-y-auto pr-1">
                                      {tasks.map((task: any, idx: number) => (
                                        <div key={task.id} className="flex items-start justify-between gap-2 py-1 border-b border-slate-100 last:border-0">
                                          <div className="flex items-center gap-2 min-w-0">
                                            {task.status === 'completed' ? (
                                              <span className="h-4 w-4 shrink-0 bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs">
                                                ✓
                                              </span>
                                            ) : task.status === 'skipped' ? (
                                              <span className="h-4 w-4 shrink-0 bg-amber-50 text-amber-600 flex items-center justify-center text-xs">
                                                →
                                              </span>
                                            ) : (
                                              <span className="h-4 w-4 shrink-0 text-slate-400 flex items-center justify-center text-xs">
                                                {idx + 1}.
                                              </span>
                                            )}
                                            <span className={cn(
                                              "text-xs truncate",
                                              task.status === 'completed' ? "text-slate-400 line-through" : "text-slate-700"
                                            )}>
                                              {task.title}
                                            </span>
                                          </div>
                                          {task.isMandatory && task.status !== 'completed' && (
                                            <span className="text-[10px] text-slate-500 shrink-0">
                                              Req
                                            </span>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  </>
                                );
                              })()}
                            </div>
                          ) : (
                            <div className="text-xs text-slate-500 py-1 bg-slate-50 rounded-md">
                              No task checklist created.
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-xs text-slate-500 py-2 bg-slate-50 rounded-md border border-slate-200 text-center">
                          No active job assigned.
                        </div>
                      )}
                      
                      {/* Contact & Map controls */}
                      <div className="pt-2 flex flex-wrap gap-2">
                        {tech.phone && (
                          <a 
                            href={`tel:${tech.phone}`}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-sm border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 transition-colors text-xs text-center"
                          >
                            <Phone className="h-3.5 w-3.5 text-slate-500" />
                            Call
                          </a>
                        )}
                        <Link 
                          href={`/tracking/${tech.id}`}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-sm border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 transition-colors text-xs text-center"
                        >
                          <Activity className="h-3.5 w-3.5 text-slate-500" />
                          Timeline
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTechId(tech.id);
                            toast.success(`Locating ${tech.name} on the map`);
                          }}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-sm border border-slate-800 bg-slate-800 hover:bg-slate-700 text-white transition-colors text-xs text-center"
                        >
                          <Navigation className="h-3.5 w-3.5" />
                          Locate on Map
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Map Area */}
      <div className="flex-1 relative h-full bg-slate-100">
        <div className="absolute top-4 right-4 z-20 flex gap-2">
          <button 
            onClick={() => setShowWeather(!showWeather)}
            className={cn("px-3 py-1.5 rounded-sm border shadow-sm text-xs transition-colors", showWeather ? "bg-slate-800 border-slate-800 text-white" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50")}
          >
            {showWeather ? 'Hide Weather Radar' : 'Show Weather Radar'}
          </button>
        </div>
        <MapView technicians={filtered} selectedTechId={selectedTechId} onTechSelect={setSelectedTechId} showWeather={showWeather} />
      </div>
    </div>
  );
}
