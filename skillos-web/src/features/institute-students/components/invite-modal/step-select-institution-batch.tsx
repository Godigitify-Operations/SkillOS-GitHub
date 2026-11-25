"use client";

import { Building2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { GetInstituteBatchesResponseDto } from "@/services/institute-students-api";

interface Props {
  batchData?: GetInstituteBatchesResponseDto;
  isLoading: boolean;
  selectedBatch: string;
  selectedCohortId?: string;
  onSelectBatch: (batchName: string, cohortId?: string) => void;
  onNext: () => void;
  onCancel: () => void;
}

export function StepSelectInstitutionBatch({
  batchData,
  isLoading,
  selectedBatch,
  selectedCohortId,
  onSelectBatch,
  onNext,
  onCancel,
}: Props) {
  const universityName = batchData?.universityName || "University / College";
  const batches = batchData?.batches || [];

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-1.5 text-center sm:text-left">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          Onboard &amp; Invite Students
        </h2>
        <p className="text-xs sm:text-sm text-slate-500">
          Enroll students directly into your institution general pool or assign to a cohort.
        </p>
      </div>

      {/* Form Fields */}
      <div className="flex flex-col gap-5">
        {/* Field 1: Institution Context (Approach A: Fixed Verified Badge) */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Institution Name
          </label>
          <div className="flex items-center justify-between rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 sm:px-4 sm:py-3.5">
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                <Building2 className="size-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-slate-900">
                  {universityName}
                </span>
                <span className="text-xs text-slate-500">
                  Current Managed Institution
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 border border-emerald-200/80">
              <CheckCircle2 className="size-3.5" />
              <span>Verified Tenant</span>
            </div>
          </div>
        </div>

        {/* Field 2: Target Batch / Cohort */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Target Batch / Cohort <span className="text-rose-500">*</span>
          </label>
          {isLoading ? (
            <Skeleton className="h-11 w-full rounded-xl" />
          ) : (
            <Select
              value={selectedCohortId || selectedBatch}
              onValueChange={(val) => {
                const found = batches.find((b) => b.id === val || b.name === val);
                if (found) {
                  onSelectBatch(found.name, found.id);
                } else {
                  onSelectBatch(val ?? "", undefined);
                }
              }}
            >
              <SelectTrigger className="h-11 w-full rounded-xl border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-800 shadow-xs focus:ring-2 focus:ring-brand">
                <SelectValue placeholder="Select Cohort (e.g. Batch 2024-2028)">
                  {selectedBatch || "Select Cohort"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="rounded-xl border-slate-200">
                {batches.map((batch) => (
                  <SelectItem key={batch.id || batch.name} value={batch.id || batch.name} className="py-2.5 text-xs sm:text-sm">
                    <div className="flex items-center justify-between w-full gap-4">
                      <span>{batch.name}</span>
                      {batch.studentCount > 0 && (
                        <span className="text-xs text-slate-400 font-normal">
                          ({batch.studentCount} students)
                        </span>
                      )}
                    </div>
                  </SelectItem>
                ))}
                {batches.length === 0 && (
                  <SelectItem value="General Pool" className="py-2.5 text-xs sm:text-sm">
                    General Pool
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="rounded-xl border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        >
          Cancel
        </Button>
        <Button
          type="button"
          onClick={onNext}
          disabled={!selectedBatch}
          className="rounded-xl bg-brand px-6 text-white shadow-xs hover:bg-brand/90 cursor-pointer disabled:opacity-50"
        >
          Continue to Invite
        </Button>
      </div>
    </div>
  );
}
