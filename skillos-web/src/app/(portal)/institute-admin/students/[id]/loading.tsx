import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";

export default function Loading() {
  return (
    <SkeletonScreen label="Loading cohort details" className="flex flex-col gap-5 pt-2">
      <Skeleton className="h-5 w-40 rounded-md" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-72 rounded-lg" />
        <Skeleton className="h-4 w-96 rounded-md" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-32 w-full rounded-[18px]" />
        <Skeleton className="h-32 w-full rounded-[18px]" />
        <Skeleton className="h-32 w-full rounded-[18px]" />
        <Skeleton className="h-32 w-full rounded-[18px]" />
      </div>
      <Skeleton className="h-96 w-full rounded-[18px]" />
    </SkeletonScreen>
  );
}
