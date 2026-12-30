import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { Skeleton } from "@/components/ui/skeleton";

export default function ContestSubmittedLoading() {
  return (
    <SkeletonScreen label="Loading submission confirmation" className="min-h-screen bg-[#F8FAFC]">
      <div className="flex h-[84px] w-full items-center justify-between border-b border-[#DEDEDE] bg-[#F6F9FE] px-6 lg:px-12">
        <Skeleton className="h-6 w-40 rounded" />
        <Skeleton className="h-9 w-28 rounded-full" />
      </div>

      <div className="flex min-h-[calc(100vh-84px)] items-center justify-center p-4 py-6">
        <div className="flex w-full max-w-[869px] flex-col items-center rounded-[26px] border border-[#D8D8D8] bg-white px-6 py-8 shadow-[0px_4px_24px_-4px_rgba(15,23,42,0.06)] lg:py-10">
          <Skeleton className="mb-4 h-52 w-full max-w-[330px] rounded-2xl lg:max-w-[370px]" />
          <Skeleton className="h-9 w-80 max-w-full rounded-lg" />
          <Skeleton className="mt-2 mb-6 h-4 w-56 rounded" />
          <div className="flex w-full max-w-[344px] flex-col gap-4">
            <Skeleton className="h-[46px] w-full rounded-[10px]" />
            <Skeleton className="h-[46px] w-full rounded-[10px]" />
          </div>
        </div>
      </div>
    </SkeletonScreen>
  );
}
