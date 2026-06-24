'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Calendar as CalendarIcon, Map, MapPin, Clock, Battery, Zap } from 'lucide-react';
import dynamic from 'next/dynamic';
import { getOptimalRoute, calculateDistance, Coordinate } from '@/lib/route-comparator';
import moment from 'moment';

// Dynamically import the map to avoid SSR issues with Leaflet
const TimelineMap = dynamic(() => import('./timeline-map'), { ssr: false });

export default function TechnicianTimelinePage() {
  const params = useParams();
  const techId = params.techId as string;
  const [rangeType, setRangeType] = useState<string>('daily');
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().split('T')[0]);
  
  const [pings, setPings] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [optimalRoute, setOptimalRoute] = useState<Coordinate[]>([]);
  const [optimalDistance, setOptimalDistance] = useState<number>(0);
  const [waypoints, setWaypoints] = useState<Coordinate[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchTimeline = async () => {
      setIsLoading(true);
      try {
        let sDate = startDate;
        let eDate = endDate;
        if (rangeType === 'daily') {
          sDate = startDate; eDate = startDate;
        } else if (rangeType === 'weekly') {
          const s = new Date(startDate);
          s.setDate(s.getDate() - s.getDay() + 1); // Monday
          sDate = s.toISOString().split('T')[0];
          const e = new Date(s);
          e.setDate(e.getDate() + 6); // Sunday
          eDate = e.toISOString().split('T')[0];
        } else if (rangeType === 'monthly') {
          const s = new Date(startDate);
          s.setDate(1);
          sDate = s.toISOString().split('T')[0];
          const e = new Date(s.getFullYear(), s.getMonth() + 1, 0);
          eDate = e.toISOString().split('T')[0];
        }

        const res = await fetch(`/api/admin/tracking/timeline/${techId}?startDate=${sDate}T00:00:00.000Z&endDate=${eDate}T23:59:59.999Z`);
        const data = await res.json();
        
        if (data.success) {
          setPings(data.pings);
          setJobs(data.jobs);

          // If there are pings, calculate the optimal route between start and end
          if (data.pings.length > 1) {
            const first = data.pings[0];
            const last = data.pings[data.pings.length - 1];
            
            // To be precise, we could extract key "stops" (like job arrived points) to build a multi-stop optimal route.
            // For now, we take start, end, and any job location as waypoints.
            const jobWaypoints: Coordinate[] = [];
            jobWaypoints.push({ lat: first.lat, lng: first.long });

            // Add job locations
            data.jobs.forEach((job: any) => {
              if (job.outlet && job.outlet.lat && job.outlet.long) {
                jobWaypoints.push({ lat: job.outlet.lat, lng: job.outlet.long });
              }
            });

            jobWaypoints.push({ lat: last.lat, lng: last.long });

            const optimal = await getOptimalRoute(jobWaypoints);
            setOptimalRoute(optimal.coordinates);
            setOptimalDistance(optimal.distanceMeters);
            setWaypoints(jobWaypoints.slice(1, -1)); // Exclude start and end for marker rendering
          } else {
            setOptimalRoute([]);
            setOptimalDistance(0);
            setWaypoints([]);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTimeline();
  }, [techId, startDate, endDate, rangeType]);

  const actualRoute = pings.map(p => ({ lat: p.lat, lng: p.long }));
  const actualDistance = calculateDistance(actualRoute);
  
  let routeDeviation = 0;
  if (optimalDistance > 0 && actualDistance > optimalDistance) {
    routeDeviation = ((actualDistance - optimalDistance) / optimalDistance) * 100;
  }

  // Generate timeline events (interleave pings every hour, plus job events)
  const timelineEvents = [...pings, ...jobs.flatMap(j => j.events)].sort((a, b) => {
    const timeA = new Date(a.recordedAt || a.timestamp).getTime();
    const timeB = new Date(b.recordedAt || b.timestamp).getTime();
    return timeA - timeB;
  });

  return (
    <div className="flex flex-col h-[calc(100vh-2rem)] max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-5 rounded-md border border-slate-200">
        <div>
          <h1 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
            <Map className="text-brand-600" size={20} />
            Movement Timeline & Route Analysis
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Compare actual routes against optimal paths to ensure efficiency.
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-6">
          {optimalDistance > 0 && (
            <div className="flex items-center gap-4 bg-white px-4 py-2 rounded-md border border-slate-200">
              <div className="flex flex-col">
                <span className="text-xs text-slate-500 font-medium">Expected Route</span>
                <span className="text-sm font-semibold text-emerald-600">{(optimalDistance / 1000).toFixed(1)} km</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-slate-500 font-medium">Actual Route</span>
                <span className="text-sm font-semibold text-blue-600">{(actualDistance / 1000).toFixed(1)} km</span>
              </div>
              <div className="flex flex-col border-l border-slate-200 pl-4">
                <span className="text-xs text-slate-500 font-medium">Difference</span>
                <span className={`text-sm font-semibold ${routeDeviation > 20 ? 'text-rose-600' : 'text-slate-700'}`}>
                  {routeDeviation > 0 ? `+${routeDeviation.toFixed(1)}%` : '0%'}
                </span>
              </div>
            </div>
          )}
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-md border border-slate-200">
            <select
              value={rangeType}
              onChange={(e) => setRangeType(e.target.value)}
              className="bg-transparent border-0 focus:ring-0 text-sm font-medium text-slate-700 outline-none"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="custom">Custom</option>
            </select>
          </div>
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-md border border-slate-200">
            <CalendarIcon className="text-slate-400" size={16} />
            <Input 
              type="date" 
              value={startDate} 
              onChange={(e) => setStartDate(e.target.value)} 
              className="w-32 border-0 p-0 h-auto focus-visible:ring-0 shadow-none text-sm font-medium"
            />
            {rangeType === 'custom' && (
              <>
                <span className="text-slate-400">-</span>
                <Input 
                  type="date" 
                  value={endDate} 
                  onChange={(e) => setEndDate(e.target.value)} 
                  className="w-32 border-0 p-0 h-auto focus-visible:ring-0 shadow-none text-sm font-medium"
                />
              </>
            )}
          </div>
        </div>
      </div>

      {jobs.filter(j => j.actualDuration).length > 0 && (
        <div className="mb-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {jobs.filter(j => j.actualDuration).map(job => {
            // Calculate Dwell Time
            // Find all pings inside this job's outlet geofence
            let firstPingInFence: any = null;
            let lastPingInFence: any = null;
            
            pings.forEach(p => {
              const distance = calculateDistance([
                { lat: p.lat, lng: p.long },
                { lat: job.outlet.lat, lng: job.outlet.long }
              ]);
              if (distance <= (job.outlet.geoFenceRadius || 100)) {
                if (!firstPingInFence) firstPingInFence = p;
                lastPingInFence = p;
              }
            });

            let dwellTimeMins = 0;
            if (firstPingInFence && lastPingInFence) {
              const t1 = new Date(firstPingInFence.recordedAt).getTime();
              const t2 = new Date(lastPingInFence.recordedAt).getTime();
              dwellTimeMins = Math.round((t2 - t1) / 60000);
            }

            const isDiscrepancy = dwellTimeMins > 0 && job.actualDuration > 0 && 
                                  Math.abs(dwellTimeMins - job.actualDuration) > (job.actualDuration * 0.2);

            return (
              <div key={job.id} className="bg-white p-4 rounded-md border border-slate-200 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-800">Job: {job.jobType?.name || 'Task'}</span>
                  {isDiscrepancy && (
                    <span className="px-2 py-0.5 rounded-sm bg-amber-50 text-amber-700 text-xs font-medium border border-amber-200">
                      Review Recommended
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between mt-2">
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-500 font-medium">Reported Time</span>
                    <span className="text-sm font-semibold text-slate-700">{job.actualDuration} mins</span>
                  </div>
                  <div className="flex flex-col border-l border-slate-100 pl-4">
                    <span className="text-xs text-slate-500 font-medium">Actual Time on Site</span>
                    <span className={`text-sm font-semibold ${isDiscrepancy ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {dwellTimeMins} mins
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6 flex-1 h-full min-h-0">
        {/* Left Panel: Activity Timeline */}
        <Card className="w-full lg:w-1/3 rounded-md border border-slate-200 shadow-none flex flex-col h-[600px] overflow-hidden">
          <CardHeader className="border-b border-slate-100 bg-white pb-4">
            <CardTitle className="text-base font-semibold text-slate-800 flex items-center gap-2">
              <Clock size={16} className="text-slate-500" />
              Chronological Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto p-0">
            {isLoading ? (
              <div className="p-8 text-center text-slate-500 animate-pulse">Loading timeline data...</div>
            ) : timelineEvents.length === 0 ? (
              <div className="p-8 text-center text-slate-500">No activity recorded on this date.</div>
            ) : (
              <div className="relative p-6 border-l-2 border-slate-100 ml-8 my-4 space-y-8">
                {timelineEvents.map((evt, idx) => {
                  const isPing = !!evt.recordedAt;
                  const time = new Date(evt.recordedAt || evt.timestamp);
                  
                  // Filter out pings so we don't spam the UI, only show one ping every hour or important job events
                  if (isPing && idx % 10 !== 0 && idx !== 0 && idx !== timelineEvents.length -1) {
                     return null; 
                  }

                  return (
                    <div key={idx} className="relative">
                      <div className="absolute -left-[35px] bg-white p-1 rounded-sm border border-slate-200">
                        {isPing ? (
                          <MapPin size={16} className="text-blue-500" />
                        ) : (
                          <Zap size={16} className="text-brand-500" />
                        )}
                      </div>
                      <div className="pl-4">
                        <div className="text-xs text-slate-400 font-semibold mb-1">
                          {moment(time).format('hh:mm A')}
                        </div>
                        {isPing ? (
                          <div className="bg-white p-3 rounded-md border border-slate-200 text-sm">
                            <span className="font-medium text-slate-700 flex items-center gap-2">
                              Location Update
                              {evt.isTampered && (
                                <span className="px-2 py-0.5 rounded-sm bg-rose-50 text-rose-700 text-xs font-medium border border-rose-200">
                                  Tamper Detected
                                </span>
                              )}
                            </span>
                            <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                              <span>Speed: {evt.speed ? Math.round(evt.speed * 3.6) : 0} km/h</span>
                              {evt.activityType && (
                                <span className="font-medium bg-slate-200 px-2 rounded-md">
                                  {evt.activityType}
                                </span>
                              )}
                              {evt.batteryLevel !== undefined && evt.batteryLevel !== null && (
                                <span className={`flex items-center gap-1 ${evt.batteryLevel < 0.2 ? 'text-rose-600 font-bold' : ''}`}>
                                  <Battery size={12} /> {Math.round(evt.batteryLevel * 100)}%
                                </span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="bg-slate-50 p-3 rounded-md border border-slate-200 text-sm">
                            <span className="font-medium text-slate-700">
                              {evt.eventType === 'StateChanged' ? (
                                (() => {
                                  let status = '';
                                  if (evt.details) {
                                    try {
                                      const parsed = typeof evt.details === 'string' ? JSON.parse(evt.details) : evt.details;
                                      status = parsed.to || parsed.newStatus || parsed.status || '';
                                    } catch(e) {}
                                  }
                                  return status ? `Status updated to ${status}` : 'Status Updated';
                                })()
                              ) : evt.eventType === 'Created' ? 'Job Assigned' : `Job Event: ${evt.eventType}`}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Panel: Map */}
        <div className="flex-1 rounded-md overflow-hidden h-[600px] lg:h-auto shadow-sm relative border border-slate-200">
          <TimelineMap 
            actualRoute={actualRoute} 
            optimalRoute={optimalRoute} 
            waypoints={waypoints} 
            idleStops={(() => {
              // Calculate idle stops: > 15 mins stationary
              const idleStopsList: {lat: number, lng: number, durationMins: number}[] = [];
              let currentIdleStart: any = null;
              
              for (let i = 0; i < pings.length; i++) {
                const ping = pings[i];
                if (ping.activityType === 'Stationary' || (!ping.activityType && (ping.speed || 0) < 1.5)) {
                  if (!currentIdleStart) {
                    currentIdleStart = ping;
                  }
                } else {
                  if (currentIdleStart) {
                    const t1 = new Date(currentIdleStart.recordedAt).getTime();
                    const t2 = new Date(pings[i-1].recordedAt).getTime();
                    const durationMins = Math.round((t2 - t1) / 60000);
                    if (durationMins >= 15) {
                      idleStopsList.push({
                        lat: currentIdleStart.lat,
                        lng: currentIdleStart.long,
                        durationMins
                      });
                    }
                    currentIdleStart = null;
                  }
                }
              }
              // Check trailing idle
              if (currentIdleStart) {
                const t1 = new Date(currentIdleStart.recordedAt).getTime();
                const t2 = new Date(pings[pings.length - 1].recordedAt).getTime();
                const durationMins = Math.round((t2 - t1) / 60000);
                if (durationMins >= 15) {
                  idleStopsList.push({
                    lat: currentIdleStart.lat,
                    lng: currentIdleStart.long,
                    durationMins
                  });
                }
              }
              return idleStopsList;
            })()}
          />
          
          {/* Map Legend */}
          <div className="absolute bottom-6 right-6 bg-white/95 backdrop-blur-sm p-4 rounded-md border border-slate-200 z-[1000]">
            <h4 className="text-sm font-medium mb-3 text-slate-800">Route Legend</h4>
            <div className="space-y-2 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <div className="w-6 h-1.5 bg-blue-500 rounded-full"></div>
                <span>Actual Route Taken</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-1.5 bg-emerald-500 rounded-full border-b border-dashed border-white"></div>
                <span>Optimal Route (Shortest)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
