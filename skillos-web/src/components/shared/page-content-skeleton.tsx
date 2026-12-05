import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonScreen } from "./skeleton-screen";

/**
 * Generic content-area placeholder for a route segment's `loading.tsx`: a page heading and a grid
 * of cards. It renders INSIDE the persistent layout, so the sidebar and topbar stay put and only the
 * content area swaps — a click shows this immediately instead of waiting on the server for the
 * next page. Screens with a closer-fitting skeleton (e.g. institute students) keep their own
 * `loading.tsx`, which takes precedence for that segment.
 */
export function PageContentSkeleton({ label = "Loading page" }: { label?: string }) {
  return (
    <SkeletonScreen label={label} className="flex flex-col gap-6 pb-12">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-56 rounded-lg" />
        <Skeleton className="h-4 w-80 max-w-full rounded-md" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-24 rounded-2xl" />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Skeleton className="h-72 rounded-2xl lg:col-span-8" />
        <Skeleton className="h-72 rounded-2xl lg:col-span-4" />
      </div>
    </SkeletonScreen>
  );
}
