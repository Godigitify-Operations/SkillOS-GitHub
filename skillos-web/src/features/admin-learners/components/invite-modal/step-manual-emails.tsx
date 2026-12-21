"use client";

import { useState, useMemo, useRef, type KeyboardEvent, type ClipboardEvent } from "react";
import { AlertCircle, CheckCircle2, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { StudentInviteItemDto } from "@/services/institute-students-api";

interface Props {
  onSubmit: (students: StudentInviteItemDto[]) => void;
  onBack: () => void;
  isSubmitting?: boolean;
  submitError?: string | null;
  targetLabel?: string;
  subtitle?: string;
  existingBatchEmails?: string[];
}

const EXAMPLE_EMAILS = ["john@university.edu", "alex@university.edu"];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function StepManualEmails({
  onSubmit,
  onBack,
  isSubmitting = false,
  submitError = null,
  targetLabel = "Institution",
  subtitle = "Enroll students directly into the institution general pool or assign to a cohort.",
  existingBatchEmails = [],
}: Props) {
  const [emails, setEmails] = useState<string[]>([]);
  const [invalidEmails, setInvalidEmails] = useState<string[]>([]);
  const [rollNumbers, setRollNumbers] = useState<Record<string, string>>({});
  const [fullNames, setFullNames] = useState<Record<string, string>>({});
  const [inputValue, setInputValue] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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
      setInvalidEmails((prev) => Array.from(new Set([...prev, ...invalidTokens])));
      setInputValue(remainingDraft);
      setInputError(
        invalidTokens.length === 1
          ? `"${invalidTokens[0]}" is not a valid email address. Remove the red chip to continue.`
          : `Invalid email addresses: ${invalidTokens.join(", ")}. Remove the red chips to continue.`,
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
    if (trimmed) {
      commitTokens([trimmed]);
    }
  };

  const removeInvalidEmail = (invalidToRemove: string) => {
    setInvalidEmails((prev) => {
      const next = prev.filter((item) => item !== invalidToRemove);
      if (next.length === 0) setInputError(null);
      return next;
    });
    inputRef.current?.focus();
  };

  const removeEmail = (emailToRemove: string) => {
    setEmails((prev) => prev.filter((email) => email !== emailToRemove));
    setRollNumbers((prev) => {
      if (!(emailToRemove in prev)) return prev;
      const next = { ...prev };
      delete next[emailToRemove];
      return next;
    });
    setFullNames((prev) => {
      if (!(emailToRemove in prev)) return prev;
      const next = { ...prev };
      delete next[emailToRemove];
      return next;
    });
    inputRef.current?.focus();
  };

  const existingBatchEmailSet = useMemo(
    () => new Set(existingBatchEmails.map(normalizeEmail).filter(Boolean)),
    [existingBatchEmails],
  );

  const readyEmails = useMemo(() => {
    const draft = normalizeEmail(inputValue);
    if (draft && EMAIL_REGEX.test(draft) && !emails.includes(draft)) {
      return [...emails, draft];
    }
    return emails;
  }, [emails, inputValue]);

  const alreadyInBatchEmails = useMemo(
    () => readyEmails.filter((email) => existingBatchEmailSet.has(email)),
    [readyEmails, existingBatchEmailSet],
  );

  const invitableEmails = useMemo(
    () => readyEmails.filter((email) => !existingBatchEmailSet.has(email)),
    [readyEmails, existingBatchEmailSet],
  );

  const handleSubmit = () => {
    if (invitableEmails.length === 0 || isSubmitting) return;
    onSubmit(
      invitableEmails.map((email) => {
        const roll = rollNumbers[email]?.trim();
        const name = fullNames[email]?.trim();
        return {
          email,
          ...(name ? { fullName: name } : {}),
          ...(roll ? { rollNumber: roll } : {}),
        };
      }),
    );
  };

  const count = invitableEmails.length;
  const studentNoun = count === 1 ? "student" : "students";
  const buttonNoun = count === 1 ? "Student" : "Students";

  return (
    <div className="flex flex-col gap-5">
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Invite Students Manually
        </h2>
        <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs italic font-medium text-muted-foreground pr-1">Examples:</span>
        {EXAMPLE_EMAILS.map((email) => (
          <span
            key={email}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-foreground select-none"
          >
            <span>{email}</span>
            <X className="size-3 text-muted-foreground" />
          </span>
        ))}
      </div>

      <div
        onClick={() => inputRef.current?.focus()}
        className="min-h-[104px] cursor-text rounded-2xl border-[1.5px] border-brand bg-muted/40 p-3.5 transition-shadow focus-within:ring-2 focus-within:ring-brand/25"
      >
        <div className="flex flex-wrap items-center gap-2">
          {emails.map((email) => {
            const isInBatch = existingBatchEmailSet.has(email);
            return (
              <span
                key={email}
                className={
                  isInBatch
                    ? "inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-300"
                    : "inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-foreground"
                }
              >
                <span>{email}</span>
                {isInBatch && (
                  <span className="rounded-full bg-amber-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
                    Already in batch
                  </span>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeEmail(email);
                  }}
                  aria-label={`Remove ${email}`}
                  className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
                >
                  <X className="size-3" />
                </button>
              </span>
            );
          })}
          {invalidEmails.map((bad) => (
            <span
              key={`invalid-${bad}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <span>{bad}</span>
              <span className="rounded-full bg-rose-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-rose-900 dark:bg-rose-900/60 dark:text-rose-200">
                Invalid
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeInvalidEmail(bad);
                }}
                aria-label={`Remove invalid ${bad}`}
                className="rounded-full p-0.5 text-rose-600 transition-colors hover:bg-rose-200/60 cursor-pointer"
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            onBlur={handleBlur}
            disabled={isSubmitting}
            placeholder={
              emails.length === 0
                ? "Type an email and press comma (,) or Enter to add..."
                : "Add another email..."
            }
            className="min-w-[200px] flex-1 bg-transparent py-1 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
        </div>
      </div>

      {inputError && (
        <p className="-mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">{inputError}</p>
      )}

      {invitableEmails.length > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground">
              Optional Details (Full Name &amp; Roll Number)
            </span>
            <span className="text-[11px] text-muted-foreground">
              Leave blank if not needed
            </span>
          </div>
          <div className="max-h-52 space-y-2.5 overflow-y-auto pr-1">
            {invitableEmails.map((email) => (
              <div
                key={email}
                className="flex flex-col gap-2 rounded-xl border border-border/70 bg-muted/30 p-3"
              >
                <span className="truncate text-xs font-semibold text-foreground" title={email}>
                  {email}
                </span>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {invalidEmails.map((bad) => (
            <span
              key={`invalid-${bad}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <span>{bad}</span>
              <span className="rounded-full bg-rose-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-rose-900 dark:bg-rose-900/60 dark:text-rose-200">
                Invalid
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeInvalidEmail(bad);
                }}
                aria-label={`Remove invalid ${bad}`}
                className="rounded-full p-0.5 text-rose-600 transition-colors hover:bg-rose-200/60 cursor-pointer"
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
          <input
                    type="text"
                    maxLength={100}
                    value={fullNames[email] ?? ""}
                    onChange={(e) => setFullNames((prev) => ({ ...prev, [email]: e.target.value }))}
                    placeholder="Full name (optional)"
                    disabled={isSubmitting}
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30"
                  />
                  {invalidEmails.map((bad) => (
            <span
              key={`invalid-${bad}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <span>{bad}</span>
              <span className="rounded-full bg-rose-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-rose-900 dark:bg-rose-900/60 dark:text-rose-200">
                Invalid
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeInvalidEmail(bad);
                }}
                aria-label={`Remove invalid ${bad}`}
                className="rounded-full p-0.5 text-rose-600 transition-colors hover:bg-rose-200/60 cursor-pointer"
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
          <input
                    type="text"
                    maxLength={50}
                    value={rollNumbers[email] ?? ""}
                    onChange={(e) => setRollNumbers((prev) => ({ ...prev, [email]: e.target.value }))}
                    placeholder="Roll number (e.g. CS-001)"
                    disabled={isSubmitting}
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 font-mono text-xs text-foreground placeholder:font-sans placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/30"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {alreadyInBatchEmails.length > 0 && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            {alreadyInBatchEmails.length === 1 ? (
              <>
                <strong className="font-semibold">{alreadyInBatchEmails[0]}</strong> is already enrolled in{" "}
                <strong className="font-semibold">{targetLabel}</strong>.
              </>
            ) : (
              <>
                {alreadyInBatchEmails.length} students ({alreadyInBatchEmails.join(", ")}) are already enrolled in{" "}
                <strong className="font-semibold">{targetLabel}</strong> and will be skipped.
              </>
            )}
          </span>
        </div>
      )}

      <div className="flex justify-end">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-400">
          <CheckCircle2 className="size-3.5" />
          {count} {studentNoun} ready to invite
        </span>
      </div>

      {submitError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
          {submitError}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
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
          disabled={count === 0 || invalidEmails.length > 0 || isSubmitting}
          onClick={handleSubmit}
          className="h-10 rounded-full bg-brand px-6 text-white shadow-md hover:bg-brand/90 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" />
              Inviting...
            </>
          ) : (
            `Invite ${count || ""} ${buttonNoun} to ${targetLabel}`.replace(/\s+/g, " ").trim()
          )}
        </Button>
      </div>
    </div>
  );
}
