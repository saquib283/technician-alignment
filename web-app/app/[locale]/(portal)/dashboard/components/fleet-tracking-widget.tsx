'use client';

import { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { getTechnicianLocations } from '@/actions/tracking';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity, Users, MapPinOff, ArrowRight, Navigation, Map } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

const MapLoading = () => {
  const t = useTranslations('Tracking');
  return (
    <div className="w-full h-full bg-slate-100 animate-pulse flex items-center justify-center text-slate-400 font-semibold rounded-2xl">
      {t("initializingRadar")}
    </div>
  );
};

const MapView = dynamic(() => import('../../tracking/components/map-view'), {
  ssr: false,
  loading: MapLoading,
});

export default function FleetTrackingWidget() {
  const t = useTranslations('Tracking');
  const [technicians, setTechnicians] = useState<any[]>([]);
  const [selectedTechId, setSelectedTechId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchLocations = useCallback(async () => {
    const res = await getTechnicianLocations();
    if (!('error' in res) && res.technicians) {
      setTechnicians(res.technicians);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchLocations();
    const interval = setInterval(fetchLocations, 15000);
    return () => clearInterval(interval);
  }, [fetchLocations]);

  const activeCount = technicians.filter(t => t.assignedJobs?.length > 0).length;
  const offlineCount = technicians.length - activeCount;

  return (
    <Card className="rounded-3xl border-0 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.06)] bg-white/90 backdrop-blur-xl overflow-hidden flex flex-col h-[600px] lg:col-span-3">
      <CardHeader className="pb-4 border-b border-slate-100/50 mb-0 px-8 pt-6 bg-slate-50/50 flex flex-row items-center justify-between">
        <div className="flex items-center gap-4">
          <CardTitle className="text-lg font-bold text-slate-700 flex items-center gap-2">
            <div className="p-2 rounded-xl bg-indigo-100 text-indigo-600">
              <Map size={18} />
            </div>
            {t("liveFleetTracking")}
          </CardTitle>
          <div className="hidden sm:flex items-center gap-3 ml-4">
            <Badge variant="outline" className="bg-white border-slate-200 text-slate-600 flex gap-1 items-center font-semibold">
              <Users size={12} className="text-indigo-500" /> {t("total")}: {technicians.length}
            </Badge>
            <Badge variant="outline" className="bg-emerald-50 border-emerald-200 text-emerald-700 flex gap-1 items-center font-semibold">
              <Activity size={12} /> {t("active")}: {activeCount}
            </Badge>
            <Badge variant="outline" className="bg-slate-50 border-slate-200 text-slate-500 flex gap-1 items-center font-semibold">
              <MapPinOff size={12} /> {t("idle")}: {offlineCount}
            </Badge>
          </div>
        </div>
        <Button variant="ghost" size="sm" asChild className="hover:bg-brand-50 rounded-xl font-medium text-brand-600 transition-colors">
          <Link href="/tracking">
            {t("fullscreenMap")} <ArrowRight className="w-4 h-4 ms-1" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="p-0 flex-1 flex flex-col md:flex-row h-full min-h-0 overflow-hidden">
        {/* Left Side: Technician List */}
        <div className="w-full md:w-[320px] bg-white border-r border-slate-100 flex flex-col overflow-y-auto shrink-0 z-10">
          <div className="p-4 space-y-2">
            {loading && technicians.length === 0 ? (
              <div className="text-center p-8 text-slate-400 text-sm">{t("locatingFleet")}</div>
            ) : technicians.length === 0 ? (
              <div className="text-center p-8 text-slate-500 text-sm">{t("noTechniciansFound")}</div>
            ) : (
              technicians.map(tech => {
                const isActive = tech.assignedJobs && tech.assignedJobs.length > 0;
                
                return (
                  <div 
                    key={tech.id}
                    onClick={() => setSelectedTechId(selectedTechId === tech.id ? null : tech.id)}
                    className={cn(
                      "flex flex-col p-3 rounded-xl border bg-white cursor-pointer transition-all hover:shadow-md",
                      selectedTechId === tech.id 
                        ? "border-brand-500 ring-1 ring-brand-500 shadow-sm" 
                        : "border-slate-100 hover:border-brand-200"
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
                        <h4 className="font-bold text-slate-900 truncate text-sm">{tech.name}</h4>
                        <p className="text-xs text-slate-500 flex items-center gap-1">
                          {isActive ? (
                            <span className="text-emerald-600 font-semibold truncate">
                              {t("onMission")}
                            </span>
                          ) : (
                            <span className="text-slate-400 font-medium">{t("standby")}</span>
                          )}
                        </p>
                      </div>
                    </div>
                    {isActive && tech.assignedJobs[0]?.outlet && (
                      <div className="mt-2.5 pt-2 border-t border-slate-50 text-xs text-slate-600 flex items-center gap-1.5 truncate">
                        <div className="h-1.5 w-1.5 rounded-full bg-brand-400 shrink-0" />
                        <span className="truncate font-semibold">{tech.assignedJobs[0].outlet.name}</span>
                      </div>
                    )}
                    
                    {selectedTechId === tech.id && (
                      <div className="mt-3 pt-3 border-t border-slate-100 flex gap-2 animate-fade-in" onClick={e => e.stopPropagation()}>
                        <Link 
                          href={`/tracking/${tech.id}`}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-brand-200 text-brand-700 bg-brand-50 hover:bg-brand-100 font-bold transition-all text-[11px] shadow-sm"
                        >
                          <Activity className="h-3 w-3" />
                          {t("viewTimeline")}
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Side: Leaflet Map */}
        <div className="flex-1 relative bg-slate-50 min-h-[300px]">
          <MapView 
            technicians={technicians} 
            selectedTechId={selectedTechId} 
            onTechSelect={setSelectedTechId} 
            showWeather={false}
          />
        </div>
      </CardContent>
    </Card>
  );
}
