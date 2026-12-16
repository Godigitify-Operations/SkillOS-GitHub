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
import type { AdminUniversityOptionDto } from "@/services/admin-learners-api";
import type { BatchOptionDto } from "@/services/institute-students-api";

interface Props {
  batchData?: {
    universityId?: string | null;
    universityName?: string | null;
    universityLogoUrl?: string | null;
    batches: BatchOptionDto[];
    universities?: AdminUniversityOptionDto[];
  };
  isLoading: boolean;
  selectedUniversityId?: string;
  onSelectUniversity?: (universityId: string) => void;
  selectedBatch: string;
  selectedCohortId?: string;
  onSelectBatch: (batchName: string, cohortId?: string) => void;
  selectedSemester?: number;
  availableSemesters: number[];
  onSelectSemester: (semester?: number) => void;
  onNext: () => void;
  onCancel: () => void;
}

export function StepSelectInstitutionBatch({
  batchData,
  isLoading,
  selectedUniversityId,
  onSelectUniversity,
  selectedBatch,
  selectedCohortId,
  onSelectBatch,
  selectedSemester,
  availableSemesters,
  onSelectSemester,
  onNext,
  onCancel,
}: Props) {
  const universityName = batchData?.universityName || "";
  const universities = batchData?.universities;
  const hasUniversitySelector = Array.isArray(universities) && Boolean(onSelectUniversity);
  const activeUniversityId = selectedUniversityId || "";
  const activeUniversityName = activeUniversityId
    ? universities?.find((u) => u.id === activeUniversityId)?.name
    : undefined;
  const batches = batchData?.batches || [];

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-1.5 text-center sm:text-left">
        <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Onboard &amp; Invite Students
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Select an institution and assign students to a batch or cohort.
        </p>
      </div>

      {/* Form Fields */}
      <div className="flex flex-col gap-5">
        {/* Field 1: Institution Name (dropdown for SuperAdmin, fixed badge for single-tenant) */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Institution Name {hasUniversitySelector && <span className="text-rose-500">*</span>}
          </label>
          {hasUniversitySelector ? (
            <Select
              value={activeUniversityId}
              onValueChange={(val) => {
                if (val && onSelectUniversity) {
                  onSelectUniversity(val);
                }
              }}
            >
              <SelectTrigger className="h-11 w-full rounded-full border-border text-xs sm:text-sm font-medium shadow-xs focus:ring-2 focus:ring-brand">
                <SelectValue placeholder="Select institute">
                  <span className={activeUniversityName ? "text-foreground" : "text-muted-foreground font-normal"}>
                    {activeUniversityName || "Select institute"}
                  </span>
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="rounded-xl border-border">
                {universities?.map((u) => (
                  <SelectItem key={u.id} value={u.id} className="py-2.5 text-xs sm:text-sm">
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <div className="flex items-center justify-between rounded-md border border-border bg-muted/40 p-3 sm:px-4 sm:py-3.5">
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                  <Building2 className="size-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-foreground">
                    {universityName}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Current Managed Institution
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/50">
                <CheckCircle2 className="size-3.5" />
                <span>Verified Tenant</span>
              </div>
            </div>
          )}
        </div>

        {/* Field 2: Target Batch / Cohort */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Target Batch / Cohort <span className="text-rose-500">*</span>
          </label>
          {isLoading ? (
            <Skeleton className="h-11 w-full rounded-md" />
          ) : batches.length > 0 ? (
            <Select
              value={selectedCohortId || selectedBatch}
              onValueChange={(val) => {
                const found = batches.find((b) => b.id === val || b.name === val);
                if (found) {
                  onSelectBatch(found.name, found.id ?? undefined);
                } else {
                  onSelectBatch(val ?? "", undefined);
                }
              }}
            >
              <SelectTrigger className="h-11 w-full rounded-full border-border text-xs sm:text-sm font-medium shadow-xs focus:ring-2 focus:ring-brand">
                <SelectValue placeholder="Select cohort / batch">
                  <span className={selectedBatch ? "text-foreground" : "text-muted-foreground font-normal"}>
                    {selectedBatch || "Select cohort / batch"}
                  </span>
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="rounded-xl border-border">
                {batches.map((batch) => (
                  <SelectItem key={batch.id || batch.name} value={batch.id || batch.name} className="py-2.5 text-xs sm:text-sm">
                    <div className="flex items-center justify-between w-full gap-4">
                      <span>{batch.name}</span>
                      {batch.studentCount > 0 && (
                        <span className="text-xs text-muted-foreground font-normal">
                          ({batch.studentCount} students)
                        </span>
                      )}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
              {hasUniversitySelector && !activeUniversityId
                ? "Select an institution first to view its batches."
                : "No batches or cohorts configured for this institution."}
            </div>
          )}
        </div>

        {/* Field 3: Target Semester */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Semester <span className="text-rose-500">*</span>
          </label>
          {isLoading ? (
            <Skeleton className="h-11 w-full rounded-md" />
          ) : availableSemesters.length > 0 ? (
            <Select
              value={selectedSemester ? String(selectedSemester) : ""}
              onValueChange={(val) => {
                const parsed = Number(val);
                onSelectSemester(Number.isInteger(parsed) && parsed > 0 ? parsed : undefined);
              }}
            >
              <SelectTrigger className="h-11 w-full rounded-md border-border text-xs sm:text-sm font-medium shadow-xs focus:ring-2 focus:ring-brand">
                <SelectValue placeholder="Select semester">
                  <span className={selectedSemester ? "text-foreground" : "text-muted-foreground font-normal"}>
                    {selectedSemester ? `Semester ${selectedSemester}` : "Select semester"}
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
          ) : (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
              {selectedCohortId
                ? "This batch has no configured semesters. Configure a semester for the batch before inviting students."
                : "Select a valid batch with a configured semester before inviting students."}
            </div>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="h-10 rounded-full px-6"
        >
          Cancel
        </Button>
        <Button
          type="button"
          onClick={onNext}
          disabled={
            !selectedBatch ||
            !selectedCohortId ||
            !selectedSemester ||
            (hasUniversitySelector && !selectedUniversityId)
          }
          className="h-10 rounded-full bg-brand px-6 text-white shadow-xs hover:bg-brand/90 cursor-pointer disabled:opacity-50"
        >
          Continue to Invite
        </Button>
      </div>
    </div>
  );
}
