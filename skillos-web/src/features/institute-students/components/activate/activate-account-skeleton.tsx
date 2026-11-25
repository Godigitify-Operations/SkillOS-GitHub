import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";

export function ActivateAccountSkeleton() {
  return (
    <SkeletonScreen
      label="Loading account activation"
      className="w-full max-w-[540px] rounded-[32px] bg-white p-7 sm:p-10 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.08)] border border-slate-100"
    >
      {/* 1. Header Skeleton */}
      <Skeleton className="h-8 w-64 rounded-lg" />

      {/* 2. Student Context Metadata Card Skeleton */}
      <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-[#E0E7FF] bg-[#F8FAFF] p-3.5 sm:px-4 sm:py-3.5">
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <Skeleton className="size-11 shrink-0 rounded-full" />
          <div className="flex flex-col gap-1.5 min-w-0 flex-1">
            <Skeleton className="h-4 w-36 rounded" />
            <Skeleton className="h-3 w-48 rounded" />
          </div>
        </div>
        <Skeleton className="h-8 w-24 shrink-0 rounded-xl" />
      </div>

      {/* 3. Activation Form Skeleton */}
      <div className="mt-7 flex flex-col gap-5">
        {/* Student Name Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-20 rounded" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-20 rounded" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        </div>

        {/* Create Password */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-28 rounded" />
            <Skeleton className="h-4 w-16 rounded" />
          </div>
          <Skeleton className="h-13 w-full rounded-2xl" />
        </div>

        {/* Confirm Password */}
        <div className="space-y-2">
          <Skeleton className="h-4 w-32 rounded" />
          <Skeleton className="h-13 w-full rounded-2xl" />
        </div>

        {/* Criteria List */}
        <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 space-y-2.5">
          <Skeleton className="h-3.5 w-40 rounded" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <Skeleton className="h-3 w-32 rounded" />
            <Skeleton className="h-3 w-32 rounded" />
            <Skeleton className="h-3 w-32 rounded" />
            <Skeleton className="h-3 w-32 rounded" />
          </div>
        </div>

        {/* Submit Button */}
        <Skeleton className="mt-2 h-13 w-full rounded-2xl" />
      </div>
    </SkeletonScreen>
  );
}
