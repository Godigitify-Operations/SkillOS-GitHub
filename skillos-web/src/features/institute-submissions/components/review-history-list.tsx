"use client";

import { CheckCheck, History, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  InstituteSubmissionAttemptDto,
  InstituteSubmissionReviewHistoryDto,
} from "@/services/types/institute-submissions";
import { formatUtcDateTime } from "../utils/submission-format";

interface ReviewHistoryListProps {
  history: InstituteSubmissionReviewHistoryDto[];
  attempts: InstituteSubmissionAttemptDto[];
}

export function ReviewHistoryList({ history, attempts }: ReviewHistoryListProps) {
  const attemptNumbers = new Map(attempts.map((a) => [a.attemptId, a.attemptNumber]));

  return (
    <section className="rounded-[18px] border bg-card p-5 shadow-xs">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <History className="size-4 text-brand" />
        Review history
      </div>

      {history.length === 0 ? (
        <p className="mt-3 text-xs text-muted-foreground">
          No grading or return actions have been recorded yet.
        </p>
      ) : (
        <ol className="mt-4 space-y-3">
          {history.map((entry) => {
            const isGraded = entry.action === "Graded";
            const attemptNumber = entry.attemptId ? attemptNumbers.get(entry.attemptId) : undefined;
            return (
              <li key={entry.id} className="rounded-xl border bg-muted/20 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-semibold",
                      isGraded
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "bg-orange-500/10 text-orange-700 dark:text-orange-300",
                    )}
                  >
                    {isGraded ? <CheckCheck className="size-3" /> : <RotateCcw className="size-3" />}
                    {entry.action}
                  </span>
                  <span className="text-muted-foreground">{formatUtcDateTime(entry.reviewedAt)}</span>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
                  <span>{entry.reviewerName ?? "Reviewer"}</span>
                  {attemptNumber != null && <span>· Attempt {attemptNumber}</span>}
                  {entry.score != null && (
                    <span className="font-semibold text-foreground tabular-nums">
                      · {entry.score} / {entry.maxPoints}
                    </span>
                  )}
                  {entry.isLegacyOrigin && (
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">Legacy record</span>
                  )}
                </div>

                {entry.feedbackText && (
                  <p className="mt-2 whitespace-pre-wrap text-foreground/90 leading-relaxed">
                    {entry.feedbackText}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
