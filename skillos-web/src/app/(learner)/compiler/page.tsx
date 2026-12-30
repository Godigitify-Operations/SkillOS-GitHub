import { Suspense } from "react";
import type { Metadata } from "next";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { Skeleton } from "@/components/ui/skeleton";
import { CompilerScreen } from "@/features/code-studio/components/compiler/compiler-screen";

export const metadata: Metadata = {
  title: "Compiler",
  description: "Online code compiler for quick execution.",
  robots: { index: false, follow: false },
};

function CompilerSkeleton() {
  return (
    <SkeletonScreen
      label="Loading compiler"
      className="flex min-h-[calc(100vh-4rem)] w-full flex-1 flex-col overflow-hidden bg-white lg:flex-row"
    >
      {/* Left: Editor panel */}
      <div className="flex min-w-0 flex-1 flex-col border-b border-slate-200 lg:border-r lg:border-b-0">
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-slate-200 px-3">
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-28 rounded-md" />
            <Skeleton className="h-8 w-20 rounded-md" />
          </div>
          <div className="flex items-center gap-1.5">
            <Skeleton className="size-8 rounded-md" />
            <Skeleton className="size-8 rounded-md" />
            <Skeleton className="size-8 rounded-md" />
          </div>
        </div>
        <div className="flex-1 space-y-2.5 p-4">
          {[42, 68, 55, 24, 72, 48, 60, 32, 52, 28, 64, 38].map((w, idx) => (
            <div key={idx} className="flex items-center gap-4">
              <Skeleton className="h-3.5 w-6 shrink-0 rounded opacity-60" />
              <Skeleton className="h-3.5 rounded" style={{ width: `${w}%` }} />
            </div>
          ))}
        </div>
      </div>

      {/* Right: Output / Terminal panel */}
      <div className="flex w-full shrink-0 flex-col lg:w-[38%]">
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-slate-200 px-3">
          <div className="flex items-center gap-2">
            <Skeleton className="h-7 w-20 rounded-md" />
            <Skeleton className="h-7 w-16 rounded-md" />
          </div>
          <div className="flex items-center gap-1.5">
            <Skeleton className="size-7 rounded-md" />
            <Skeleton className="size-7 rounded-md" />
          </div>
        </div>
        <div className="flex-1 space-y-2.5 p-4">
          <Skeleton className="h-4 w-36 rounded" />
          <Skeleton className="h-3.5 w-64 rounded opacity-70" />
        </div>
        <div className="h-[26%] min-h-[120px] border-t border-slate-200 p-4">
          <Skeleton className="mb-2 h-3.5 w-24 rounded" />
          <Skeleton className="h-16 w-full rounded-lg" />
        </div>
      </div>
    </SkeletonScreen>
  );
}

export default function CompilerPage() {
  return (
    <Suspense fallback={<CompilerSkeleton />}>
      <CompilerScreen />
    </Suspense>
  );
}
