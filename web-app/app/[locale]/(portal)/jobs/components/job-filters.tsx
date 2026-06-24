'use client';

import { Search, LayoutGrid, List, Circle, UserCheck, QrCode, Navigation, ClipboardCheck, MapPin, Activity, Clock, Star, CheckCircle2, Building, Truck } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTranslations } from 'next-intl';

interface JobFiltersProps {
  isOutlet: boolean;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  stateFilter: string;
  setStateFilter: (val: any) => void;
  layoutMode?: 'table' | 'grid';
  setLayoutMode?: (val: 'table' | 'grid') => void;
}

export function JobFilters({
  isOutlet,
  searchQuery,
  setSearchQuery,
  stateFilter,
  setStateFilter,
  layoutMode,
  setLayoutMode,
}: JobFiltersProps) {
  const t = useTranslations('JobsBoard');

  return (
    <div className="flex flex-col sm:flex-row gap-3 items-center">
      <div className="relative flex-1 w-full group">
        <Search className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-brand-500 transition-colors" size={16} />
        <input 
          type="text" 
          placeholder={isOutlet ? t('searchOutletPlaceholder') : t('searchReviewerPlaceholder')}
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="w-full ps-10 pe-4 h-10 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/10 focus:border-brand-500 transition-all placeholder:text-slate-400"
        />
      </div>
      
      <div className="flex gap-3 w-full sm:w-auto items-center shrink-0">
        <Select value={stateFilter} onValueChange={(val) => setStateFilter(val as any)}>
          <SelectTrigger className="w-[180px] h-10 bg-white border-slate-200 rounded-lg">
            <div className="flex items-center gap-2">
              {stateFilter === 'All' && <LayoutGrid className="w-4 h-4 text-slate-400" />}
              {stateFilter === 'Created' && <Circle className="w-4 h-4 text-slate-400" />}
              {stateFilter === 'Assigned' && <UserCheck className="w-4 h-4 text-blue-500" />}
              {stateFilter === 'QRIssued' && <QrCode className="w-4 h-4 text-blue-500" />}
              {stateFilter === 'EnRoute' && <Navigation className="w-4 h-4 text-blue-500" />}
              {stateFilter === 'Onboarded' && <ClipboardCheck className="w-4 h-4 text-blue-500" />}
              {stateFilter === 'OnSite' && <MapPin className="w-4 h-4 text-blue-500" />}
              {stateFilter === 'InProgress' && <Activity className="w-4 h-4 text-amber-500" />}
              {stateFilter === 'AwaitingConfirmation' && <Clock className="w-4 h-4 text-purple-500" />}
              {stateFilter === 'AwaitingRating' && <Star className="w-4 h-4 text-purple-500" />}
              {stateFilter === 'Completed' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
              <SelectValue placeholder={t('allStates')} />
            </div>
          </SelectTrigger>
          <SelectContent className="rounded-lg">
            <SelectItem value="All"><div className="flex items-center gap-2"><LayoutGrid className="w-4 h-4 text-slate-400" /> {t('allStates')}</div></SelectItem>
            <SelectItem value="Created"><div className="flex items-center gap-2"><Circle className="w-4 h-4 text-slate-400" /> {t('created')}</div></SelectItem>
            <SelectItem value="Assigned"><div className="flex items-center gap-2"><UserCheck className="w-4 h-4 text-blue-500" /> {t('assigned')}</div></SelectItem>
            <SelectItem value="InProgress"><div className="flex items-center gap-2"><Activity className="w-4 h-4 text-amber-500" /> {t('inProgress')}</div></SelectItem>
            <SelectItem value="AwaitingConfirmation"><div className="flex items-center gap-2"><Clock className="w-4 h-4 text-purple-500" /> {t('awaitingConfirmation')}</div></SelectItem>
            <SelectItem value="AwaitingRating"><div className="flex items-center gap-2"><Star className="w-4 h-4 text-purple-500" /> {t('awaitingRating')}</div></SelectItem>
            <SelectItem value="Completed"><div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> {t('completed')}</div></SelectItem>
          </SelectContent>
        </Select>

        {/* Layout Toggle */}
        {layoutMode && setLayoutMode && (
          <div className="flex items-center gap-1 border border-slate-200 p-0.5 bg-slate-50 rounded-lg shrink-0 h-10">
            <button
              type="button"
              onClick={() => setLayoutMode('table')}
              className={`px-2.5 h-full rounded-md transition-all flex items-center justify-center cursor-pointer ${
                layoutMode === 'table'
                  ? 'bg-white text-slate-800 shadow-sm border border-slate-200'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
              title="Table View"
            >
              <List size={16} />
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('grid')}
              className={`px-2.5 h-full rounded-md transition-all flex items-center justify-center cursor-pointer ${
                layoutMode === 'grid'
                  ? 'bg-white text-slate-800 shadow-sm border border-slate-200'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
              title="Grid View"
            >
              <LayoutGrid size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
