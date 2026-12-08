"use client";

import { BookOpen, Calendar, CheckCircle2, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { CohortDetailDto } from "@/services/cohorts-api";
import { usePublicCohortBySlug } from "../data/queries";
import { CohortStatusBadge, deliveryModeLabel } from "./cohort-badges";

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export function PublicCohortPage({
  slug,
  initialCohort,
}: {
  slug: string;
  initialCohort?: CohortDetailDto | null;
}) {
  const { data: queryCohort, isLoading, isError } = usePublicCohortBySlug(slug, initialCohort);
  const cohort = queryCohort ?? initialCohort ?? undefined;

  if (isLoading && !cohort) {
    return (
      <div className="max-w-4xl mx-auto p-6 sm:p-10 flex flex-col gap-6">
        <Skeleton className="h-12 w-2/3 rounded-xl" />
        <Skeleton className="h-56 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !cohort) {
    return (
      <div className="max-w-3xl mx-auto p-10 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Cohort Not Found</h1>
        <p className="mt-2 text-sm text-slate-500">This public cohort does not exist or is no longer available.</p>
      </div>
    );
  }

  const isOpen = cohort.enrollmentState === "Open";
  const isFree = !cohort.price || cohort.price === 0;
  const priceLabel = isFree ? "Free" : `${cohort.currency ?? "INR"} ${cohort.price}`;

  return (
    <div className="max-w-4xl mx-auto p-6 sm:p-10 flex flex-col gap-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <CohortStatusBadge status={cohort.status} />
          <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-semibold text-slate-700">
            {deliveryModeLabel(cohort.deliveryMode)}
          </span>
          <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-700">
            {cohort.enrollmentState}
          </span>
        </div>

        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">{cohort.name}</h1>
          {cohort.description && (
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">{cohort.description}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 border-y border-slate-100 py-5">
          <div className="flex items-start gap-2.5">
            <BookOpen className="size-4 text-brand mt-0.5" />
            <div>
              <div className="text-xs text-slate-500">Course</div>
              <div className="text-sm font-semibold text-slate-900">{cohort.courseName || "—"}</div>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Calendar className="size-4 text-brand mt-0.5" />
            <div>
              <div className="text-xs text-slate-500">Dates</div>
              <div className="text-sm font-semibold text-slate-900">
                {formatDate(cohort.startDate)} – {formatDate(cohort.endDate)}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Users className="size-4 text-brand mt-0.5" />
            <div>
              <div className="text-xs text-slate-500">Seats Left</div>
              <div className="text-sm font-semibold text-slate-900">
                {cohort.seatsLeft === null || cohort.seatsLeft === undefined
                  ? "Unlimited"
                  : cohort.seatsLeft === 0
                    ? "Full"
                    : `${cohort.seatsLeft} left`}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="size-4 text-brand mt-0.5" />
            <div>
              <div className="text-xs text-slate-500">Instructor</div>
              <div className="text-sm font-semibold text-slate-900">{cohort.leadInstructorName || "TBA"}</div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs font-medium uppercase tracking-wider text-slate-500">Program Fee</div>
            <div className="text-2xl font-bold text-slate-900">{priceLabel}</div>
          </div>

          <Button
            type="button"
            disabled={!isOpen}
            onClick={() => toast.info("Enrollment flow will open here.")}
            className="rounded-xl bg-brand px-8 py-3 text-sm font-semibold text-white hover:bg-brand/90 disabled:opacity-50 cursor-pointer"
          >
            {cohort.enrollmentState === "Full"
              ? "Full"
              : isOpen
                ? isFree
                  ? "Enroll for Free"
                  : "Enroll Now"
                : cohort.enrollmentState}
          </Button>
        </div>
      </div>
    </div>
  );
}
