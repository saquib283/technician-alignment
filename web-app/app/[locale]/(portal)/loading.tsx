import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { LayoutDashboard } from "lucide-react";
import { useTranslations } from "next-intl";

export default function DashboardLoading() {
  const t = useTranslations('Dashboard');

  return (
    <div className="space-y-6">
      <PageHeader 
        title={t('title')}
        description={t('welcome')}
        icon={LayoutDashboard}
      />
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <Skeleton className="h-8 w-1/4" />
          <div className="bg-white rounded-xl border border-slate-200/60 shadow-sm p-4 h-96">
            <Skeleton className="h-full w-full" />
          </div>
        </div>
        
        <div className="space-y-4">
          <Skeleton className="h-8 w-1/2" />
          <div className="bg-white rounded-xl border border-slate-200/60 shadow-sm p-4 space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex gap-4 items-center">
                <Skeleton className="h-10 w-10 rounded-full shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
