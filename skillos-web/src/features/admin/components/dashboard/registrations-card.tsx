"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useAdminLearnerStats } from "@/features/admin-learners/data/queries";
import { cn } from "@/lib/utils";
import type { AdminLearnerRegistrationPointDto } from "@/services/admin-learners-api";
import { CardQueryState, DashboardCard } from "./dashboard-card";

const RANGE_OPTIONS = [
  { value: "12", label: "12M" },
  { value: "6", label: "6M" },
];

/**
 * Rounds the axis top up so its four gridlines land on whole, readable numbers. Steps are 1, 2 or 5
 * times a power of ten and never below 1 — registrations are counts, so no "2.5 students" tick.
 */
function axisCeiling(max: number): number {
  const minStep = Math.max(1, max / 4);
  const magnitude = 10 ** Math.floor(Math.log10(minStep));
  const step = [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= minStep) ?? magnitude * 10;
  return step * 4;
}

function RegistrationBars({ points, range }: { points: AdminLearnerRegistrationPointDto[]; range: string }) {
  const ceiling = axisCeiling(Math.max(0, ...points.map((p) => p.count)));
  const ticks = [4, 3, 2, 1, 0].map((i) => (ceiling / 4) * i);
  const total = points.reduce((sum, p) => sum + p.count, 0);

  return (
    <figure className="m-0 flex h-[220px] gap-3">
      <figcaption className="sr-only">
        {`${total.toLocaleString()} new students in the last ${range} months: ${points
          .map((p) => `${p.label} ${p.count}`)
          .join(", ")}`}
      </figcaption>
      <div aria-hidden="true" className="flex w-8 flex-col justify-between pb-6 text-right text-[11px] text-muted-foreground">
        {ticks.map((t) => (
          <span key={t}>{t.toLocaleString()}</span>
        ))}
      </div>
      <div className="flex flex-1 flex-col gap-2">
        <TooltipProvider delay={0}>
          <div className="flex flex-1 items-end gap-2 border-b border-border bg-[linear-gradient(var(--color-border)_1px,transparent_1px)] bg-size-[100%_25%] sm:gap-2.5">
            {points.map((p, i) => {
              const heightPct = (p.count / ceiling) * 100;
              const isLast = i === points.length - 1;
              const studentLabel = p.count === 1 ? "student" : "students";

              return (
                <div key={`${p.year}-${p.month}`} className="group flex h-full flex-1 items-end">
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <button
                          type="button"
                          aria-label={`${p.label} ${p.year}: ${p.count} ${studentLabel}`}
                          className={cn(
                            "w-full rounded-t-md transition-opacity duration-150 group-hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2",
                            p.count > 0 ? (isLast ? "bg-brand" : "bg-brand-soft-50") : "h-4 bg-transparent",
                          )}
                          style={p.count > 0 ? { height: `${heightPct}%` } : undefined}
                        />
                      }
                    />
                    <TooltipContent side="top" sideOffset={6} className="rounded-lg px-3 py-1.5">
                      <span className="font-semibold">
                        {p.label} {p.year}:
                      </span>
                      <span className="tabular-nums">
                        {p.count.toLocaleString()} {studentLabel}
                      </span>
                    </TooltipContent>
                  </Tooltip>
                </div>
              );
            })}
          </div>
        </TooltipProvider>
        <div className="flex gap-2 text-[11px] text-muted-foreground sm:gap-2.5">
          {points.map((p) => (
            <span key={`${p.year}-${p.month}`} className="flex-1 text-center">
              {p.label}
            </span>
          ))}
        </div>
      </div>
    </figure>
  );
}

/** New student accounts per month, from `GET admin/learners/stats`; the current month is full brand blue. */
export function RegistrationsCard() {
  const [range, setRange] = useState("12");
  const { data, isPending, isError, refetch, isRefetching } = useAdminLearnerStats();

  return (
    <DashboardCard
      title="Student registrations"
      description={`New accounts per month, last ${range} months`}
      action={
        <SegmentedControl
          size="sm"
          options={RANGE_OPTIONS}
          value={range}
          onChange={setRange}
          aria-label="Registration range"
        />
      }
    >
      <CardQueryState
        isPending={isPending}
        isError={isError}
        what="student registrations"
        onRetry={() => refetch()}
        isRetrying={isRefetching}
        skeletonClassName="h-[220px]"
      >
        {data && <RegistrationBars points={data.registrations.slice(-Number(range))} range={range} />}
      </CardQueryState>
    </DashboardCard>
  );
}
