import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface SignInSkeletonProps {
  className?: string;
  variant?: "card" | "plain";
}

/**
 * Skeleton placeholder that precisely matches AuthCard dimensions and spacing.
 * - 'plain': Borderless/transparent card matching /auth sign-in & sign-up forms.
 * - 'card': Outlined rounded card matching /forgot-password & /create-password cards.
 */
export function SignInSkeleton({ className, variant = "plain" }: SignInSkeletonProps) {
  return (
    <Card
      className={cn(
        "w-full transition-[max-width,padding] duration-200 border-0 ring-0 shadow-none bg-transparent px-2 sm:px-4 py-0 max-w-[400px] sm:max-w-[420px]",
        variant === "card" &&
        "rounded-[24px] border border-neutral-200/80 bg-white p-5 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.04)]",
        className
      )}
    >
      <CardHeader className="p-0 pb-4 text-center space-y-2">
        <Skeleton className="mx-auto h-7 w-48 rounded-lg" />
        <Skeleton className="mx-auto h-4 w-64 rounded" />
      </CardHeader>
      <CardContent className="p-0 space-y-3.5">
        {/* Social buttons skeleton */}
        <div className="space-y-2">
          <Skeleton className="h-10 sm:h-10.5 w-full rounded-lg" />
          <Skeleton className="h-10 sm:h-10.5 w-full rounded-lg" />
        </div>
        {/* Divider */}
        <div className="relative my-2 flex items-center justify-center">
          <Skeleton className="h-px w-full" />
          <Skeleton className="absolute h-3 w-6 rounded bg-white" />
        </div>
        {/* Form fields */}
        <div className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-24 rounded" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-20 rounded" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
          <Skeleton className="mt-2 h-11 w-full rounded-lg" />
        </div>
        {/* Footer links skeleton */}
        <div className="pt-2 space-y-2 text-center">
          <Skeleton className="mx-auto h-4 w-40 rounded" />
          <Skeleton className="mx-auto h-3 w-56 rounded" />
        </div>
      </CardContent>
    </Card>
  );
}
