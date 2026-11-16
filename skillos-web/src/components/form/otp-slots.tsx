"use client";

import * as React from "react";
import { InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { cn } from "@/lib/utils";

interface OTPSlotsProps {
  length?: number;
  error?: unknown;
  success?: boolean;
  className?: string;
  slotClassName?: string;
}

export function OTPSlots({
  length = 6,
  error = false,
  success = false,
  className,
  slotClassName,
}: OTPSlotsProps) {
  const hasError = Boolean(error);

  return (
    <InputOTPGroup
      className={cn("flex w-full justify-between gap-1.5 sm:gap-2", className)}
    >
      {Array.from({ length }, (_, index) => (
        <InputOTPSlot
          key={index}
          index={index}
          className={cn(
            "size-11 sm:size-12 rounded-xl first:rounded-xl last:rounded-xl border border-neutral-300 bg-white text-base sm:text-lg font-semibold text-slate-900 shadow-xs transition-all",
            "data-[active=true]:border-primary data-[active=true]:ring-2 data-[active=true]:ring-primary/20",
            hasError && "border-destructive ring-1 ring-destructive text-destructive",
            success && "border-emerald-500 bg-emerald-50/40 text-emerald-700 ring-1 ring-emerald-500",
            slotClassName
          )}
        />
      ))}
    </InputOTPGroup>
  );
}

