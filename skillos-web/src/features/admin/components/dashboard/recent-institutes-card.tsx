"use client";

import { Building2 } from "lucide-react";
import { InitialsAvatar } from "@/components/shared/initials-avatar";
import { StatusPill, type StatusTone } from "@/components/shared/status-pill";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAdminInstitutesSummary } from "@/features/admin-institutes/data/queries";
import { comingSoon } from "@/lib/coming-soon";
import { formatDisplayDate } from "@/lib/date-format";
import type { AdminInstituteStatus } from "@/services/admin-institutes-api";
import { CardQueryState, CARD_LINK_CLASS, DashboardCard } from "./dashboard-card";

const STATUS: Record<AdminInstituteStatus, { tone: StatusTone; label: string }> = {
  Published: { tone: "positive", label: "Published" },
  Approved: { tone: "info", label: "Approved" },
  PendingReview: { tone: "warning", label: "Pending review" },
  Draft: { tone: "neutral", label: "Draft" },
  Rejected: { tone: "destructive", label: "Rejected" },
};

/** The most recently onboarded institutes, newest first — `GET admin/institutes/summary`. */
export function RecentInstitutesCard() {
  const { data, isPending, isError, refetch, isRefetching } = useAdminInstitutesSummary();
  const institutes = data?.recent ?? [];
  const total = data?.total ?? 0;

  return (
    <DashboardCard
      title="Institutes"
      description="Most recently onboarded"
      action={
        total > 0 && (
          // TODO: link to the institutes screen once /admin/institutes is built.
          <button type="button" onClick={() => comingSoon("Institutes")} className={CARD_LINK_CLASS}>
            View all {total.toLocaleString()}
          </button>
        )
      }
      bodyClassName="px-0 pb-0"
    >
      <CardQueryState
        isPending={isPending}
        isError={isError}
        what="institutes"
        onRetry={() => refetch()}
        isRetrying={isRefetching}
        skeletonClassName="mx-6 mb-6 h-64 w-auto"
      >
        {institutes.length === 0 ? (
          <Empty className="mx-6 mb-6 rounded-xl border border-border bg-muted/40 py-8">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Building2 />
              </EmptyMedia>
              <EmptyTitle>No institutes yet</EmptyTitle>
              <EmptyDescription>Onboarded institutes will be listed here.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="pl-6">Institute</TableHead>
                <TableHead className="text-right">Students</TableHead>
                <TableHead className="text-right">Programmes</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-6">Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {institutes.map((institute) => {
                const status = STATUS[institute.status] ?? { tone: "neutral" as const, label: institute.status };
                return (
                  <TableRow key={institute.id}>
                    <TableCell className="py-3 pl-6">
                      <div className="flex items-center gap-3">
                        <InitialsAvatar
                          name={institute.name}
                          className="size-8 rounded-[10px]"
                          textClassName="rounded-[10px] bg-brand-soft text-xs font-bold text-brand"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">{institute.name}</p>
                          {institute.city && <p className="text-xs text-muted-foreground">{institute.city}</p>}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{institute.studentsCount.toLocaleString()}</TableCell>
                    <TableCell className="text-right tabular-nums">{institute.programmesCount.toLocaleString()}</TableCell>
                    <TableCell>
                      <StatusPill tone={status.tone} label={status.label} />
                    </TableCell>
                    <TableCell className="pr-6 text-muted-foreground">{formatDisplayDate(institute.createdAt)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardQueryState>
    </DashboardCard>
  );
}
