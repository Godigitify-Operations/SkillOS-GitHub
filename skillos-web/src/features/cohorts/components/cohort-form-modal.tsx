"use client";

import { useState, type FormEvent } from "react";
import { Code2, Laptop } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CohortDeliveryMode,
  CohortStatus,
  CohortType,
  CohortVisibility,
  type CohortDetailDto,
} from "@/services/cohorts-api";
import { useCohortLookups } from "../data/queries";
import { useCreateCohortMutation, useUpdateCohortMutation } from "../data/mutations";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cohort?: CohortDetailDto | null;
  onSuccess?: () => void;
}

function todayDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function toDateInput(iso?: string | null): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

function generateCodeFromName(value: string): string {
  const base = value
    .toUpperCase()
    .trim()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36);
  const suffix = Math.floor(100 + Math.random() * 900);
  return base ? `${base}-${suffix}` : `BATCH-${suffix}`;
}

function addMonthsIso(dateStr: string, months: number): string {
  const d = new Date(dateStr);
  d.setMonth(d.getMonth() + months);
  return d.toISOString();
}

export function CohortFormModal({ open, onOpenChange, cohort, onSuccess }: Props) {
  const isEditing = Boolean(cohort);
  const { data: lookups } = useCohortLookups();
  const createMutation = useCreateCohortMutation();
  const updateMutation = useUpdateCohortMutation();

  const defaultUniversity =
    lookups?.universities.find((u) => u.programmes.length > 0) ?? lookups?.universities?.[0];

  const [name, setName] = useState(cohort?.name ?? "");
  const [startDate, setStartDate] = useState(toDateInput(cohort?.startDate));
  const [maxSeats, setMaxSeats] = useState(cohort?.maxSeats?.toString() ?? "");
  const [programmeId, setProgrammeId] = useState(cohort?.programmeId?.toString() ?? "");
  const [currentSemester, setCurrentSemester] = useState(cohort?.currentSemester?.toString() ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const selectedUniversity = cohort?.universityId
    ? lookups?.universities.find((u) => u.id === cohort.universityId) ?? defaultUniversity
    : defaultUniversity;

  const allProgrammes = (lookups?.universities ?? []).flatMap((u) =>
    u.programmes.map((p) => ({ ...p, universityId: u.id })),
  );
  const programmes =
    selectedUniversity && selectedUniversity.programmes.length > 0
      ? selectedUniversity.programmes.map((p) => ({ ...p, universityId: selectedUniversity.id }))
      : allProgrammes;

  const selectedProgramme = programmes.find((p) => String(p.id) === programmeId);
  const effectiveUniversityId = selectedProgramme?.universityId ?? selectedUniversity?.id ?? "";

  const today = todayDateInput();

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!programmeId) nextErrors.programmeId = "Program is required.";
    if (!name.trim()) nextErrors.name = "Batch / Cohort name is required.";
    if (maxSeats && (!Number.isInteger(Number(maxSeats)) || Number(maxSeats) < 1)) {
      nextErrors.maxSeats = "Max student capacity must be at least 1.";
    }
    if (!startDate) {
      nextErrors.startDate = "Start date is required.";
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      nextErrors.startDate = "Please enter a valid date.";
    } else if (!isEditing && startDate < today) {
      nextErrors.startDate = "Start date must be today or a future date.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const basePayload = {
      name: name.trim(),
      code: cohort?.code ?? generateCodeFromName(name),
      description: cohort?.description ?? undefined,
      startDate: new Date(startDate).toISOString(),
      endDate: cohort?.endDate ?? addMonthsIso(startDate, 6),
      timezone: cohort?.timezone ?? "Asia/Kolkata",
      deliveryMode: cohort?.deliveryMode ?? CohortDeliveryMode.Online,
      visibility: cohort?.visibility ?? CohortVisibility.Private,
      maxSeats: maxSeats ? Number(maxSeats) : null,
      minSeats: cohort?.minSeats ?? null,
      leadInstructorId: cohort?.leadInstructorId ?? null,
      status: cohort?.status ?? CohortStatus.Open,
      universityId: effectiveUniversityId || null,
      programmeId: programmeId ? Number(programmeId) : null,
      startYear: cohort?.startYear ?? null,
      endYear: cohort?.endYear ?? null,
      department: cohort?.department ?? null,
      section: cohort?.section ?? null,
      currentSemester: currentSemester ? Number(currentSemester) : null,
    };

    try {
      if (isEditing && cohort) {
        await updateMutation.mutateAsync({ id: cohort.id, ...basePayload });
        toast.success("Batch updated successfully.");
      } else {
        await createMutation.mutateAsync({ cohortType: CohortType.University, ...basePayload });
        toast.success("Academic batch created successfully.");
      }
      onSuccess?.();
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save batch.");
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full sm:max-w-[600px] max-h-[90vh] overflow-y-auto rounded-3xl p-7 sm:p-9 bg-white border border-slate-200 shadow-2xl">
        {/* Centered Header matching Figma 1368:1806 */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="relative flex size-14 items-center justify-center rounded-2xl bg-indigo-50 text-brand">
            <Laptop className="size-8" />
            <span className="absolute -right-1.5 -top-1.5 flex size-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-xs">
              <Code2 className="size-3.5" />
            </span>
          </div>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            {isEditing ? "Edit Academic Batch" : "Create Academic Batch"}
          </h2>
          <p className="text-sm text-slate-500">
            New Student Batch/Cohort in {selectedUniversity?.name || "Institution"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-5">
          {/* Program Name (Full Width) */}
          <div className="flex flex-col gap-1.5">
            <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
              Program Name
            </Label>
            <Select
              value={programmeId}
              onValueChange={(v) => {
                setProgrammeId(v ?? "");
                setErrors((prev) => ({ ...prev, programmeId: "" }));
              }}
            >
              <SelectTrigger className="h-11 w-full rounded-xl border-slate-200 text-sm">
                <SelectValue placeholder="Select Program">
                  {selectedProgramme?.name || "Select Program"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {programmes.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-slate-500">No programs available</div>
                ) : (
                  programmes.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            {errors.programmeId && <span className="text-xs text-rose-600">{errors.programmeId}</span>}
          </div>

          {/* Batch + Max Student Capacity */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
                Batch
              </Label>
              <Input
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErrors((prev) => ({ ...prev, name: "" }));
                }}
                maxLength={200}
                placeholder="Enter Batch/ Cohort Name"
                className="h-11 w-full rounded-xl border-slate-200 text-sm"
              />
              {errors.name && <span className="text-xs text-rose-600">{errors.name}</span>}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
                Max Student Capacity
              </Label>
              <Input
                type="number"
                min={1}
                value={maxSeats}
                onChange={(e) => {
                  setMaxSeats(e.target.value);
                  setErrors((prev) => ({ ...prev, maxSeats: "" }));
                }}
                placeholder="eg- 100"
                className="h-11 w-full rounded-xl border-slate-200 text-sm"
              />
              {errors.maxSeats && <span className="text-xs text-rose-600">{errors.maxSeats}</span>}
            </div>
          </div>

          {/* Start Date + Select Semester */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
                Start Date
              </Label>
              <Input
                type="date"
                min={isEditing ? undefined : today}
                max="2099-12-31"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setErrors((prev) => ({ ...prev, startDate: "" }));
                }}
                className="h-11 w-full rounded-xl border-slate-200 text-sm"
              />
              {errors.startDate && <span className="text-xs text-rose-600">{errors.startDate}</span>}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
                Select Semester
              </Label>
              <Select value={currentSemester} onValueChange={(v) => setCurrentSemester(v ?? "")}>
                <SelectTrigger className="h-11 w-full rounded-xl border-slate-200 text-sm">
                  <SelectValue placeholder="Select">
                    {currentSemester ? `Semester ${currentSemester}` : "Select"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                    <SelectItem key={sem} value={String(sem)}>
                      Semester {sem}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-2 flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="h-11 rounded-full border-slate-200 px-6 text-sm font-semibold text-slate-700"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="h-11 rounded-full bg-brand px-8 text-sm font-semibold text-white shadow-md hover:bg-brand/90 cursor-pointer"
            >
              {isPending ? "Saving..." : isEditing ? "Save Changes" : "Create Batch"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
