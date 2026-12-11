import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";

/**
 * Size for the shared `Input` / `Select` / `PasswordInput` on Settings: the design's 42px
 * controls rather than the compact default. Only the size — look and states come from the shared
 * components.
 */
export const CONTROL_SIZE = "h-[42px] rounded-[10px] bg-white px-3 md:text-[13px] read-only:bg-slate-50";

/** Shared Card spacing for Settings sections: the design's roomier 22px padding. */
export const SECTION_CARD = "gap-4 rounded-2xl [--card-spacing:--spacing(5.5)]";

export type SettingsSkeletonVariant =
  | "profile"
  | "security"
  | "learning"
  | "notifications"
  | "privacy"
  | "language";

function FieldSkeleton({ className }: { className?: string }) {
  return (
    <div className={className}>
      <Skeleton className="mb-2 h-3.5 w-24" />
      <Skeleton className="h-[42px] w-full rounded-[10px]" />
    </div>
  );
}

function FooterButtonsSkeleton() {
  return (
    <div className="mt-2 flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
      <Skeleton className="h-10 w-24 rounded-lg" />
      <Skeleton className="h-10 w-32 rounded-lg" />
    </div>
  );
}

/** Structured loading skeleton matching each Settings section's layout. */
export function SettingsSectionSkeleton({
  variant = "profile",
}: {
  variant?: SettingsSkeletonVariant;
}) {
  if (variant === "security") {
    return (
      <SkeletonScreen label="Loading security settings" className="flex flex-col gap-5">
        <Card className={SECTION_CARD}>
          <CardHeader>
            <Skeleton className="h-5 w-36" />
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
              <FieldSkeleton className="sm:col-span-2 sm:max-w-[calc(50%-0.625rem)]" />
              <FieldSkeleton />
              <FieldSkeleton />
            </div>
            <div className="flex items-center gap-2.5 pt-1">
              <Skeleton className="size-4 rounded" />
              <Skeleton className="h-3.5 w-48" />
            </div>
            <FooterButtonsSkeleton />
          </CardContent>
        </Card>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {[1, 2].map((box) => (
            <Card key={box} className={SECTION_CARD}>
              <CardHeader>
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-3.5 w-64" />
              </CardHeader>
              <CardContent className="flex flex-col gap-2.5">
                {[1, 2].map((row) => (
                  <div key={row} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
                    <Skeleton className="size-9 rounded-[10px]" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-3 w-48" />
                    </div>
                    <Skeleton className="h-6 w-20 rounded-full" />
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      </SkeletonScreen>
    );
  }

  if (variant === "learning") {
    return (
      <SkeletonScreen label="Loading learning profile" className="flex flex-col gap-5">
        <Card className={SECTION_CARD}>
          <CardHeader>
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-3.5 w-72" />
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
              <FieldSkeleton />
              <FieldSkeleton />
              <FieldSkeleton />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-[42px] w-full rounded-[10px]" />
            </div>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4].map((chip) => (
                <Skeleton key={chip} className="h-7 w-20 rounded-full" />
              ))}
            </div>
            <Skeleton className="h-16 w-full rounded-xl" />
          </CardContent>
        </Card>
      </SkeletonScreen>
    );
  }

  if (variant === "notifications") {
    return (
      <SkeletonScreen label="Loading notification preferences" className="flex flex-col gap-5">
        <Card className={SECTION_CARD}>
          <CardHeader>
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-3.5 w-80" />
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((row) => (
                <div key={row} className="flex items-center justify-between gap-4 border-b border-slate-100 py-2.5 last:border-b-0">
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-64" />
                  </div>
                  <div className="flex items-center gap-8">
                    <Skeleton className="size-4 rounded" />
                    <Skeleton className="size-4 rounded" />
                    <Skeleton className="h-6 w-12 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
            <FooterButtonsSkeleton />
          </CardContent>
        </Card>
      </SkeletonScreen>
    );
  }

  if (variant === "privacy") {
    return (
      <SkeletonScreen label="Loading privacy settings" className="flex flex-col gap-5">
        <Card className={SECTION_CARD}>
          <CardHeader>
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-3.5 w-72" />
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="flex items-center justify-between gap-4 border-b border-slate-100 py-3 last:border-b-0">
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-3 w-72" />
                </div>
                <Skeleton className="h-6 w-11 rounded-full" />
              </div>
            ))}
          </CardContent>
        </Card>
      </SkeletonScreen>
    );
  }

  if (variant === "language") {
    return (
      <SkeletonScreen label="Loading language settings" className="flex flex-col gap-5">
        <Card className={SECTION_CARD}>
          <CardHeader>
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-3.5 w-64" />
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="flex gap-2.5">
              <Skeleton className="h-9 w-24 rounded-full" />
              <Skeleton className="h-9 w-28 rounded-full" />
            </div>
            <FooterButtonsSkeleton />
          </CardContent>
        </Card>
        <Card className={SECTION_CARD}>
          <CardHeader>
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-3.5 w-80" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-10 w-36 rounded-lg" />
          </CardContent>
        </Card>
      </SkeletonScreen>
    );
  }

  return (
    <SkeletonScreen label="Loading profile settings" className="flex flex-col gap-5">
      <Card className={SECTION_CARD}>
        <CardContent className="flex flex-wrap items-center gap-5">
          <Skeleton className="size-[84px] rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-3.5 w-72 max-w-full" />
            <div className="flex items-center gap-2 pt-1">
              <Skeleton className="size-8 rounded-full" />
              <Skeleton className="size-8 rounded-full" />
            </div>
          </div>
        </CardContent>
      </Card>
      <Card className={SECTION_CARD}>
        <CardHeader>
          <Skeleton className="h-5 w-28" />
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
            <FieldSkeleton />
            <FieldSkeleton />
            <FieldSkeleton />
            <FieldSkeleton />
            <FieldSkeleton />
            <FieldSkeleton />
            <FieldSkeleton className="sm:col-span-2" />
          </div>
          <FooterButtonsSkeleton />
        </CardContent>
      </Card>
    </SkeletonScreen>
  );
}
