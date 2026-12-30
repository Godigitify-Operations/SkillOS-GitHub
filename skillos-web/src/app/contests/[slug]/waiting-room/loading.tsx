import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { Skeleton } from "@/components/ui/skeleton";

export default function WaitingRoomLoading() {
  return (
    <SkeletonScreen label="Loading waiting room" className="min-h-screen bg-[#F8FAFC]">
      <div className="flex h-[84px] w-full items-center justify-between border-b border-[#DEDEDE] bg-[#F6F9FE] px-6 lg:px-12">
        <Skeleton className="h-6 w-40 rounded" />
        <Skeleton className="h-9 w-28 rounded-full" />
      </div>

      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-5 px-4 py-4 sm:px-6 lg:grid-cols-12 lg:px-12 xl:px-[104px]">
        {/* Main countdown card */}
        <div className="flex flex-col items-center justify-center gap-5 rounded-[16px] border border-[#E2E8F0] bg-white p-8 lg:col-span-7">
          <Skeleton className="h-6 w-36 rounded-full" />
          <Skeleton className="h-8 w-72 max-w-full rounded-lg" />
          <Skeleton className="h-4 w-56 rounded" />
          <div className="my-2 flex items-center gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-24 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-11 w-56 rounded-[10px]" />
        </div>

        {/* Checklist & Instructions */}
        <div className="space-y-4 lg:col-span-5">
          <div className="space-y-3 rounded-[16px] border border-[#E2E8F0] bg-white p-5">
            <Skeleton className="h-5 w-40 rounded" />
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-2 py-1">
                <Skeleton className="h-4 w-44 rounded" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
            ))}
          </div>

          <div className="space-y-3 rounded-[16px] border border-[#E2E8F0] bg-white p-5">
            <Skeleton className="h-5 w-36 rounded" />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 py-1">
                <Skeleton className="size-7 shrink-0 rounded-lg" />
                <Skeleton className="h-3.5 w-full max-w-[260px] rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </SkeletonScreen>
  );
}
