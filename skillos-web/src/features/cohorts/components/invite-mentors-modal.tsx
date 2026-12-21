"use client";

import { useMemo, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  GraduationCap,
  Loader2,
  Mail,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getErrorMessage } from "@/services/errors";
import {
  MentorInviteDispatchStatus,
  type MentorInvitationDto,
} from "@/services/cohorts-api";
import { useCohortDetail } from "../data/queries";
import { useInviteCohortMentorsMutation } from "../data/mutations";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cohortId: string;
  cohortName: string;
  existingMentorEmails?: string[];
  onSuccess?: () => void;
  onViewBatch?: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function InviteMentorsModal({
  open,
  onOpenChange,
  cohortId,
  cohortName,
  existingMentorEmails = [],
  onSuccess,
  onViewBatch,
}: Props) {
  const [step, setStep] = useState<"compose" | "dispatched">("compose");
  const [semesterOverride, setSemesterOverride] = useState<string>("");
  const [emails, setEmails] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [dispatched, setDispatched] = useState<MentorInvitationDto[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: cohortDetail, isLoading: isDetailLoading } = useCohortDetail(
    open ? cohortId : "",
  );
  const resolvedCohortName = cohortDetail?.name ?? cohortName;

  const availableSemesters = useMemo(() => {
    if (!cohortDetail) return [];
    if (cohortDetail.semesters && cohortDetail.semesters.length > 0) {
      return [...new Set(cohortDetail.semesters)].sort((a, b) => a - b);
    }
    return cohortDetail.currentSemester ? [cohortDetail.currentSemester] : [];
  }, [cohortDetail]);

  const selectedSemester =
    availableSemesters.length === 1
      ? String(availableSemesters[0])
      : availableSemesters.includes(Number(semesterOverride))
        ? semesterOverride
        : "";

  const inviteMutation = useInviteCohortMentorsMutation(cohortId);

  const existingEmailSet = useMemo(
    () => new Set(existingMentorEmails.map(normalizeEmail).filter(Boolean)),
    [existingMentorEmails],
  );

  const handleReset = () => {
    setStep("compose");
    setSemesterOverride("");
    setEmails([]);
    setInputValue("");
    setInputError(null);
    setSubmitError(null);
    setDispatched([]);
    setCopiedId(null);
  };

  const handleClose = (isOpen: boolean) => {
    if (!isOpen) {
      handleReset();
    }
    onOpenChange(isOpen);
  };

  const commitTokens = (tokens: string[], remainingDraft = "") => {
    const validToAdd: string[] = [];
    const invalidTokens: string[] = [];

    for (const token of tokens) {
      const normalized = normalizeEmail(token);
      if (!normalized) continue;
      if (EMAIL_REGEX.test(normalized)) {
        validToAdd.push(normalized);
      } else {
        invalidTokens.push(token.trim());
      }
    }

    if (validToAdd.length > 0) {
      setEmails((prev) => Array.from(new Set([...prev, ...validToAdd])));
    }

    if (invalidTokens.length > 0) {
      setInputValue(invalidTokens.join(", "));
      setInputError(
        invalidTokens.length === 1
          ? `"${invalidTokens[0]}" is not a valid email address.`
          : `Invalid email addresses: ${invalidTokens.join(", ")}`,
      );
    } else {
      setInputValue(remainingDraft);
      setInputError(null);
    }
  };

  const processDelimitedInput = (value: string) => {
    const endsWithDelimiter = /[,\s;]$/.test(value);
    const parts = value.split(/[\s,;]+/);
    const completed = endsWithDelimiter ? parts : parts.slice(0, -1);
    const trailing = endsWithDelimiter ? "" : (parts[parts.length - 1] ?? "");
    commitTokens(completed, trailing);
  };

  const handleInputChange = (value: string) => {
    if (/[,\s;]/.test(value)) {
      processDelimitedInput(value);
      return;
    }
    setInputValue(value);
    if (inputError) setInputError(null);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === "Tab" || e.key === ",") {
      if (inputValue.trim()) {
        e.preventDefault();
        commitTokens([inputValue]);
      } else if (e.key === ",") {
        e.preventDefault();
      }
      return;
    }

    if (e.key === "Backspace" && !inputValue && emails.length > 0) {
      setEmails((prev) => prev.slice(0, -1));
      if (inputError) setInputError(null);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text");
    if (/[,\s;]/.test(pasted)) {
      e.preventDefault();
      processDelimitedInput(inputValue ? `${inputValue},${pasted}` : pasted);
    }
  };

  const handleBlur = () => {
    const trimmed = normalizeEmail(inputValue);
    if (trimmed && EMAIL_REGEX.test(trimmed)) {
      commitTokens([trimmed]);
    }
  };

  const removeEmail = (emailToRemove: string) => {
    setEmails((prev) => prev.filter((e) => e !== emailToRemove));
    inputRef.current?.focus();
  };

  const readyEmails = useMemo(() => {
    const draft = normalizeEmail(inputValue);
    if (draft && EMAIL_REGEX.test(draft) && !emails.includes(draft)) {
      return [...emails, draft];
    }
    return emails;
  }, [emails, inputValue]);

  const alreadyAssignedEmails = useMemo(
    () => readyEmails.filter((e) => existingEmailSet.has(e)),
    [readyEmails, existingEmailSet],
  );

  const invitableEmails = useMemo(
    () => readyEmails.filter((e) => !existingEmailSet.has(e)),
    [readyEmails, existingEmailSet],
  );

  const canSubmitSemester =
    !isDetailLoading && (availableSemesters.length === 0 || Boolean(selectedSemester));

  const handleSubmit = async () => {
    if (invitableEmails.length === 0 || !canSubmitSemester || inviteMutation.isPending) return;
    if (invitableEmails.length > 100) {
      setSubmitError("Cannot invite more than 100 mentors at once.");
      return;
    }
    setSubmitError(null);

    try {
      const response = await inviteMutation.mutateAsync({
        emails: invitableEmails,
        semester: selectedSemester ? Number(selectedSemester) : null,
      });
      if (response.data) {
        const anyDispatched = response.data.some(
          (item) =>
            item.dispatchStatus === MentorInviteDispatchStatus.Sent ||
            item.dispatchStatus === MentorInviteDispatchStatus.AddedToBatch,
        );
        const skippedItems = response.data.filter(
          (item) => item.dispatchStatus === MentorInviteDispatchStatus.Skipped,
        );

        if (!anyDispatched && skippedItems.length > 0) {
          setSubmitError(
            skippedItems
              .map((item) => `${item.email}: ${item.message || "Skipped"}`)
              .join(" • "),
          );
          return;
        }

        setDispatched(response.data);
        setStep("dispatched");
        onSuccess?.();
      }
    } catch (err: unknown) {
      setSubmitError(getErrorMessage(err, "Failed to dispatch mentor invitations. Please try again."));
    }
  };

  const copyToClipboard = async (id: string, url: string) => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.error("Failed to copy activation link.");
    }
  };

  const count = invitableEmails.length;
  const mentorNoun = count === 1 ? "mentor" : "mentors";
  const buttonNoun = count === 1 ? "Mentor" : "Mentors";

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="w-full sm:max-w-[560px] max-h-[90vh] overflow-y-auto overflow-x-hidden rounded-3xl p-6 sm:p-8 bg-card text-card-foreground border border-border shadow-2xl">
        <DialogTitle className="sr-only">Invite Mentor</DialogTitle>

        {step === "compose" ? (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col items-center gap-1.5 text-center">
              <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Invite Mentor
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Add all the mentors required for {resolvedCohortName || "the batch"}
                {selectedSemester ? ` (Sem ${selectedSemester})` : ""}
              </p>
            </div>

            {/* Target Batch & Semester Selector */}
            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-muted/20 p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <GraduationCap className="size-4 text-brand" />
                <span>Target Batch:</span>
                <span className="font-semibold text-foreground">{resolvedCohortName}</span>
              </div>

              <div className="flex flex-col gap-2">
                <Label className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Semester {availableSemesters.length > 0 && <span className="text-rose-500">*</span>}
                </Label>
                {isDetailLoading ? (
                  <Skeleton className="h-11 w-full rounded-xl" />
                ) : (
                  <Select
                    value={selectedSemester}
                    onValueChange={(val) => setSemesterOverride(val || "")}
                    disabled={availableSemesters.length === 0}
                  >
                    <SelectTrigger className="h-11 w-full rounded-xl border-border bg-background text-xs sm:text-sm font-medium shadow-xs focus:ring-2 focus:ring-brand">
                      <SelectValue
                        placeholder={
                          availableSemesters.length === 0
                            ? "No semesters configured"
                            : "Select semester"
                        }
                      >
                        <span className={selectedSemester ? "text-foreground" : "text-muted-foreground font-normal"}>
                          {selectedSemester
                            ? `Semester ${selectedSemester}`
                            : availableSemesters.length === 0
                              ? "No semesters configured"
                              : "Select semester"}
                        </span>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-border">
                      {availableSemesters.map((sem) => (
                        <SelectItem key={sem} value={String(sem)} className="py-2.5 text-xs sm:text-sm">
                          Semester {sem}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>

            {/* Multi-email input box */}
            <div className="flex flex-col gap-2">
              <div
                onClick={() => inputRef.current?.focus()}
                className="flex min-h-[140px] flex-wrap content-start gap-2 rounded-2xl border-2 border-brand/60 bg-background p-3.5 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15 transition-all cursor-text"
              >
                {emails.map((email) => (
                  <span
                    key={email}
                    className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-2.5 py-1 text-xs font-medium text-brand"
                  >
                    <span>{email}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeEmail(email);
                      }}
                      className="rounded-full p-0.5 hover:bg-brand/20 transition-colors cursor-pointer"
                      aria-label={`Remove ${email}`}
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}

                <input
                  ref={inputRef}
                  type="text"
                  aria-label="Mentor email addresses"
                  value={inputValue}
                  onChange={(e) => handleInputChange(e.target.value)}
                  onKeyDown={handleKeyDown}
                  onPaste={handlePaste}
                  onBlur={handleBlur}
                  placeholder={emails.length === 0 ? "Enter mentor emails (e.g. john@university.edu, alex@university.edu)..." : "Add another email..."}
                  className="min-w-[180px] flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                />
              </div>

              {inputError && (
                <div className="flex items-center gap-1.5 text-xs text-destructive">
                  <AlertCircle className="size-3.5 shrink-0" />
                  <span>{inputError}</span>
                </div>
              )}

              {alreadyAssignedEmails.length > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                  <AlertCircle className="size-3.5 shrink-0" />
                  <span>
                    Already in this batch (skipped): {alreadyAssignedEmails.join(", ")}
                  </span>
                </div>
              )}

              {submitError && (
                <div className="flex items-center gap-1.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  <AlertCircle className="size-3.5 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Ready count pill */}
              <div className="flex justify-end">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <CheckCircle2 className="size-3.5" />
                  {count} {mentorNoun} ready to invite
                </span>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleClose(false)}
                disabled={inviteMutation.isPending}
                className="rounded-full px-6"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={count === 0 || !canSubmitSemester || inviteMutation.isPending}
                className="rounded-full bg-brand px-7 text-white hover:bg-brand/90"
              >
                {inviteMutation.isPending && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                Invite {count > 0 ? `${count} ` : ""}
                {buttonNoun}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex w-full min-w-0 flex-col gap-6">
            {/* Dispatched banner */}
            <div className="flex flex-col items-center gap-2.5 text-center">
              <div className="flex size-14 items-center justify-center rounded-2xl border border-amber-200/80 bg-amber-50 text-amber-500 shadow-xs dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-400">
                <Mail className="size-7" />
              </div>
              <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Invitations Dispatched!
              </h2>
              <p className="max-w-sm text-xs sm:text-sm text-muted-foreground">
                Activation emails have been sent with personalized onboarding links.
              </p>
            </div>

            {/* Links list */}
            <div className="flex w-full min-w-0 flex-col gap-2.5">
              <div className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
                Mentors Invitation Links ({dispatched.length})
              </div>

              <div className="flex max-h-[240px] w-full min-w-0 flex-col gap-2.5 overflow-y-auto overflow-x-hidden pr-1">
                {dispatched.map((invite) => {
                  const isCopied = copiedId === invite.id;
                  let badgeLabel = invite.status;
                  let badgeClass = "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300";

                  switch (invite.dispatchStatus) {
                    case MentorInviteDispatchStatus.Sent:
                      badgeLabel = "Email Sent";
                      badgeClass = "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300";
                      break;
                    case MentorInviteDispatchStatus.AddedToBatch:
                      badgeLabel = "Added to Batch";
                      badgeClass = "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300";
                      break;
                    case MentorInviteDispatchStatus.AlreadyMentor:
                      badgeLabel = "Already Mentor";
                      badgeClass = "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300";
                      break;
                    case MentorInviteDispatchStatus.Skipped:
                      badgeLabel = "Skipped";
                      badgeClass = "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300";
                      break;
                  }

                  return (
                    <div
                      key={invite.id}
                      className="flex w-full min-w-0 items-center justify-between gap-3 overflow-hidden rounded-xl border border-border bg-muted/30 p-3"
                    >
                      <div className="flex flex-1 items-center gap-3 min-w-0">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
                          <User className="size-4" />
                        </div>
                        <div className="flex flex-1 flex-col min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="truncate text-sm font-semibold text-foreground">
                              {invite.email}
                            </span>
                            <span
                              className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${badgeClass}`}
                            >
                              {badgeLabel}
                            </span>
                          </div>
                          {invite.activationUrl ? (
                            <span className="block w-full truncate text-xs text-muted-foreground">
                              {invite.activationUrl}
                            </span>
                          ) : (
                            invite.message && (
                              <span className="block w-full truncate text-xs text-muted-foreground">
                                {invite.message}
                              </span>
                            )
                          )}
                        </div>
                      </div>

                      {invite.activationUrl && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => copyToClipboard(invite.id, invite.activationUrl)}
                          className="shrink-0 rounded-lg gap-1.5 text-xs"
                        >
                          {isCopied ? (
                            <>
                              <Check className="size-3.5 text-emerald-600" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="size-3.5" />
                              Copy Link
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  handleReset();
                }}
                className="rounded-full px-5"
              >
                Invite More Mentors
              </Button>
              <Button
                type="button"
                onClick={() => {
                  handleClose(false);
                  onViewBatch?.();
                }}
                className="rounded-full bg-brand px-7 text-white hover:bg-brand/90"
              >
                View Batch
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
