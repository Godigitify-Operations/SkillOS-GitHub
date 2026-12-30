import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { Skeleton } from "@/components/ui/skeleton";

export default function ContestWorkspaceLoading() {
  return (
    <SkeletonScreen label="Loading assessment workspace" className="min-h-screen bg-[#F8FAFC]">
      {/* Top workspace bar */}
      <div className="flex h-[84px] w-full items-center justify-between border-b border-[#DEDEDE] bg-[#F6F9FE] px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Skeleton className="size-8 rounded-lg" />
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-48 rounded" />
            <Skeleton className="h-3 w-32 rounded" />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-24 rounded-full" />
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>
      </div>

      <div className="grid min-h-[calc(100vh-84px)] grid-cols-1 lg:grid-cols-12">
        {/* Left question palette */}
        <div className="space-y-4 border-b border-[#E2E8F0] bg-white p-4 lg:col-span-2 lg:border-r lg:border-b-0">
          <Skeleton className="h-4 w-24 rounded" />
          <div className="grid grid-cols-5 gap-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full rounded-lg" />
            ))}
          </div>
          <div className="space-y-2 border-t border-slate-100 pt-4">
            <Skeleton className="h-3 w-20 rounded" />
            <Skeleton className="h-3 w-24 rounded" />
            <Skeleton className="h-3 w-16 rounded" />
          </div>
        </div>

        {/* Main split: problem statement + code editor */}
        <div className="grid grid-cols-1 gap-4 p-4 lg:col-span-10 lg:grid-cols-2 lg:p-6">
          {/* Problem statement */}
          <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-6 w-52 rounded" />
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-4 w-11/12 rounded" />
            <Skeleton className="h-4 w-4/5 rounded" />
            <Skeleton className="mt-4 h-28 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </div>

          {/* Code editor panel */}
          <div className="flex flex-col overflow-hidden rounded-xl border border-[#1E293B] bg-[#0F1429]">
            <div className="flex h-12 items-center justify-between border-b border-white/10 px-4">
              <Skeleton className="h-7 w-28 rounded-md bg-white/10" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-7 w-16 rounded-md bg-white/10" />
                <Skeleton className="h-7 w-20 rounded-md bg-white/15" />
              </div>
            </div>
            <div className="flex-1 space-y-2.5 p-4">
              {[48, 65, 36, 72, 54, 42, 68, 30, 56, 44].map((w, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="h-3.5 w-5 rounded bg-white/10" />
                  <Skeleton
                    className="h-3.5 rounded bg-white/15"
                    style={{ width: `${w}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="h-32 border-t border-white/10 p-4">
              <Skeleton className="mb-2 h-3.5 w-24 rounded bg-white/15" />
              <Skeleton className="h-16 w-full rounded-lg bg-white/10" />
            </div>
          </div>
        </div>
      </div>
    </SkeletonScreen>
  );
}
