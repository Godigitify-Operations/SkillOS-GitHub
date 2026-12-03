"use client";

import { Building2, CheckCircle2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FluidArrowRight } from "@/components/ui/fluid-arrow";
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
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col gap-1.5 border-b border-[#F1F5F9] pb-4 pr-8">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4F46E5]">
            <UserPlus className="size-4" />
          </div>
          <h2 className="text-[16px] font-bold tracking-tight text-[#0F172A]">
            Onboard &amp; Invite Students
          </h2>
        </div>
        <p className="text-xs text-[#64748B]">
          Enroll students directly into your institution general pool or assign to a cohort.
        </p>
      </div>

      {/* Form Fields */}
      <div className="flex flex-col gap-4">
        {/* Field 1: Institution Context (Approach A: Fixed Verified Badge) */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
            Institution Name
          </label>
          <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4F46E5]">
                <Building2 className="size-4" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="truncate text-sm font-semibold text-[#0F172A]">
                  {universityName}
                </span>
                <span className="text-xs text-[#64748B]">
                  Current Managed Institution
                </span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
              <CheckCircle2 className="size-3.5" />
              <span>Verified Tenant</span>
            </div>
          </div>
        </div>

        {/* Field 2: Target Batch / Cohort */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
            Target Batch / Cohort <span className="text-rose-500">*</span>
          </label>
          {isLoading ? (
            <Skeleton className="h-10 w-full rounded-[12px]" />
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
              <SelectTrigger className="h-10 w-full rounded-[12px] border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#0F172A] shadow-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/25">
                <SelectValue placeholder="Select Cohort (e.g. Batch 2024-2028)">
                  {selectedBatch || "Select Cohort"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="rounded-[12px] border-[#E2E8F0]">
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
      <div className="mt-1 flex items-center justify-between gap-3 border-t border-[#F1F5F9] pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="h-9 rounded-lg border-[#E2E8F0] bg-[#F8FAFC] px-4 text-xs font-semibold text-[#334155] hover:bg-slate-100 cursor-pointer"
        >
          Cancel
        </Button>
        <Button
          type="button"
          onClick={onNext}
          disabled={!selectedBatch}
          className="h-9 gap-1.5 rounded-lg bg-[#4F46E5] px-5 text-xs font-bold text-white shadow-[0px_4px_6px_-1px_rgba(79,70,229,0.2)] hover:bg-[#4338CA] cursor-pointer disabled:opacity-50"
        >
          <span>Continue to Invite</span>
          <FluidArrowRight size={15} strokeWidth={2.2} />
        </Button>
      </div>
    </div>
  );
}
