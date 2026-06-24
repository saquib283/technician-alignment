'use client';

import { useSession } from 'next-auth/react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Loader2, MapPin, User } from 'lucide-react';

export default function VendorMapPage() {
  const { data: session } = useSession();

  const { data: activeJobs, isLoading } = useQuery({
    queryKey: ['activeJobs', 'vendor'],
    queryFn: () => api.get<any>('/jobs?limit=50&state=EnRoute,OnSite,InProgress'),
    enabled: !!session?.user,
  });

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
      </div>
    );
  }

  const jobs = activeJobs || [];

  return (
    <div className="flex flex-col h-full w-full max-w-7xl mx-auto py-8 space-y-8 px-4 sm:px-6 animate-fade-in">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-6 relative overflow-hidden flex flex-col shrink-0">
        <div className="flex items-center gap-4 relative z-10">
          <div className="p-3 bg-brand-50 text-brand-600 rounded-xl">
            <MapPin size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">Fleet Tracking</h1>
            <p className="text-slate-500 text-sm mt-1">Live status of active external technicians</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 overflow-hidden flex flex-col min-h-[500px]">
        {/* Placeholder for actual Google Maps / Mapbox integration */}
        <div className="w-full h-[400px] bg-slate-100 relative flex items-center justify-center">
          <div className="absolute inset-0 bg-[url('https://maps.googleapis.com/maps/api/staticmap?center=0,0&zoom=2&size=600x300&maptype=roadmap')] bg-cover bg-center opacity-30" />
          <div className="z-10 text-center bg-white/80 p-6 rounded-2xl backdrop-blur-sm shadow-sm border border-white">
            <MapPin size={40} className="mx-auto text-brand-500 mb-3" />
            <h3 className="text-lg font-bold text-slate-800">Map Interface</h3>
            <p className="text-sm text-slate-500 max-w-sm mt-2">
              In a production environment, this would integrate with Google Maps or Mapbox to plot technician coordinates retrieved from the app/browser.
            </p>
          </div>
        </div>

        <div className="p-6">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Active Deployments</h3>
          {jobs.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm font-medium text-slate-500">No active deployments.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {jobs.map((job: any) => (
                <div key={job.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center shrink-0">
                    <User size={18} className="text-brand-600" />
                  </div>
                  <div>
                    <p className="font-bold text-sm text-slate-800">{job.externalTechnician?.name || 'Unknown'}</p>
                    <p className="text-xs font-semibold text-slate-500 mt-0.5">{job.outlet?.name}</p>
                    <div className="mt-2 inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-white border border-slate-200 shadow-sm">
                      {job.state}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
