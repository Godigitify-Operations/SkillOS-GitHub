"use client";

import { Activity } from "lucide-react";
import { InitialsAvatar } from "@/components/shared/initials-avatar";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { useActivityLogs } from "@/features/activity-logs/data/queries";
import { comingSoon } from "@/lib/coming-soon";
import { formatRelativeTime } from "@/lib/date-format";
import type { ActivityLogItemDto } from "@/services/activity-logs-api";
import { CardQueryState, CARD_LINK_CLASS, DashboardCard } from "./dashboard-card";

const RECENT_PARAMS = { page: 1, pageSize: 6 } as const;

/** `EntityStatusAction` → past-tense verb. Unknown actions fall back to the lower-cased name. */
const VERBS: Record<string, string> = {
  Created: "created",
  Updated: "updated",
  Deleted: "deleted",
  Restored: "restored",
  BulkImported: "bulk-imported",
  BulkUpdated: "bulk-updated",
  BulkDeleted: "bulk-deleted",
  Enabled: "enabled",
  Disabled: "disabled",
  Archived: "archived",
};

/** CLR type names whose product name differs from the class name. */
const ENTITY_LABELS: Record<string, string> = {
  University: "institute",
  Learner: "student",
  CourseDetail: "course",
  InstituteContest: "contest",
  Cohort: "batch",
};

function entityLabel(type: string): string {
  return ENTITY_LABELS[type] ?? type.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
}

function describe(item: ActivityLogItemDto): string {
  const verb = VERBS[item.action] ?? item.action.toLowerCase();
  const name = item.entityName ? ` "${item.entityName}"` : "";
  return `${verb} ${entityLabel(item.entityType)}${name}`;
}

/** The latest activity-log entries — who did what, and when — from `GET activity-logs`. */
export function RecentActivityCard() {
  const { data, isPending, isError, refetch, isRefetching } = useActivityLogs(RECENT_PARAMS);
  const items = data?.items ?? [];

  return (
    <DashboardCard
      title="Recent activity"
      action={
        // TODO: link to the activity log screen once it is built.
        <button type="button" onClick={() => comingSoon("Activity log")} className={CARD_LINK_CLASS}>
          Activity log
        </button>
      }
    >
      <CardQueryState
        isPending={isPending}
        isError={isError}
        what="recent activity"
        onRetry={() => refetch()}
        isRetrying={isRefetching}
        skeletonClassName="h-64"
      >
        {items.length === 0 ? (
          <Empty className="rounded-xl border border-border bg-muted/40 py-8">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Activity />
              </EmptyMedia>
              <EmptyTitle>No activity yet</EmptyTitle>
              <EmptyDescription>Changes to institutes, courses and contests are recorded here.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="flex flex-col divide-y divide-border/60">
            {items.map((item) => (
              <li key={item.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                <InitialsAvatar
                  name={item.actorName}
                  className="size-8"
                  textClassName="bg-brand-soft text-[11px] font-bold text-brand"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] leading-snug text-foreground">
                    <span className="font-semibold">{item.actorName}</span> {describe(item)}
                  </p>
                  <time dateTime={item.occurredAt} className="mt-0.5 block text-xs text-muted-foreground">
                    {formatRelativeTime(item.occurredAt)}
                  </time>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardQueryState>
    </DashboardCard>
  );
}
