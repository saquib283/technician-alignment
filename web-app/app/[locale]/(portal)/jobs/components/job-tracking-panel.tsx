'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  Route, MapPin, Clock, Battery, ShieldAlert, Activity, AlertTriangle,
  Navigation, Timer, ExternalLink, ChevronDown, ChevronUp, Zap
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const JobTrackingMap = dynamic(() => import('./job-tracking-map'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-slate-100 animate-pulse flex items-center justify-center text-slate-400 text-sm rounded-xl">
      Loading map…
    </div>
  ),
});

interface JobTrackingPanelProps {
  jobId: string;
  technicianId: string | null;
  jobState: string;
  isExternal: boolean;
  hideFullTimelineLink?: boolean;
}

function formatDuration(mins: number): string {
  if (mins < 1) return '< 1 min';
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

const stateLabels: Record<string, string> = {
  Created: 'Created',
  Assigned: 'Assigned',
  Accepted: 'Accepted',
  EnRoute: 'En Route',
  OnSite: 'On Site',
  InProgress: 'In Progress',
  OnHold: 'On Hold',
  AwaitingConfirmation: 'Awaiting Confirmation',
  Completed: 'Completed',
  Cancelled: 'Cancelled',
  QRIssued: 'QR Issued',
  Onboarded: 'Onboarded',
  AwaitingRating: 'Awaiting Rating',
};

const stateColors: Record<string, string> = {
  Created: 'bg-slate-100 text-slate-600 border-slate-200',
  Assigned: 'bg-slate-100 text-slate-700 border-slate-200',
  Accepted: 'bg-sky-50 text-sky-700 border-sky-200',
  EnRoute: 'bg-blue-50 text-blue-700 border-blue-200',
  OnSite: 'bg-violet-50 text-violet-700 border-violet-200',
  InProgress: 'bg-amber-50 text-amber-700 border-amber-200',
  OnHold: 'bg-orange-50 text-orange-700 border-orange-200',
  AwaitingConfirmation: 'bg-amber-50 text-amber-700 border-amber-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-red-50 text-red-700 border-red-200',
};

export function JobTrackingPanel({ jobId, technicianId, jobState, isExternal, hideFullTimelineLink }: JobTrackingPanelProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showTimeline, setShowTimeline] = useState(false);

  const showableStates = ['EnRoute', 'OnSite', 'InProgress', 'AwaitingConfirmation', 'Completed', 'AwaitingRating'];

  useEffect(() => {
    if (isExternal || !showableStates.includes(jobState)) {
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        const res = await fetch(`/api/admin/tracking/job/${jobId}`);
        const json = await res.json();
        if (json.success) {
          setData(json);
        } else {
          setError(json.error || 'Failed to load tracking data');
        }
      } catch {
        setError('Failed to load tracking data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    // Auto-refresh for active jobs
    const isActive = ['EnRoute', 'OnSite', 'InProgress'].includes(jobState);
    if (isActive) {
      const interval = setInterval(fetchData, 30000);
      return () => clearInterval(interval);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId, jobState, isExternal]);

  // Don't render for external jobs or pre-dispatch states
  if (isExternal || !showableStates.includes(jobState)) return null;

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-8 animate-pulse">
        <div className="h-4 bg-slate-100 rounded w-1/3 mb-4"></div>
        <div className="grid grid-cols-5 gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-20 bg-slate-50 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6">
        <div className="flex items-center gap-2 text-slate-400 text-sm">
          <AlertTriangle size={16} />
          <span>{error || 'No tracking data available for this job.'}</span>
        </div>
      </div>
    );
  }

  const { metrics, pings, events, timeEntries, outlet } = data;
  const route = pings.map((p: any) => ({ lat: p.lat, lng: p.long }));

  const isActive = ['EnRoute', 'OnSite', 'InProgress'].includes(jobState);
  const discrepancy = metrics.dwellTimeMins > 0 && metrics.totalLoggedMins > 0 &&
    Math.abs(metrics.dwellTimeMins - metrics.totalLoggedMins) > (metrics.totalLoggedMins * 0.25);

  return (
    <div className="bg-white rounded-lg border border-slate-300 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
        <h3 className="text-[11px] font-semibold text-slate-800 font-heading uppercase tracking-wider flex items-center gap-2">
          <Navigation size={16} className="text-slate-500" /> Live Location Tracking
          {isActive && (
            <span className="ml-2 flex items-center gap-1 text-[9px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full">
              <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-pulse" />
              LIVE
            </span>
          )}
        </h3>
        {technicianId && !hideFullTimelineLink && (
          <Link
            href={`/tracking/${technicianId}`}
            className="text-[10px] font-bold text-brand-600 hover:text-brand-700 uppercase tracking-wider flex items-center gap-1 transition-colors"
          >
            Full Timeline <ExternalLink size={10} />
          </Link>
        )}
      </div>

      {/* Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-px bg-slate-100">
        {/* Travel Distance */}
        <div className="bg-white p-4 flex flex-col items-center text-center">
          <div className="h-8 w-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-2">
            <Route size={16} />
          </div>
          <span className="text-lg font-extrabold text-slate-800 tracking-tight">
            {metrics.totalDistanceKm} <span className="text-xs font-bold text-slate-400">km</span>
          </span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Travel Distance</span>
        </div>

        {/* Dwell Time */}
        <div className="bg-white p-4 flex flex-col items-center text-center">
          <div className="h-8 w-8 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center mb-2">
            <MapPin size={16} />
          </div>
          <span className="text-lg font-extrabold text-slate-800 tracking-tight">
            {formatDuration(metrics.dwellTimeMins)}
          </span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Time at Location</span>
        </div>

        {/* Logged Work */}
        <div className={cn("bg-white p-4 flex flex-col items-center text-center", discrepancy && "ring-1 ring-inset ring-amber-200")}>
          <div className={cn("h-8 w-8 rounded-lg flex items-center justify-center mb-2",
            discrepancy ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600"
          )}>
            <Timer size={16} />
          </div>
          <span className="text-lg font-extrabold text-slate-800 tracking-tight">
            {metrics.totalLoggedMins > 0 ? formatDuration(metrics.totalLoggedMins) : (metrics.actualDuration ? formatDuration(metrics.actualDuration) : '—')}
          </span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
            {discrepancy ? (
              <span className="text-amber-600 flex items-center gap-0.5">
                <AlertTriangle size={9} /> Time Mismatch
              </span>
            ) : 'Time Tracked'}
          </span>
        </div>

        {/* Battery */}
        <div className="bg-white p-4 flex flex-col items-center text-center">
          <div className={cn("h-8 w-8 rounded-lg flex items-center justify-center mb-2",
            metrics.batteryEnd !== null && metrics.batteryEnd < 0.2 ? "bg-red-50 text-red-600" : "bg-slate-50 text-slate-600"
          )}>
            <Battery size={16} />
          </div>
          <span className="text-lg font-extrabold text-slate-800 tracking-tight">
            {metrics.batteryStart !== null
              ? `${Math.round(metrics.batteryStart * 100)}→${Math.round((metrics.batteryEnd ?? 0) * 100)}%`
              : '—'}
          </span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Battery</span>
        </div>

        {/* Security / Tamper */}
        <div className="bg-white p-4 flex flex-col items-center text-center">
          <div className={cn("h-8 w-8 rounded-lg flex items-center justify-center mb-2",
            metrics.tamperCount > 0 ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-600"
          )}>
            <ShieldAlert size={16} />
          </div>
          <span className={cn("text-lg font-extrabold tracking-tight",
            metrics.tamperCount > 0 ? "text-red-600" : "text-slate-800"
          )}>
            {metrics.tamperCount > 0 ? metrics.tamperCount : '✓'}
          </span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
            {metrics.tamperCount > 0 ? 'Alerts' : 'Secure'}
          </span>
        </div>
      </div>

      {/* Mini Map */}
      {pings.length > 0 && (
        <div className="h-[320px] border-t border-slate-100 relative">
          <JobTrackingMap
            route={route}
            outlet={outlet}
            idleStops={metrics.idleStops}
          />
          {/* Map overlay legend */}
          <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-sm px-3 py-2 rounded-lg shadow-sm border border-slate-200 z-[500] space-y-1">
            <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-600">
              <div className="w-4 h-0.5 bg-blue-500 rounded-full" /> Technician Route
            </div>
            <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-600">
              <div className="w-3 h-3 rounded-full border-2 border-dashed border-indigo-400" /> Geofence
            </div>
            {metrics.idleStops.length > 0 && (
              <div className="flex items-center gap-2 text-[10px] font-semibold text-amber-600">
                <div className="w-2 h-2 rounded-full bg-amber-400" /> Idle Stops ({metrics.idleStops.length})
              </div>
            )}
          </div>
          {/* Ping count badge */}
          <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-lg shadow-sm border border-slate-200 z-[500]">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Activity size={10} /> {metrics.pingCount} pings
            </span>
          </div>
        </div>
      )}

      {/* Work Sessions & State Transitions Timeline */}
      <div className="border-t border-slate-100">
        <button
          onClick={() => setShowTimeline(!showTimeline)}
          className="w-full flex items-center justify-between px-6 py-3.5 text-[11px] font-bold text-slate-600 uppercase tracking-wider hover:bg-slate-50 transition-colors"
        >
          <span className="flex items-center gap-2">
            <Clock size={14} className="text-slate-400" />
            Job Progress Timeline
            {timeEntries.length > 0 && (
              <Badge variant="outline" className="text-[9px] font-bold px-1.5 py-0 rounded-md border-slate-200 text-slate-500">
                {timeEntries.length} session{timeEntries.length !== 1 ? 's' : ''}
              </Badge>
            )}
          </span>
          {showTimeline ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>

        {showTimeline && (
          <div className="px-6 pb-6 space-y-6 animate-fade-in">
            {/* State Transitions */}
            {metrics.stateTransitions.length > 0 && (
              <div>
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Status Changes</h4>
                <div className="flex flex-wrap items-center gap-1.5">
                  {metrics.stateTransitions.map((t: any, i: number) => (
                    <React.Fragment key={i}>
                      {i === 0 && (
                        <Badge className={cn("text-[9px] font-bold px-2 py-0.5 rounded-md border shadow-none", stateColors[t.from] || 'bg-slate-50 text-slate-600 border-slate-200')}>
                          {stateLabels[t.from] || t.from}
                        </Badge>
                      )}
                      <span className="text-[9px] font-mono font-bold text-slate-300 px-1">→</span>
                      <div className="flex flex-col items-center">
                        <Badge className={cn("text-[9px] font-bold px-2 py-0.5 rounded-md border shadow-none", stateColors[t.to] || 'bg-slate-50 text-slate-600 border-slate-200')}>
                          {stateLabels[t.to] || t.to}
                        </Badge>
                        <span className="text-[8px] font-bold text-slate-400 mt-0.5">{formatDuration(t.durationMins)}</span>
                      </div>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}

            {/* Time Entries */}
            {timeEntries.length > 0 && (
              <div>
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Work Sessions</h4>
                <div className="space-y-2">
                  {timeEntries.map((entry: any) => {
                    const start = new Date(entry.startTime);
                    const end = entry.endTime ? new Date(entry.endTime) : null;
                    return (
                      <div key={entry.id} className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 border border-slate-100">
                        <div className="h-8 w-8 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                          <Zap size={14} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-800">
                              {start.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <span className="text-[10px] text-slate-400">→</span>
                            <span className="text-xs font-bold text-slate-800">
                              {end ? end.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'Ongoing'}
                            </span>
                          </div>
                          {entry.remarks && (
                            <p className="text-[10px] text-slate-500 mt-0.5 truncate">{entry.remarks}</p>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-sm font-extrabold text-slate-700">
                            {entry.durationMins ? formatDuration(entry.durationMins) : '—'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Idle Stops Detail */}
            {metrics.idleStops.length > 0 && (
              <div>
                <h4 className="text-[10px] font-bold text-amber-500 uppercase tracking-wider mb-3 flex items-center gap-1">
                  <AlertTriangle size={10} /> Idle Stops Detected
                </h4>
                <div className="space-y-2">
                  {metrics.idleStops.map((stop: any, i: number) => (
                    <div key={i} className="flex items-center gap-3 p-2.5 rounded-lg bg-amber-50/60 border border-amber-100">
                      <div className="h-7 w-7 rounded-md bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                        <MapPin size={12} />
                      </div>
                      <div className="flex-1">
                        <span className="text-[11px] font-bold text-slate-700">
                          {stop.durationMins} min stationary
                        </span>
                        {stop.startTime && (
                          <span className="text-[10px] text-slate-400 ml-2">
                            at {new Date(stop.startTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tamper Details */}
            {metrics.tamperCount > 0 && (
              <div>
                <h4 className="text-[10px] font-bold text-red-500 uppercase tracking-wider mb-3 flex items-center gap-1">
                  <ShieldAlert size={10} /> Security Flags ({metrics.tamperCount})
                </h4>
                <div className="space-y-1.5">
                  {pings.filter((p: any) => p.isTampered || p.isVpnActive || p.isJailbroken).slice(0, 10).map((p: any, i: number) => {
                    const flags: string[] = [];
                    if (p.isTampered) flags.push('Mocked Location');
                    if (p.isVpnActive) flags.push('VPN Active');
                    if (p.isJailbroken) flags.push('Rooted/Jailbroken');
                    return (
                      <div key={i} className="flex items-center gap-2 p-2 rounded-md bg-red-50/50 border border-red-100 text-[10px]">
                        <ShieldAlert size={10} className="text-red-500 shrink-0" />
                        <span className="font-bold text-red-700">{flags.join(', ')}</span>
                        <span className="text-slate-400 ml-auto">
                          {new Date(p.recordedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
