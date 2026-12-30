import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { Skeleton } from "@/components/ui/skeleton";

export default function ContestScoreLoading() {
  return (
    <SkeletonScreen label="Loading assessment score" className="min-h-screen bg-[#F8FAFC]">
      <div className="flex h-[84px] w-full items-center justify-between border-b border-[#DEDEDE] bg-[#F6F9FE] px-6 lg:px-12">
        <Skeleton className="h-6 w-40 rounded" />
        <Skeleton className="h-9 w-28 rounded-full" />
      </div>

      <div className="flex min-h-[calc(100vh-84px)] items-center justify-center p-4 py-6">
        <div className="flex w-full max-w-[768px] flex-col items-center rounded-[20px] border border-[#E2E8F0] bg-white p-6 shadow-[0px_12px_40px_-8px_rgba(15,23,42,0.08)] lg:p-7">
          <Skeleton className="h-9 w-64 rounded-lg" />
          <Skeleton className="mt-2 h-4 w-96 max-w-full rounded" />

          {/* Score Banner */}
          <div className="mt-4 flex w-full flex-col items-center gap-3 rounded-[16px] border border-[#E2E8F0] bg-[#E8EAFF]/60 p-5">
            <Skeleton className="h-6 w-56 rounded-full bg-white/80" />
            <Skeleton className="h-10 w-40 rounded-lg bg-white/80" />
            <Skeleton className="h-7 w-32 rounded-full bg-white/80" />
          </div>

          {/* Candidate Submission Receipt */}
          <div className="mt-4 w-full rounded-[16px] border border-[#E2E8F0] bg-white p-4">
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2.5">
              <Skeleton className="size-4 rounded" />
              <Skeleton className="h-4 w-52 rounded" />
            </div>
            <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 border-b border-[#E2E8F0] py-3">
                  <Skeleton className="size-4 shrink-0 rounded" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3 w-20 rounded" />
                    <Skeleton className="h-4 w-32 rounded" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
            <Skeleton className="h-11 w-44 rounded-[10px]" />
            <Skeleton className="h-11 w-44 rounded-[10px]" />
          </div>
        </div>
      </div>
    </SkeletonScreen>
  );
}
