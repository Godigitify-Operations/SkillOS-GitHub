import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function SignInSkeleton() {
  return (
    <Card className="w-full max-w-[430px] rounded-[24px] border border-neutral-100 bg-white p-2 shadow-[0_8px_30px_rgba(0,0,0,0.04)] sm:p-4">
      <CardHeader className="pb-3 text-center">
        <Skeleton className="mx-auto h-7 w-24" />
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Social buttons skeleton */}
        <div className="space-y-2">
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
        {/* Divider */}
        <div className="relative my-1 flex items-center justify-center">
          <Skeleton className="h-px w-full" />
          <Skeleton className="absolute h-3 w-4" />
        </div>
        {/* Form fields */}
        <div className="space-y-3.5">
          <div className="space-y-1">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
          <div className="space-y-1">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
          <Skeleton className="mt-2 h-10 w-full rounded-xl" />
        </div>
        {/* Footer links skeleton */}
        <Skeleton className="mx-auto h-4 w-48" />
        <Skeleton className="mx-auto h-3 w-64" />
      </CardContent>
    </Card>
  );
}
