"use client";

import { useState } from "react";
import { Check, Copy, Mail, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { StudentInvitationDto } from "@/services/institute-students-api";

interface Props {
  dispatchedInvites: StudentInvitationDto[];
  batchName?: string;
  /**
   * Members of the batch as they were *before* this submission. Must be a pre-submit snapshot:
   * the invite call adds existing learners to the batch and the parent refetches its members,
   * so the live list would mark every just-added learner as "Already in Batch".
   */
  existingBatchEmails?: string[];
  onInviteMore: () => void;
  onDone: () => void;
}

export function StepInvitationsDispatched({
  dispatchedInvites,
  batchName,
  existingBatchEmails = [],
  onInviteMore,
  onDone,
}: Props) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const existingBatchEmailSet = new Set(
    existingBatchEmails.map((e) => e.trim().toLowerCase()).filter(Boolean)
  );

  const copyToClipboard = (id: string, url: string) => {
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const alreadyEnrolledCount = dispatchedInvites.filter(
    (i) => i.status.toLowerCase() === "already enrolled"
  ).length;
  const alreadyInBatchCount = dispatchedInvites.filter(
    (i) =>
      i.status.toLowerCase() === "already enrolled" &&
      existingBatchEmailSet.has(i.email.trim().toLowerCase())
  ).length;
  const newInvitesCount = dispatchedInvites.length - alreadyEnrolledCount;
  const allAlreadyEnrolled =
    dispatchedInvites.length > 0 && alreadyEnrolledCount === dispatchedInvites.length;
  const allAlreadyInBatch =
    allAlreadyEnrolled && Boolean(batchName) && alreadyInBatchCount === dispatchedInvites.length;

  return (
    <div className="flex flex-col gap-6">
      {/* Dispatched Celebration Banner */}
      <div className="flex flex-col items-center gap-2.5 text-center">
        <div
          className={`flex size-14 items-center justify-center rounded-2xl border shadow-xs ${allAlreadyEnrolled
              ? "bg-blue-50 text-blue-600 border-blue-200/80 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900/50"
              : "bg-amber-50 text-amber-500 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/50"
            }`}
        >
          {allAlreadyEnrolled ? (
            <UserCheck className="size-7" />
          ) : (
            <Mail className="size-7" />
          )}
        </div>
        <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {allAlreadyInBatch
            ? "Already in This Batch"
            : allAlreadyEnrolled
              ? "Students Already Enrolled!"
              : newInvitesCount > 0 && alreadyEnrolledCount > 0
                ? `${newInvitesCount} Invitation${newInvitesCount !== 1 ? "s" : ""} Dispatched`
                : "Invitations Dispatched!"}
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground max-w-sm">
          {allAlreadyInBatch
            ? `The student(s) specified are already enrolled in ${batchName}.`
            : allAlreadyEnrolled
              ? "The student(s) specified already have an active enrolled account on SkillOS."
              : alreadyEnrolledCount > 0
                ? `Activation emails sent for ${newInvitesCount} new student${newInvitesCount !== 1 ? "s" : ""
                } (${alreadyEnrolledCount} already enrolled).`
                : "Activation emails have been sent with personalized onboarding links."}
        </p>
      </div>

      {/* Dispatched Links Section */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between text-xs font-bold tracking-wider text-muted-foreground uppercase">
          <span>Student Records ({dispatchedInvites.length})</span>
          {alreadyEnrolledCount > 0 && (
            <span className="text-blue-600 dark:text-blue-400 font-semibold lowercase">
              {alreadyEnrolledCount} already active
            </span>
          )}
        </div>

        <div className="flex max-h-[240px] flex-col gap-2.5 overflow-y-auto pr-1">
          {dispatchedInvites.map((invite) => {
            const isCopied = copiedId === invite.id;
            const displayName = invite.fullName || invite.email.split("@")[0];
            const isAlreadyEnrolled =
              invite.status.toLowerCase() === "already enrolled";
            const isAlreadyInBatch =
              isAlreadyEnrolled &&
              Boolean(batchName) &&
              existingBatchEmailSet.has(invite.email.trim().toLowerCase());

            return (
              <div
                key={invite.id}
                className="flex items-center justify-between rounded-xl border border-border bg-card p-3 shadow-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold text-foreground border border-border">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs sm:text-sm font-semibold text-foreground truncate">
                        {invite.email}
                      </span>
                      {isAlreadyInBatch ? (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/50 shrink-0">
                          Already in Batch
                        </span>
                      ) : isAlreadyEnrolled ? (
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900/50 shrink-0">
                          Already Enrolled
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/50 shrink-0">
                          Email Sent
                        </span>
                      )}
                    </div>
                    {isAlreadyInBatch ? (
                      <span className="text-[11px] text-muted-foreground leading-relaxed">
                        {displayName} is already enrolled in {batchName}.
                      </span>
                    ) : isAlreadyEnrolled ? (
                      <span className="text-[11px] text-muted-foreground leading-relaxed">
                        {invite.message || `Active student in ${invite.batchName || "General Pool"}`}
                      </span>
                    ) : (
                      <span className="text-[11px] text-muted-foreground font-mono truncate max-w-[200px] sm:max-w-[280px]">
                        {invite.activationUrl}
                      </span>
                    )}
                  </div>
                </div>

                {isAlreadyEnrolled ? (
                  <span className="rounded-lg bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground border border-border shrink-0">
                    Account Active
                  </span>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(invite.id, invite.activationUrl)}
                    className="rounded-lg text-xs cursor-pointer shrink-0"
                  >
                    {isCopied ? (
                      <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                        <Check className="size-3" />
                        <span>Copied!</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <Copy className="size-3" />
                        <span>Copy Link</span>
                      </div>
                    )}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="mt-2 flex items-center justify-between gap-3 border-t border-border pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onInviteMore}
          className="h-10 rounded-full px-6"
        >
          Invite More Students
        </Button>
        <Button
          type="button"
          onClick={onDone}
          className="h-10 rounded-full bg-brand px-6 text-white shadow-xs hover:bg-brand/90 cursor-pointer"
        >
          Done &amp; View Student Roster
        </Button>
      </div>
    </div>
  );
}
