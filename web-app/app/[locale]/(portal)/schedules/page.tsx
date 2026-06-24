import { Metadata } from 'next';
import { ScheduleView } from './components/schedule-view';
import { CalendarDays } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

export const metadata: Metadata = {
  title: 'Schedules | Mystery Rooms',
};

export default async function SchedulesPage() {
  const t = await getTranslations('Schedules');
  return (
    <div className="space-y-8 animate-fade-in pb-12 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="relative mb-6 pb-6 pt-4">
        <div className="absolute inset-0 bg-gradient-to-r from-brand-50 via-white to-transparent rounded-2xl -z-10 border border-brand-100/50 shadow-sm" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-4 px-6">
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex h-12 w-12 rounded-xl bg-white border border-brand-100 shadow-sm items-center justify-center text-brand-600 shrink-0">
              <CalendarDays size={24} />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-semibold text-slate-800 tracking-tight">
                {t('schedules')}
              </h1>
              <p className="text-slate-500 text-sm md:text-base mt-1 font-normal max-w-2xl">
                {t('schedulesDescription')}
              </p>
            </div>
          </div>
        </div>
      </div>
      
      {/* Calendar Card Container */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden">
        <ScheduleView />
      </div>
    </div>
  );
}
