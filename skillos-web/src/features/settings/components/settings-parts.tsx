import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";

/**
 * Size for the shared `Input` / `NativeSelect` / `PasswordInput` on Settings: the design's 42px
 * controls rather than the compact default. Only the size — look and states come from the shared
 * components.
 */
export const CONTROL_SIZE = "h-[42px] rounded-[10px] bg-white px-3 md:text-[13px] read-only:bg-slate-50";

/** Shared Card spacing for Settings sections: the design's roomier 22px padding. */
export const SECTION_CARD = "gap-4 rounded-2xl [--card-spacing:--spacing(5.5)]";

/** Placeholder while a section's data loads — the shape of a Settings section (two cards). */
export function SettingsSectionSkeleton() {
  return (
    <SkeletonScreen label="Loading settings" className="flex flex-col gap-4">
      <Skeleton className="h-32 rounded-2xl" />
      <Skeleton className="h-64 rounded-2xl" />
    </SkeletonScreen>
  );
}
