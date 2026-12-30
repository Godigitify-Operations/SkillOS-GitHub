import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { Skeleton } from "@/components/ui/skeleton";

export default function ContestDetailsLoading() {
  return (
    <SkeletonScreen label="Loading contest details" className="min-h-screen bg-[#F8FAFC]">
      <div className="flex h-[106px] w-full items-center border-b border-[#DEDEDE] bg-[#F6F9FE] px-6 lg:px-[168px]">
        <div className="flex w-full max-w-[1440px] items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Skeleton className="size-9 rounded-lg" />
            <div className="space-y-1.5">
              <Skeleton className="h-5 w-48 rounded" />
              <Skeleton className="h-3.5 w-32 rounded" />
            </div>
          </div>
          <Skeleton className="h-9 w-28 rounded-full" />
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-6 px-6 py-8 lg:grid-cols-12 lg:px-[168px]">
        <div className="space-y-6 lg:col-span-7">
          {/* Contest Overview Card */}
          <div className="space-y-4 rounded-[16px] border border-[#E2E8F0] bg-white p-6">
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-6 w-28 rounded-full" />
            </div>
            <Skeleton className="h-8 w-4/5 rounded-lg" />
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-4 w-3/4 rounded" />
            <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-16 rounded-xl" />
              ))}
            </div>
          </div>

          {/* Syllabus Card */}
          <div className="space-y-3 rounded-[16px] border border-[#E2E8F0] bg-white p-6">
            <Skeleton className="h-5 w-36 rounded" />
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3.5">
                <Skeleton className="size-9 shrink-0 rounded-lg" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-48 rounded" />
                  <Skeleton className="h-3 w-64 max-w-full rounded" />
                </div>
              </div>
            ))}
          </div>

          {/* Rules Card */}
          <div className="space-y-3 rounded-[16px] border border-[#E2E8F0] bg-white p-6">
            <Skeleton className="h-5 w-32 rounded" />
            <Skeleton className="h-3.5 w-full rounded" />
            <Skeleton className="h-3.5 w-11/12 rounded" />
            <Skeleton className="h-3.5 w-3/4 rounded" />
          </div>
        </div>

        <div className="space-y-6 lg:col-span-5">
          {/* Schedule Card */}
          <div className="flex items-center justify-between gap-4 rounded-[16px] border border-[#E2E8F0] bg-white p-6">
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-24 rounded" />
              <Skeleton className="h-6 w-44 rounded" />
            </div>
            <Skeleton className="size-10 rounded-xl" />
          </div>

          {/* Entry / Instructions Panel */}
          <div className="space-y-5 rounded-[16px] border border-[#E2E8F0] bg-white p-6">
            <Skeleton className="h-6 w-44 rounded" />
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <Skeleton className="h-4 w-28 rounded" />
                  <Skeleton className="h-4 w-24 rounded" />
                </div>
              ))}
            </div>
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-[10px]" />
          </div>
        </div>
      </div>
    </SkeletonScreen>
  );
}
