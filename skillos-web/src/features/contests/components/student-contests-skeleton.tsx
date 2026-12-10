import { Skeleton } from "@/components/ui/skeleton";

export function ContestCardsGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 gap-x-4 gap-y-6 md:grid-cols-2 xl:grid-cols-3"
      aria-busy="true"
    >
      {Array.from({ length: count }, (_, idx) => (
        <div
          key={idx}
          className="flex min-h-[213px] flex-col justify-between rounded-[16px] border border-[#E2E8F0] bg-white p-[21px] shadow-[0px_2px_10px_0px_rgba(15,23,42,0.04)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <Skeleton className="h-[23px] w-20 rounded-full" />
              <Skeleton className="mt-2.5 h-5 w-2/3" />
              <Skeleton className="mt-2 h-3.5 w-full" />
              <Skeleton className="mt-1.5 h-3.5 w-4/5" />
            </div>
            <Skeleton className="size-[80px] shrink-0 rounded-xl" />
          </div>

          <div>
            <div className="mt-3 flex items-center gap-3 border-t border-[#E3E3E3]/40 pt-2.5">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-12" />
            </div>
            <div className="mt-3.5 flex items-center gap-3">
              <Skeleton className="h-[32px] w-[149px] rounded-full" />
              {idx === 0 && <Skeleton className="h-[32px] w-[149px] rounded-full" />}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function StudentContestsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading contests">
      {/* Header */}
      <div className="space-y-2">
        <Skeleton className="h-9 w-36" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>

      {/* Hero Performance Banner */}
      <Skeleton className="h-[278px] w-full rounded-[20px]" />

      {/* Tabs */}
      <div className="flex flex-wrap gap-9 border-b border-[#E2E8F0] pb-3">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-5 w-36" />
      </div>

      {/* Filter bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <Skeleton className="h-[40px] flex-1 rounded-full" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:flex lg:items-center">
          <Skeleton className="h-[40px] w-full rounded-full lg:w-[120px]" />
          <Skeleton className="h-[40px] w-full rounded-full lg:w-[130px]" />
          <Skeleton className="h-[40px] w-full rounded-full lg:w-[120px]" />
        </div>
      </div>

      {/* Cards Grid */}
      <ContestCardsGridSkeleton count={6} />

      {/* Analytics & Recent Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Skeleton className="h-[380px] rounded-[16px] lg:col-span-6" />
        <Skeleton className="h-[380px] rounded-[16px] lg:col-span-6" />
      </div>
    </div>
  );
}
