"use client";

import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { cn } from "@/lib/utils";

interface QueryErrorStateProps {
  /** What failed to load, as the user would name it: "your submissions", "this item". */
  what: string;
  description?: string;
  onRetry?: () => void;
  isRetrying?: boolean;
  className?: string;
}

/**
 * The block a screen shows when its data failed to load: says what, and offers a retry.
 * Use it instead of a page-local "We couldn't load…" card, so every failure reads the same.
 */
export function QueryErrorState({ what, description, onRetry, isRetrying, className }: QueryErrorStateProps) {
  return (
    <Empty className={cn("rounded-2xl border border-border bg-card", className)}>
      <EmptyHeader>
        <EmptyTitle>We couldn&apos;t load {what}</EmptyTitle>
        <EmptyDescription>{description ?? "Check your connection and try again."}</EmptyDescription>
      </EmptyHeader>
      {onRetry && (
        <EmptyContent>
          <Button size="lg" onClick={onRetry} disabled={isRetrying}>
            {isRetrying ? "Retrying…" : "Try again"}
          </Button>
        </EmptyContent>
      )}
    </Empty>
  );
}
