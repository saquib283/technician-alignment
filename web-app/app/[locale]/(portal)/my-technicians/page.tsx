'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Loader2, Phone, User, Search, MapPin, Star, CalendarClock, Activity
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useTranslations } from 'next-intl';

export default function MyTechniciansPage() {
  const t = useTranslations('ExternalTechs');
  const [searchTerm, setSearchTerm] = useState('');

  const { data: technicians, isLoading } = useQuery({
    queryKey: ['my-internal-technicians'],
    queryFn: () => api.get<any[]>('/users?role=internal_technician&technicians=true'),
  });

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-brand-500" />
      </div>
    );
  }

  const filteredTechs = technicians?.filter(tech =>
    !searchTerm ||
    tech.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tech.employeeId?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="-m-4 md:-m-8 p-4 md:p-8 min-h-[calc(100vh-2rem)] bg-transparent text-slate-900">
      {/* ─── Header ─── */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-xl font-bold text-slate-900">My Internal Technicians</h1>
          <p className="text-sm text-slate-500 mt-1">
            Internal technicians aligned to your outlet by operations.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-72">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <Input
              type="text"
              placeholder="Search by name or ID..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full h-10 ps-10 rounded-lg bg-white border-slate-200"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filteredTechs.length === 0 ? (
          <div className="col-span-full py-20 text-center flex flex-col items-center">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
              <User size={28} className="text-slate-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">No technicians found</h3>
            <p className="text-slate-500 mt-1 max-w-sm text-sm">
              There are currently no internal technicians aligned to your outlet.
            </p>
          </div>
        ) : (
          filteredTechs.map(tech => <TechCard key={tech.id} tech={tech} />)
        )}
      </div>
    </div>
  );
}

function TechCard({ tech }: { tech: any }) {
  return (
    <Card className="rounded-2xl border border-slate-200 shadow-sm overflow-hidden group hover:shadow-md hover:border-brand-200 transition-all duration-200 flex flex-col bg-white">
      <CardHeader className="pb-4 pt-6 px-6 items-center text-center">
        <Avatar className="h-20 w-20 border-4 border-slate-50 shadow-sm ring-1 ring-slate-100 mb-2">
          <AvatarImage src={tech.profilePhotoUrl || undefined} className="object-cover" />
          <AvatarFallback className="bg-gradient-to-br from-brand-100 to-brand-50 text-brand-700 font-bold text-xl">
            {tech.name?.substring(0, 2).toUpperCase() || 'NA'}
          </AvatarFallback>
        </Avatar>
        <CardTitle className="text-lg font-bold text-slate-900 truncate w-full">
          {tech.name}
        </CardTitle>
        <p className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded mt-1">
          {tech.employeeId || 'NO-ID'}
        </p>
      </CardHeader>

      <CardContent className="px-6 pb-6 mt-auto space-y-4">
        <div className="flex justify-center gap-6 mb-4">
          <div className="flex flex-col items-center">
            <span className="text-lg font-black text-brand-600 flex items-center gap-1">
              <Star size={14} className="fill-brand-500" />
              {tech.avgRating > 0 ? tech.avgRating : 'N/A'}
            </span>
            <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Rating</span>
          </div>
          <div className="w-px h-8 bg-slate-100" />
          <div className="flex flex-col items-center">
            <span className="text-lg font-black text-slate-700">
              {tech.jobsInProgressToday}
            </span>
            <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Jobs Today</span>
          </div>
        </div>

        <div className="space-y-2.5">
          {tech.phone && (
            <div className="flex items-center gap-3 text-sm text-slate-600">
              <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center shrink-0 text-slate-400">
                <Phone size={14} />
              </div>
              <span className="font-medium">{tech.phone}</span>
            </div>
          )}
          {tech.skills?.length > 0 && (
            <div className="flex items-start gap-3 text-sm text-slate-600">
              <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center shrink-0 text-slate-400 mt-0.5">
                <Activity size={14} />
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {tech.skills.map((s: any) => (
                  <Badge key={s.jobType.id} variant="secondary" className="bg-slate-100 text-slate-600 font-medium text-[10px] px-1.5 py-0.5">
                    {s.jobType.name}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
