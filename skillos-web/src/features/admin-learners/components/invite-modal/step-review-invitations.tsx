"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Loader2, Send, Users } from "lucide-react";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import type {
  InstituteStudentTableRowDto,
  StudentInviteItemDto,
} from "@/services/institute-students-api";

interface Props {
  students: StudentInviteItemDto[];
  batchName: string;
  isSubmitting: boolean;
  onSubmit: () => void;
  onBack: () => void;
  existingStudents?: InstituteStudentTableRowDto[];
}

export function StepReviewInvitations({
  students,
  batchName,
  isSubmitting,
  onSubmit,
  onBack,
  existingStudents = [],
}: Props) {
  const emails = useMemo(
    () => students.map((s) => s.email.trim().toLowerCase()).filter(Boolean),
    [students],
  );
  const emailsKey = emails.join(",");

  const [checkResult, setCheckResult] = useState<{
    key: string;
    foundEmails: Set<string>;
  } | null>(null);

  useEffect(() => {
    if (emails.length === 0) return;

    let cancelled = false;
    api.cohorts
      .checkLearners(emails)
      .then((res) => {
        if (cancelled) return;
        const matched = new Set(
          (res.data ?? []).filter((r) => r.found).map((r) => r.email.toLowerCase()),
        );
        setCheckResult({ key: emailsKey, foundEmails: matched });
      })
      .catch(() => {
        // Ignore transient lookup errors
        if (!cancelled) {
          setCheckResult({ key: emailsKey, foundEmails: new Set() });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [emails, emailsKey]);

  const isChecking = emails.length > 0 && checkResult?.key !== emailsKey;
  const foundCount =
    checkResult?.key === emailsKey
      ? students.filter((s) =>
          checkResult.foundEmails.has(s.email.trim().toLowerCase()),
        ).length
      : 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-1.5 text-center sm:text-left">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          Review &amp; Send Invitations
        </h2>
        <p className="text-xs sm:text-sm text-slate-500">
          Verify the student details and send activation emails.
        </p>
      </div>

      {/* Summary Count Card */}
      <div className="flex items-center justify-between rounded-xl border border-brand/20 bg-brand-soft/20 p-3 sm:px-4 sm:py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-brand text-white shadow-xs">
            <Users className="size-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-slate-900">
              {isChecking
                ? "Checking learners..."
                : foundCount > 0
                  ? `${foundCount} Student${foundCount !== 1 ? "s" : ""} Found`
                  : "No Student Record Found"}
            </span>
            <span className="text-xs text-slate-500">
              Enrolling into: <strong className="text-slate-700">{batchName}</strong>
            </span>
          </div>
        </div>
        <div className="text-xs font-semibold text-brand">
          Ready to dispatch
        </div>
      </div>

      {/* Roster Scrollable Cards */}
      <div className="flex max-h-[260px] flex-col gap-2.5 overflow-y-auto pr-1">
        {students.map((student, idx) => {
          const displayName = student.fullName || student.email.split("@")[0];
          const initial = displayName.charAt(0).toUpperCase();

          return (
            <div
              key={idx}
              className="flex items-center justify-between rounded-xl border border-slate-200/90 bg-white p-3 shadow-xs transition-colors hover:bg-slate-50/50"
            >
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700 border border-slate-200">
                  {initial}
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="text-xs sm:text-sm font-semibold text-slate-900">
                      {displayName}
                    </span>
                    {student.rollNumber && (
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 border border-slate-200">
                        {student.rollNumber}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-500">{student.email}</span>
                </div>
              </div>

              {existingStudents.some(
                (e) =>
                  e.email.toLowerCase() === student.email.toLowerCase() &&
                  e.status.toLowerCase() === "enrolled"
              ) ? (
                <div className="flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 border border-blue-200">
                  <span>Already Enrolled</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="size-3.5" />
                  <span>Ready to invite</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer Actions */}
      <div className="mt-2 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          disabled={isSubmitting}
          className="rounded-xl border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        >
          Back
        </Button>
        <Button
          type="button"
          onClick={onSubmit}
          disabled={isSubmitting || students.length === 0}
          className="rounded-xl bg-brand px-6 text-white shadow-xs hover:bg-brand/90 cursor-pointer disabled:opacity-50"
        >
          {isSubmitting ? (
            <div className="flex items-center gap-2">
              <Loader2 className="size-4 animate-spin" />
              <span>Sending Invitations...</span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Send className="size-4" />
              <span>Send Invitations</span>
            </div>
          )}
        </Button>
      </div>
    </div>
  );
}
