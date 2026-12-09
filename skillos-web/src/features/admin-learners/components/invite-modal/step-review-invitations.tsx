"use client";

import { useMemo } from "react";
import { CheckCircle2, Loader2, Send, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCheckAdminLearnersByEmail } from "@/features/admin-learners/data/queries";
import { useCheckLearnersByEmail } from "@/features/cohorts/data/queries";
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
  existingBatchEmails?: string[];
  /**
   * Set by the SuperAdmin wizard: the university being invited into. The console has no tenant,
   * so the check goes to the admin endpoint scoped by this id; without it the institute-scoped
   * cohorts endpoint is used.
   */
  universityId?: string;
}

export function StepReviewInvitations({
  students,
  batchName,
  isSubmitting,
  onSubmit,
  onBack,
  existingStudents = [],
  existingBatchEmails = [],
  universityId,
}: Props) {
  const existingBatchEmailSet = useMemo(
    () => new Set(existingBatchEmails.map((e) => e.trim().toLowerCase()).filter(Boolean)),
    [existingBatchEmails],
  );
  const emails = useMemo(
    () => students.map((s) => s.email.trim().toLowerCase()).filter(Boolean),
    [students],
  );

  const instituteCheck = useCheckLearnersByEmail(universityId ? [] : emails);
  const adminCheck = useCheckAdminLearnersByEmail(universityId, universityId ? emails : []);
  const {
    data: checkResults,
    isLoading: isChecking,
    isError: isCheckFailed,
  } = universityId ? adminCheck : instituteCheck;

  const foundEmails = useMemo(
    () =>
      new Set(
        (checkResults ?? []).filter((r) => r.found).map((r) => r.email.toLowerCase()),
      ),
    [checkResults],
  );

  const foundCount =
    emails.length > 0 && !isChecking
      ? students.filter((s) => foundEmails.has(s.email.trim().toLowerCase())).length
      : 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-1.5 text-center sm:text-left">
        <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Review &amp; Send Invitations
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Verify the student details and send activation emails.
        </p>
      </div>

      {/* Summary Count Card */}
      <div className="flex items-center justify-between rounded-xl border border-brand/20 bg-brand/10 p-3 sm:px-4 sm:py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-brand text-white shadow-xs">
            <Users className="size-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-foreground">
              {students.length} Student{students.length !== 1 ? "s" : ""}
            </span>
            <span className="text-xs text-muted-foreground">
              {isChecking
                ? "Checking learners..."
                : isCheckFailed
                  ? `${students.length} student${students.length !== 1 ? "s" : ""} (couldn't check existing registrations) · `
                  : `${foundCount} already registered, ${students.length - foundCount} new invitation${students.length - foundCount !== 1 ? "s" : ""} · `}
              {!isChecking && (
                <>
                  Enrolling into: <strong className="text-foreground">{batchName}</strong>
                </>
              )}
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
              className="flex items-center justify-between rounded-xl border border-border bg-card p-3 shadow-xs transition-colors hover:bg-muted/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold text-foreground border border-border">
                  {initial}
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="text-xs sm:text-sm font-semibold text-foreground">
                      {displayName}
                    </span>
                    {student.rollNumber && (
                      <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground border border-border">
                        {student.rollNumber}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-muted-foreground">{student.email}</span>
                </div>
              </div>

              {existingBatchEmailSet.has(student.email.trim().toLowerCase()) ? (
                <div className="flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/50">
                  <span>Already in Batch</span>
                </div>
              ) : existingStudents.some(
                (e) =>
                  e.email.toLowerCase() === student.email.toLowerCase() &&
                  e.status.toLowerCase() === "enrolled"
              ) ? (
                <div className="flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900/50">
                  <span>Already Enrolled</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/50">
                  <CheckCircle2 className="size-3.5" />
                  <span>Ready to invite</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer Actions */}
      <div className="mt-2 flex items-center justify-between gap-3 border-t border-border pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          disabled={isSubmitting}
          className="h-10 rounded-full px-6"
        >
          Back
        </Button>
        <Button
          type="button"
          onClick={onSubmit}
          disabled={isSubmitting || students.length === 0}
          className="h-10 rounded-full bg-brand px-6 text-white shadow-xs hover:bg-brand/90 cursor-pointer disabled:opacity-50"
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
