"use client";

import { useEffect, useState } from "react";
import { MailCheck, Smartphone } from "lucide-react";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { FluidArrowLeft } from "@/utils/fluid_arrow";
import { cn } from "@/lib/utils";

const RESEND_SECONDS = 60;

/** Shown when `onVerify` rejects a code without saying why. */
const REJECTED_MESSAGE = "That code doesn't match. Check it and try again.";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  destination: string;
  channel: "email" | "phone";
  onVerify: (code: string) => boolean | string | Promise<boolean | string>;
  onResend?: () => void | Promise<void>;
  length?: number;
  confirmLabel?: string;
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
      <DialogContent className="max-w-[28rem] rounded-2xl border border-neutral-200/80 bg-white p-7 shadow-xl sm:max-w-[30rem] sm:p-8">
        <div className="flex flex-col items-center text-center">
          {/* Blue Rounded Squircle Icon matching Figma 170:3160 */}
          <div className="flex size-14 items-center justify-center rounded-2xl bg-[#364DD2] text-white shadow-md shadow-[#364DD2]/20">
            <Icon className="size-7" aria-hidden="true" />
          </div>

          {/* Visible Title matching Figma screen */}
          <DialogTitle className="mt-4 text-[22px] font-bold text-[#0F172A] sm:text-2xl">
            Verify your account
          </DialogTitle>

          {/* Subtitle with Destination Email */}
          <p className="mt-2 text-xs text-[#475569] sm:text-sm">
            We&apos;ve sent a verification code to
          </p>
          <p className="mt-0.5 text-xs font-semibold text-[#0F172A] break-all sm:text-sm">
            {destination}
          </p>

          {/* OTP Slots matching Figma */}
          <InputOTP
            maxLength={length}
            value={code}
            pattern={REGEXP_ONLY_DIGITS}
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            disabled={isVerifying}
            onChange={(value) => {
              setCode(value);
              setError(null);
            }}
            onComplete={(value: string) => void submit(value)}
            aria-label={`${length}-digit verification code`}
            aria-invalid={error ? true : undefined}
            containerClassName="mt-6 w-full justify-center"
          >
            <InputOTPGroup className="gap-2 sm:gap-2.5">
              {Array.from({ length }, (_, index) => (
                <InputOTPSlot
                  key={index}
                  index={index}
                  className={cn(
                    "size-11 sm:size-12 rounded-xl first:rounded-xl last:rounded-xl border border-neutral-300 bg-white text-lg font-semibold text-[#0F172A] shadow-2xs transition-all",
                    "data-[active=true]:border-[#364DD2] data-[active=true]:ring-2 data-[active=true]:ring-[#364DD2]/20",
                    error ? "border-destructive ring-1 ring-destructive" : ""
                  )}
                />
              ))}
            </InputOTPGroup>
          </InputOTP>

          {error && (
            <p role="alert" className="mt-2.5 text-xs font-medium text-destructive">
              {error}
            </p>
          )}

          {/* Verify Button */}
          <Button
            type="button"
            onClick={() => void submit()}
            disabled={!isComplete || isVerifying}
            className="mt-6 h-11 w-full rounded-xl bg-[#364DD2] text-sm font-semibold text-white shadow-sm transition hover:bg-[#2C3FA8] active:scale-[0.99] disabled:opacity-50"
          >
            {isVerifying ? "Verifying…" : confirmLabel}
          </Button>

          {/* Resend Code Link matching Figma */}
          <p className="mt-4 text-xs text-[#64748B] sm:text-sm">
            Didn&apos;t receive the code?{" "}
            <button
              type="button"
              onClick={resend}
              disabled={secondsLeft > 0}
              className="font-semibold text-[#364DD2] hover:underline disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              Resend
            </button>{" "}
            {secondsLeft > 0 && (
              <span aria-hidden="true" className="ml-1 text-xs text-[#94A3B8] tabular-nums">
                ({formatCountdown(secondsLeft)})
              </span>
            )}
          </p>

          {/* Back to Sign In Link matching Figma 170:3160 */}
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="mt-5 flex items-center justify-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#0F172A] transition-colors cursor-pointer sm:text-sm"
          >
            <FluidArrowLeft size={15} strokeWidth={2.5} />
            <span>Back to Sign In</span>
          </button>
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
