"use client";

import { CheckCircle2, Circle, FileSpreadsheet, Lock, Sparkles, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export type InviteMethod = "csv" | "manual";

interface Props {
  selectedMethod: InviteMethod;
  onSelectMethod: (method: InviteMethod) => void;
  onNext: () => void;
  onBack: () => void;
  canProceed?: boolean;
  children?: React.ReactNode;
}

export function StepChooseInviteMethod({
  selectedMethod,
  onSelectMethod,
  onNext,
  onBack,
  canProceed = true,
  children,
}: Props) {
  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-1.5 text-center sm:text-left">
        <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Invite Students
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Choose how you want to add and invite students.
        </p>
      </div>

      {/* Optional Batch / Semester Selection */}
      {children}

      {/* Two Selectable Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Option 1: CSV Upload */}
        <div
          onClick={() => onSelectMethod("csv")}
          className={cn(
            "group relative flex cursor-pointer flex-col justify-between rounded-2xl border p-5 sm:p-6 transition-all select-none min-h-[165px]",
            selectedMethod === "csv"
              ? "border-brand bg-brand/5 ring-1 ring-brand/25 shadow-xs dark:bg-brand/15"
              : "border-border bg-card hover:border-border/80 hover:bg-muted/30"
          )}
        >
          <div className="flex items-start justify-between">
            <div
              className={cn(
                "flex size-12 items-center justify-center rounded-xl transition-colors",
                selectedMethod === "csv"
                  ? "bg-brand text-white shadow-xs"
                  : "bg-muted text-muted-foreground group-hover:bg-muted/80"
              )}
            >
              <FileSpreadsheet className="size-6" />
            </div>
            {selectedMethod === "csv" ? (
              <CheckCircle2 className="size-5 text-brand" />
            ) : (
              <Circle className="size-5 text-muted-foreground/40" />
            )}
          </div>
          <div className="mt-5 flex flex-col gap-1">
            <h3 className="text-sm font-semibold text-foreground sm:text-base">
              Upload via CSV
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Add multiple students at once using CSV file.
            </p>
          </div>
        </div>

        {/* Option 2: Add Manually */}
        <div
          onClick={() => onSelectMethod("manual")}
          className={cn(
            "group relative flex cursor-pointer flex-col justify-between rounded-2xl border p-5 sm:p-6 transition-all select-none min-h-[165px]",
            selectedMethod === "manual"
              ? "border-brand bg-brand/5 ring-1 ring-brand/25 shadow-xs dark:bg-brand/15"
              : "border-border bg-card hover:border-border/80 hover:bg-muted/30"
          )}
        >
          <div className="flex items-start justify-between">
            <div
              className={cn(
                "flex size-12 items-center justify-center rounded-xl transition-colors",
                selectedMethod === "manual"
                  ? "bg-brand text-white shadow-xs"
                  : "bg-muted text-muted-foreground group-hover:bg-muted/80"
              )}
            >
              <UserPlus className="size-6" />
            </div>
            {selectedMethod === "manual" ? (
              <CheckCircle2 className="size-5 text-brand" />
            ) : (
              <Circle className="size-5 text-muted-foreground/40" />
            )}
          </div>
          <div className="mt-5 flex flex-col gap-1">
            <h3 className="text-sm font-semibold text-foreground sm:text-base">
              Add Manually
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Add one or more students directly.
            </p>
          </div>
        </div>
      </div>

      {/* Feature Benefit Badges */}
      <div className="grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-card p-3 sm:p-4 text-center">
        <div className="flex flex-col items-center gap-1 px-1 sm:px-2">
          <Sparkles className="size-4 text-brand" />
          <span className="text-xs font-semibold text-foreground">Fast &amp; Easy</span>
          <span className="text-[11px] text-muted-foreground">Invite in bulk</span>
        </div>
        <div className="flex flex-col items-center gap-1 px-1 sm:px-2">
          <Lock className="size-4 text-emerald-600 dark:text-emerald-400" />
          <span className="text-xs font-semibold text-foreground">Secure</span>
          <span className="text-[11px] text-muted-foreground">Encrypted data</span>
        </div>
        <div className="flex flex-col items-center gap-1 px-1 sm:px-2">
          <FileSpreadsheet className="size-4 text-indigo-600 dark:text-indigo-400" />
          <span className="text-xs font-semibold text-foreground">Flexible</span>
          <span className="text-[11px] text-muted-foreground">CSV or manual input</span>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="mt-2 flex items-center justify-between gap-3 border-t border-border pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          className="h-10 rounded-full px-6"
        >
          Back
        </Button>
        <Button
          type="button"
          onClick={onNext}
          disabled={!canProceed}
          className="h-10 rounded-full bg-brand px-6 text-white shadow-xs hover:bg-brand/90 cursor-pointer disabled:opacity-50"
        >
          Continue to Invite
        </Button>
      </div>
    </div>
  );
}
