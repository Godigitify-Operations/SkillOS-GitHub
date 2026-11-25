"use client";

import { useState } from "react";
import { Check, Copy, Mail, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { StudentInvitationDto } from "@/services/institute-students-api";

interface Props {
  dispatchedInvites: StudentInvitationDto[];
  onInviteMore: () => void;
  onDone: () => void;
}

export function StepInvitationsDispatched({
  dispatchedInvites,
  onInviteMore,
  onDone,
}: Props) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyToClipboard = (id: string, url: string) => {
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const alreadyEnrolledCount = dispatchedInvites.filter(
    (i) => i.status.toLowerCase() === "already enrolled"
  ).length;
  const newInvitesCount = dispatchedInvites.length - alreadyEnrolledCount;
  const allAlreadyEnrolled =
    dispatchedInvites.length > 0 && alreadyEnrolledCount === dispatchedInvites.length;

  return (
    <div className="flex flex-col gap-6">
      {/* Dispatched Celebration Banner */}
      <div className="flex flex-col items-center gap-2.5 text-center">
        <div
          className={`flex size-14 items-center justify-center rounded-2xl border shadow-xs ${
            allAlreadyEnrolled
              ? "bg-blue-50 text-blue-600 border-blue-200/80"
              : "bg-amber-50 text-amber-500 border-amber-200/80"
          }`}
        >
          {allAlreadyEnrolled ? (
            <UserCheck className="size-7" />
          ) : (
            <Mail className="size-7" />
          )}
        </div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          {allAlreadyEnrolled
            ? "Students Already Enrolled!"
            : newInvitesCount > 0 && alreadyEnrolledCount > 0
            ? `${newInvitesCount} Invitation${newInvitesCount !== 1 ? "s" : ""} Dispatched`
            : "Invitations Dispatched!"}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 max-w-sm">
          {allAlreadyEnrolled
            ? "The student(s) specified already have an active enrolled account in your institution."
            : alreadyEnrolledCount > 0
            ? `Activation emails sent for ${newInvitesCount} new student${
                newInvitesCount !== 1 ? "s" : ""
              } (${alreadyEnrolledCount} already enrolled).`
            : "Activation emails have been sent with personalized onboarding links."}
        </p>
      </div>

      {/* Dispatched Links Section */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between text-xs font-bold tracking-wider text-slate-400 uppercase">
          <span>Student Records ({dispatchedInvites.length})</span>
          {alreadyEnrolledCount > 0 && (
            <span className="text-blue-600 font-semibold lowercase">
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

            return (
              <div
                key={invite.id}
                className="flex items-center justify-between rounded-xl border border-slate-200/90 bg-white p-3 shadow-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700 border border-slate-200">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                        {invite.email}
                      </span>
                      {isAlreadyEnrolled ? (
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 border border-blue-200 shrink-0">
                          Already Enrolled
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-200 shrink-0">
                          Email Sent
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono truncate max-w-[200px] sm:max-w-[280px]">
                      {isAlreadyEnrolled
                        ? invite.message || `Active student in ${invite.batchName || "institution"}`
                        : invite.activationUrl}
                    </span>
                  </div>
                </div>

                {isAlreadyEnrolled ? (
                  <span className="rounded-lg bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-500 border border-slate-100 shrink-0">
                    Account Active
                  </span>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(invite.id, invite.activationUrl)}
                    className="rounded-lg border-slate-200 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
                  >
                    {isCopied ? (
                      <div className="flex items-center gap-1 text-emerald-600 font-semibold">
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
      <div className="mt-2 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onInviteMore}
          className="rounded-xl border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        >
          Invite More Students
        </Button>
        <Button
          type="button"
          onClick={onDone}
          className="rounded-xl bg-brand px-6 text-white shadow-xs hover:bg-brand/90 cursor-pointer"
        >
          Done &amp; View Student Roster
        </Button>
      </div>
    </div>
  );
}
