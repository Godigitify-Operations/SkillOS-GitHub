import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function SignInSkeleton() {
  return (
    <Card className="w-full max-w-[430px] rounded-[28px] border border-neutral-100 bg-white p-6 shadow-[0_4px_24px_rgba(0,0,0,0.03)] sm:p-8">
      <CardHeader className="p-0 pb-5 text-center">
        <Skeleton className="mx-auto h-7 w-24" />
      </CardHeader>
      <CardContent className="p-0 space-y-4">
        {/* Social buttons skeleton */}
        <div className="space-y-2.5">
          <Skeleton className="h-10 sm:h-10.5 w-full rounded-lg" />
          <Skeleton className="h-10 sm:h-10.5 w-full rounded-lg" />
        </div>
        {/* Divider */}
        <div className="relative my-2 flex items-center justify-center">
          <Skeleton className="h-px w-full" />
          <Skeleton className="absolute h-3 w-4" />
        </div>
        {/* Form fields */}
        <div className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
          <Skeleton className="mt-2 h-11 w-full rounded-lg" />
        </div>
        {/* Footer links skeleton */}
        <Skeleton className="mx-auto h-4 w-48" />
        <Skeleton className="mx-auto h-3 w-64" />
      </CardContent>
    </Card>
  );
}
