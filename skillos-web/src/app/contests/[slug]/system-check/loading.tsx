import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { Skeleton } from "@/components/ui/skeleton";

export default function SystemCheckLoading() {
  return (
    <SkeletonScreen label="Loading system check" className="min-h-screen bg-[#F8FAFC]">
      <div className="flex h-[84px] w-full items-center justify-between border-b border-[#DEDEDE] bg-[#F6F9FE] px-6 lg:px-12">
        <Skeleton className="h-6 w-40 rounded" />
        <Skeleton className="h-9 w-28 rounded-full" />
      </div>

      <div className="mx-auto flex w-full max-w-[1024px] flex-col items-center px-4 py-8">
        <div className="mb-6 flex flex-col items-center gap-2">
          <Skeleton className="h-8 w-64 rounded-lg" />
          <Skeleton className="h-4 w-80 max-w-full rounded" />
        </div>

        <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Check rows card */}
          <div className="space-y-3 rounded-[16px] border border-[#E2E8F0] bg-white p-6">
            <Skeleton className="mb-4 h-5 w-44 rounded" />
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-3.5 py-3"
              >
                <div className="flex items-center gap-3">
                  <Skeleton className="size-8 shrink-0 rounded-lg" />
                  <Skeleton className="h-4 w-40 rounded" />
                </div>
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
            ))}
          </div>

          {/* Camera / Action panel */}
          <div className="flex flex-col justify-between gap-4 rounded-[16px] border border-[#E2E8F0] bg-white p-6">
            <div className="space-y-3">
              <Skeleton className="h-5 w-36 rounded" />
              <Skeleton className="h-56 w-full rounded-xl" />
              <Skeleton className="h-4 w-3/4 rounded" />
            </div>
            <div className="flex gap-3">
              <Skeleton className="h-11 flex-1 rounded-[10px]" />
              <Skeleton className="h-11 flex-1 rounded-[10px]" />
            </div>
          </div>
        </div>
      </div>
    </SkeletonScreen>
  );
}
