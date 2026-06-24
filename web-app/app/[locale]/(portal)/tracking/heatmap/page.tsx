'use client';

import React, { useEffect, useState, useTransition } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Loader2, Map as MapIcon, CalendarDays, Users } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';

const HeatmapMap = dynamic(() => import('./heatmap-map'), { ssr: false });

export default function TrackingHeatmapPage() {
  const t = useTranslations('HeatmapPage');
  const [pings, setPings] = useState<[number, number, number][]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [days, setDays] = useState('30');
  const [techId, setTechId] = useState('all');
  const [filter, setFilter] = useState('all');
  const [isPending, startTransition] = useTransition();

  const fetchHeatmapData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/tracking/heatmap?days=${days}&techId=${techId}&filter=${filter}`);
      if (res.ok) {
        const data = await res.json();
        if (data.pings) {
          // Format for leaflet.heat: [lat, lng, intensity]
          const formattedPings = data.pings.map((p: any) => [p.lat, p.long, 1.0] as [number, number, number]);
          startTransition(() => {
            setPings(formattedPings);
          });
        }
      }
    } catch (e) {
      console.error('Failed to fetch heatmap data', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHeatmapData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, techId, filter]);

  return (
    <div className="p-6 max-w-7xl mx-auto flex flex-col gap-6 h-[calc(100vh-80px)]">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-md border border-slate-200">
        <div>
          <h1 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
            <MapIcon className="text-rose-600" size={20} />
            {t('title')}
          </h1>
          <p className="text-sm text-slate-500 mt-1">{t('subtitle')}</p>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-md border border-slate-200">
            <CalendarDays size={16} className="text-slate-400" />
            <select 
              className="bg-transparent border-none text-sm font-medium focus:ring-0 text-slate-700 outline-none cursor-pointer"
              value={days}
              onChange={(e) => setDays(e.target.value)}
            >
              <option value="7">{t('last7Days')}</option>
              <option value="14">{t('last14Days')}</option>
              <option value="30">{t('last30Days')}</option>
              <option value="90">{t('last90Days')}</option>
            </select>
          </div>

          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-md border border-slate-200">
            <Users size={16} className="text-slate-400" />
            <select 
              className="bg-transparent border-none text-sm font-medium focus:ring-0 text-slate-700 outline-none cursor-pointer"
              value={techId}
              onChange={(e) => setTechId(e.target.value)}
            >
              <option value="all">{t('allTechnicians')}</option>
              {/* Note: We would typically fetch and list actual technicians here. Hardcoded "all" for demo simplicity. */}
            </select>
          </div>

          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-md border border-slate-200">
            <select 
              className="bg-transparent border-none text-sm font-medium focus:ring-0 text-slate-700 outline-none cursor-pointer"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">{t('allPings')}</option>
              <option value="dead_zones">{t('deadZones')}</option>
            </select>
          </div>
        </div>
      </div>

      <Card className="flex-1 rounded-md border border-slate-200 shadow-none overflow-hidden relative">
        {isLoading && (
          <div className="absolute inset-0 z-[1000] bg-white/50 backdrop-blur-sm flex items-center justify-center">
            <div className="flex flex-col items-center gap-2 text-brand-600">
              <Loader2 className="animate-spin" size={32} />
              <span className="font-medium">{t('crunchingData')}</span>
            </div>
          </div>
        )}
        
        <HeatmapMap pings={pings} isPending={isPending} />

        <div className="absolute bottom-6 left-6 z-[400] bg-white/95 backdrop-blur-sm p-4 rounded-md border border-slate-200">
          <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">{t('densityLegend')}</h4>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <span>{t('low')}</span>
            <div className="w-32 h-3 rounded-full bg-gradient-to-r from-blue-500 via-lime-500 to-red-500"></div>
            <span>{t('high')}</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            {t('showingPoints', { count: pings.length.toLocaleString() })}
          </div>
        </div>
      </Card>
    </div>
  );
}
