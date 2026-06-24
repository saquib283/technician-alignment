import { Skeleton } from "@/components/ui/skeleton";

export default function JobsLoading() {
  return (
    <div className="flex flex-col h-full animate-pulse relative bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden p-6 space-y-6">
      
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div className="space-y-3">
          <Skeleton className="h-9 w-60 rounded-lg" />
          <Skeleton className="h-4 w-96 rounded-lg" />
        </div>
        <Skeleton className="h-10 w-44 rounded-lg" />
      </div>

      {/* Filter Controls Skeleton */}
      <div className="flex flex-col sm:flex-row gap-3 items-center shrink-0">
        <Skeleton className="h-10 flex-1 rounded-lg" />
        <div className="flex gap-3 w-full sm:w-auto">
          <Skeleton className="h-10 w-[180px] rounded-lg" />
          <Skeleton className="h-10 w-[180px] rounded-lg" />
        </div>
      </div>
      
      {/* List/Table Rows Skeleton */}
      <div className="flex-1 overflow-auto border border-slate-100 rounded-xl p-4 space-y-3 bg-slate-50/30">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex gap-4 p-4 bg-white border border-slate-200/50 rounded-xl items-center">
            <Skeleton className="h-12 w-12 rounded-lg shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-1/3 rounded-md" />
              <Skeleton className="h-4 w-1/4 rounded-md" />
            </div>
            <Skeleton className="h-8 w-24 rounded-full shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}
