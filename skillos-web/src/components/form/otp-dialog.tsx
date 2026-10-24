"use client";

import { useEffect, useState } from "react";
import { MailCheck, ShieldCheck, Smartphone } from "lucide-react";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { cn } from "@/lib/utils";

/**
 * The six-digit verification dialog. Knows no endpoint and verifies nothing — it collects digits and
 * hands them to `onVerify`, which is what lets one dialog serve email, mobile, password reset and
 * anything else that has to prove you hold an address.
 *
 * The boxes are shadcn's `input-otp`, which renders ONE real input with tiles drawn over it — that
 * is why iOS SMS autofill and password managers work here and would not with six separate fields.
 * `InputOTPSlot` is styled at the call site, not in the generated file, so `shadcn add` stays
 * re-runnable.
 */

const RESEND_SECONDS = 60;

/** Shown when `onVerify` rejects a code without saying why. */
const REJECTED_MESSAGE = "That code doesn't match. Check it and try again.";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * MUST be given a `key` that changes on every open — that remount is what resets the digits, the
   * error and the countdown. An effect instead would render once with the last open's digits still
   * on screen, which is what the React Compiler's `set-state-in-effect` rule catches.
   */
  /** Shown verbatim, so the user can spot a typo. */
  destination: string;
  channel: "email" | "phone";
  /**
   * Return `true` to accept; anything else keeps the dialog open. A **string** is the message to
   * show — the API tells a wrong code from an expired one from one out of attempts, and those need
   * different things from the user. `false` takes the generic wording.
   */
  onVerify: (code: string) => boolean | string | Promise<boolean | string>;
  /**
   * The countdown restarts on the click, not on this promise, so a refused resend leaves an
   * optimistic timer and the caller says so out of band. Better than a button that looks dead while
   * an await that may never resolve is in flight.
   */
  onResend?: () => void | Promise<void>;
  length?: number;
  confirmLabel?: string;
  /** Seconds before "Resend Code" becomes clickable again. */
  resendSeconds?: number;
}

export function OtpDialog({
  open,
  onOpenChange,
  destination,
  channel,
  onVerify,
  onResend,
  length = 6,
  confirmLabel = "Verify Account",
  resendSeconds = RESEND_SECONDS,
}: Props) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(resendSeconds);

  const isComplete = code.length === length;

  // No reset effect, deliberately — the parent remounts this per open. See the `key` note on Props.

  // Depends on `open`, not `secondsLeft`: the latter would rebuild the timer on every tick.
  useEffect(() => {
    if (!open) return;

    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);

    return () => window.clearInterval(id);
  }, [open]);

  async function submit(value = code) {
    if (value.length !== length || isVerifying) return;

    setIsVerifying(true);
    setError(null);

    try {
      const outcome = await onVerify(value);
      // Clearing the digits makes the next attempt a fresh six rather than an edit of a refused code.
      if (outcome !== true) {
        setError(typeof outcome === "string" ? outcome : REJECTED_MESSAGE);
        setCode("");
      }
    } finally {
      setIsVerifying(false);
    }
  }

  function resend() {
    if (secondsLeft > 0) return;
    setSecondsLeft(resendSeconds);
    setCode("");
    setError(null);
    void onResend?.();
  }

  const Icon = channel === "email" ? MailCheck : Smartphone;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[30rem] gap-0 p-8 sm:max-w-[30rem]">
        {/* Hidden, not absent: a dialog with no accessible name is announced as just "dialog". */}
        <DialogTitle className="sr-only">
          Verify your {channel === "email" ? "email address" : "mobile number"}
        </DialogTitle>

        <div className="flex flex-col items-center text-center">
          <span className="grid size-12 place-items-center rounded-xl bg-brand-tint text-primary">
            <Icon className="size-6" aria-hidden="true" />
          </span>

          <p className="mt-5 text-sm text-muted-foreground">
            We&apos;ve sent a {length}-digit verification code to
          </p>
          {/* `break-all` because a long address must wrap rather than widen the dialog past the viewport. */}
          <p className="mt-1 text-sm font-semibold break-all text-foreground">{destination}</p>

          <InputOTP
            maxLength={length}
            value={code}
            // Covers Android keyboards that send a space with the character.
            pattern={REGEXP_ONLY_DIGITS}
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            disabled={isVerifying}
            onChange={(value) => {
              setCode(value);
              setError(null);
            }}
            // Pasting the code out of an SMS should not then need a click on Verify.
            onComplete={(value: string) => void submit(value)}
            aria-label={`${length}-digit verification code`}
            aria-invalid={error ? true : undefined}
            containerClassName="mt-6 w-full justify-center"
          >
            {/* Gapped tiles, not the registry's joined row — each gets its own focus ring, so it is
                obvious where the next character lands. */}
            <InputOTPGroup className="gap-2 sm:gap-3">
              {Array.from({ length }, (_, index) => (
                <InputOTPSlot
                  key={index}
                  index={index}
                  className={cn(
                    "size-12 rounded-xl border bg-surface-row text-lg font-semibold sm:size-14",
                    "data-[active=true]:border-primary data-[active=true]:ring-ring/40",
                    error ? "border-destructive" : "border-border",
                  )}
                />
              ))}
            </InputOTPGroup>
          </InputOTP>

          {error && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {error}
            </p>
          )}

          <Button
            type="button"
            onClick={() => void submit()}
            // A half-typed code would be cleared on submit and look like a rejection.
            disabled={!isComplete || isVerifying}
            className="mt-6 h-12 w-full rounded-xl text-base"
          >
            {isVerifying ? "Verifying…" : confirmLabel}
          </Button>

          <p className="mt-5 text-sm text-muted-foreground">
            Didn&apos;t receive the code?{" "}
            <Button
              type="button"
              variant="link"
              onClick={resend}
              disabled={secondsLeft > 0}
              className="h-auto p-0 align-baseline font-semibold"
            >
              Resend Code
            </Button>{" "}
            {secondsLeft > 0 && (
              // aria-hidden: a live region would announce a new number sixty times. The button's
              // disabled state already conveys that resending isn't available yet.
              <span aria-hidden="true" className="tabular-nums">
                ({formatCountdown(secondsLeft)})
              </span>
            )}
          </p>

          <p className="mt-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            Secured by Academic Excellence Branding Standards
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** mm:ss, zero-padded — so the width doesn't jitter as the seconds tick down. */
function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
