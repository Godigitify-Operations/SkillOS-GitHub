"use client";

import type { ReactNode } from "react";
import { QueryErrorState } from "@/components/shared/query-error-state";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface DashboardCardProps {
  title: string;
  description?: string;
  /** A trailing control in the header row: a "View all" link, a range switch. */
  action?: ReactNode;
  className?: string;
  /** Classes for the body wrapper — `px-0 pb-0` lets a table run edge to edge. */
  bodyClassName?: string;
  children: ReactNode;
}

/** The titled white panel every section of the admin dashboard sits in. */
export function DashboardCard({ title, description, action, className, bodyClassName, children }: DashboardCardProps) {
  return (
    <Card className={cn("h-full gap-0 rounded-2xl p-0", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-4">
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold text-foreground">{title}</h2>
          {description && <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      <div className={cn("flex flex-1 flex-col px-6 pb-6", bodyClassName)}>{children}</div>
    </Card>
  );
}

interface CardQueryStateProps {
  isPending: boolean;
  isError: boolean;
  /** What failed to load, as the user would name it: "institutes", "recent activity". */
  what: string;
  onRetry: () => void;
  isRetrying?: boolean;
  /** Height of the loading placeholder, so the card doesn't jump when data lands. */
  skeletonClassName?: string;
  children: ReactNode;
}

/**
 * A card body's three states. Each dashboard card fetches from its own feature's API, so one
 * failing (or one the user lacks the grant for) degrades only that card, never the whole screen.
 */
export function CardQueryState({
  isPending,
  isError,
  what,
  onRetry,
  isRetrying,
  skeletonClassName = "h-48",
  children,
}: CardQueryStateProps) {
  if (isPending) return <Skeleton className={cn("w-full rounded-xl", skeletonClassName)} />;
  if (isError) {
    return <QueryErrorState what={what} onRetry={onRetry} isRetrying={isRetrying} className="border-dashed py-6" />;
  }
  return <>{children}</>;
}

/** The quiet "View all" style link in a card header. */
export const CARD_LINK_CLASS =
  "cursor-pointer text-[13px] font-semibold text-brand underline underline-offset-4 hover:text-brand-hover focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none";
