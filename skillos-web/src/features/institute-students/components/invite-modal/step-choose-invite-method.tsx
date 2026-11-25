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
}

export function StepChooseInviteMethod({
  selectedMethod,
  onSelectMethod,
  onNext,
  onBack,
}: Props) {
  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-1.5 text-center sm:text-left">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          Invite Students
        </h2>
        <p className="text-xs sm:text-sm text-slate-500">
          Choose how you want to add students to this institution.
        </p>
      </div>

      {/* Two Selectable Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Option 1: CSV Upload */}
        <div
          onClick={() => onSelectMethod("csv")}
          className={cn(
            "group relative flex cursor-pointer flex-col justify-between rounded-2xl border p-5 sm:p-6 transition-all select-none min-h-[165px]",
            selectedMethod === "csv"
              ? "border-brand bg-brand-soft/20 ring-2 ring-brand/30 shadow-xs"
              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
          )}
        >
          <div className="flex items-start justify-between">
            <div
              className={cn(
                "flex size-12 items-center justify-center rounded-xl transition-colors",
                selectedMethod === "csv"
                  ? "bg-brand text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 group-hover:bg-slate-200"
              )}
            >
              <FileSpreadsheet className="size-6" />
            </div>
            {selectedMethod === "csv" ? (
              <CheckCircle2 className="size-5 text-brand" />
            ) : (
              <Circle className="size-5 text-slate-300" />
            )}
          </div>
          <div className="mt-5 flex flex-col gap-1">
            <h3 className="text-sm font-semibold text-slate-900 sm:text-base">
              Upload via CSV
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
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
              ? "border-brand bg-brand-soft/20 ring-2 ring-brand/30 shadow-xs"
              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
          )}
        >
          <div className="flex items-start justify-between">
            <div
              className={cn(
                "flex size-12 items-center justify-center rounded-xl transition-colors",
                selectedMethod === "manual"
                  ? "bg-brand text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 group-hover:bg-slate-200"
              )}
            >
              <UserPlus className="size-6" />
            </div>
            {selectedMethod === "manual" ? (
              <CheckCircle2 className="size-5 text-brand" />
            ) : (
              <Circle className="size-5 text-slate-300" />
            )}
          </div>
          <div className="mt-5 flex flex-col gap-1">
            <h3 className="text-sm font-semibold text-slate-900 sm:text-base">
              Add Manually
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Add one or more students directly.
            </p>
          </div>
        </div>
      </div>

      {/* Feature Benefit Badges */}
      <div className="grid grid-cols-3 divide-x divide-slate-100 rounded-2xl border border-slate-100 bg-slate-50/80 p-3 sm:p-4 text-center">
        <div className="flex flex-col items-center gap-1 px-1 sm:px-2">
          <Sparkles className="size-4 text-brand" />
          <span className="text-xs font-semibold text-slate-800">Fast &amp; Easy</span>
          <span className="text-[11px] text-slate-400">Invite in bulk</span>
        </div>
        <div className="flex flex-col items-center gap-1 px-1 sm:px-2">
          <Lock className="size-4 text-emerald-600" />
          <span className="text-xs font-semibold text-slate-800">Secure</span>
          <span className="text-[11px] text-slate-400">Encrypted data</span>
        </div>
        <div className="flex flex-col items-center gap-1 px-1 sm:px-2">
          <FileSpreadsheet className="size-4 text-indigo-600" />
          <span className="text-xs font-semibold text-slate-800">Flexible</span>
          <span className="text-[11px] text-slate-400">CSV or manual input</span>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="mt-2 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          className="rounded-xl border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        >
          Back
        </Button>
        <Button
          type="button"
          onClick={onNext}
          className="rounded-xl bg-brand px-6 text-white shadow-xs hover:bg-brand/90 cursor-pointer"
        >
          Continue to Invite
        </Button>
      </div>
    </div>
  );
}
