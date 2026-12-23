"use client";

import { useState } from "react";
import Link from "next/link";
import { Activity, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useActivityLogs } from "@/features/activity-logs/data/queries";
import { formatDisplayDate } from "@/lib/date-format";
import { INSTITUTE_ADMIN_PATH } from "@/lib/routes";

export default function InstituteActivityPage() {
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const { data, isLoading, isError } = useActivityLogs({ page, pageSize });

  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <div className="flex flex-col gap-5 pb-12 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href={INSTITUTE_ADMIN_PATH}
            className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-brand"
          >
            <ArrowLeft className="size-3.5" />
            Back to Dashboard
          </Link>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Activity Log
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Recent actions across batches, courses, students, and contests.
          </p>
        </div>
      </div>

      <Card className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
        {isLoading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            Unable to load activity logs right now.
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-brand-soft text-brand">
              <Activity className="size-5" />
            </div>
            <p className="text-sm font-semibold text-foreground">No activity recorded yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Changes made in your institute portal will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/70">
            {items.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {item.actorName}{" "}
                    <span className="font-normal text-muted-foreground">
                      {item.action.toLowerCase()} {item.entityType}
                    </span>
                    {item.entityName ? ` "${item.entityName}"` : ""}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatDisplayDate(item.occurredAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-border/70 px-5 py-3 text-xs text-muted-foreground">
            <span>
              Page {page} of {totalPages} ({totalCount} total)
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
