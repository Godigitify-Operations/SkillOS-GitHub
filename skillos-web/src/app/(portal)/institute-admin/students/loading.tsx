import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";

export default function Loading() {
  return (
    <SkeletonScreen label="Loading student batches & cohorts" className="flex flex-col gap-5 pt-2">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-8 w-56 rounded-lg sm:h-9 sm:w-64" />
            <Skeleton className="h-5 w-24 rounded-full" />
          </div>
          <Skeleton className="h-4 w-72 rounded-md sm:w-96" />
        </div>
        <Skeleton className="h-10 w-44 rounded-md" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-[132px] rounded-[18px]" />
        <Skeleton className="h-[132px] rounded-[18px]" />
        <Skeleton className="h-[132px] rounded-[18px]" />
        <Skeleton className="h-[132px] rounded-[18px]" />
      </div>

      <Skeleton className="h-96 rounded-[18px]" />
    </SkeletonScreen>
  );
}
