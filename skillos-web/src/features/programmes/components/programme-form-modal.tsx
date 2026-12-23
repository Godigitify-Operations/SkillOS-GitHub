"use client";

import { useState } from "react";
import { toast } from "sonner";
import { BookOpen, GraduationCap, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getErrorMessage } from "@/services/errors";
import type {
  ProgrammeLookupsDto,
  ProgrammeTableRowDto,
} from "@/services/programmes-api";
import {
  EducationLevel,
  ProgrammeMode,
  ProgrammeStatus,
} from "@/services/types/enums";
import {
  useCreateProgramme,
  useUpdateProgramme,
} from "../hooks/use-programmes";
import {
  EDUCATION_LEVEL_OPTIONS,
  getEducationLevelLabel,
  getProgrammeStatusMeta,
  PROGRAMME_STATUS_OPTIONS,
} from "../lib/programme-labels";

interface ProgrammeFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  programme?: ProgrammeTableRowDto | null;
  lookups?: ProgrammeLookupsDto;
}

const LABEL_CLASS = "text-xs font-semibold text-foreground";
const INPUT_CLASS = "h-11 w-full rounded-xl border-border bg-background px-3.5 text-sm font-normal";
const SELECT_TRIGGER_CLASS = "w-full rounded-xl border-border bg-background px-3.5 text-sm font-normal hover:bg-muted/40";

export function ProgrammeFormModal({
  open,
  onOpenChange,
  programme,
  lookups,
}: ProgrammeFormModalProps) {
  if (!open) return null;

  const formKey = programme
    ? `edit-${programme.id}`
    : "create-programme";

  return (
    <ProgrammeFormModalInner
      key={formKey}
      open={open}
      onOpenChange={onOpenChange}
      programme={programme}
      lookups={lookups}
    />
  );
}

function ProgrammeFormModalInner({
  open,
  onOpenChange,
  programme,
  lookups,
}: ProgrammeFormModalProps) {
  const isEditing = Boolean(programme);
  const createMutation = useCreateProgramme();
  const updateMutation = useUpdateProgramme();
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const [universityId, setUniversityId] = useState<string>(
    programme ? programme.universityId : "",
  );
  const [name, setName] = useState(programme?.name ?? "");
  const [code, setCode] = useState(programme?.code ?? "");
  const [educationLevel, setEducationLevel] = useState<EducationLevel>(
    programme?.educationLevel ?? EducationLevel.UnderGraduate,
  );
  const [fieldOfStudyId, setFieldOfStudyId] = useState<string>(
    programme?.fieldOfStudyId ? String(programme.fieldOfStudyId) : "none",
  );
  const [durationYears, setDurationYears] = useState(
    programme?.durationYears !== null && programme?.durationYears !== undefined
      ? String(programme.durationYears)
      : "",
  );
  const [status, setStatus] = useState<ProgrammeStatus>(
    programme?.status ?? ProgrammeStatus.Active,
  );

  const [errors, setErrors] = useState<Record<string, string>>({});

  const clearError = (field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const selectedUniversity = (lookups?.universities ?? []).find(
    (u) => u.id === universityId,
  );
  const selectedField = (lookups?.fieldsOfStudy ?? []).find(
    (f) => String(f.id) === fieldOfStudyId,
  );
  const selectedLevelLabel = getEducationLevelLabel(educationLevel);
  const selectedStatusLabel = getProgrammeStatusMeta(status).label;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const nextErrors: Record<string, string> = {};
    const trimmedName = name.trim();
    if (!trimmedName) {
      nextErrors.name = "Programme name is required.";
    }

    if (lookups?.isSuperAdmin && !universityId) {
      nextErrors.universityId = "Please select a university.";
    }

    const parsedDuration = durationYears.trim()
      ? Number(durationYears)
      : null;
    if (
      parsedDuration !== null &&
      (Number.isNaN(parsedDuration) || parsedDuration < 0.5 || parsedDuration > 15)
    ) {
      nextErrors.durationYears = "Duration must be between 0.5 and 15 years.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error(Object.values(nextErrors)[0]);
      return;
    }
    setErrors({});

    const commonPayload = {
      name: trimmedName,
      code: code.trim() || null,
      educationLevel,
      fieldOfStudyId: fieldOfStudyId !== "none" ? Number(fieldOfStudyId) : null,
      durationYears: parsedDuration,
      programMode: programme?.programMode ?? ProgrammeMode.FullTime,
      tuitionFee: programme?.tuitionFee ?? null,
      degreeAwarded: programme?.degreeAwarded ?? null,
      eligibilityCriteria: programme?.eligibilityCriteria ?? null,
      status,
    };

    try {
      if (isEditing && programme) {
        await updateMutation.mutateAsync({
          id: programme.id,
          payload: {
            ...commonPayload,
            universityId: lookups?.isSuperAdmin ? universityId : undefined,
          },
        });
        toast.success("Programme updated successfully.");
      } else {
        await createMutation.mutateAsync({
          ...commonPayload,
          universityId: lookups?.isSuperAdmin ? universityId : undefined,
        });
        toast.success("Programme created successfully.");
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save programme."));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full sm:max-w-[680px] max-h-[92vh] overflow-y-auto rounded-[14px] p-6 sm:p-8 bg-card text-card-foreground border border-border shadow-2xl">
        {/* Centered Header matching Student Batches modal */}
        <div className="flex flex-col items-center text-center gap-1.5">
          <div className="relative flex size-12 items-center justify-center rounded-2xl bg-brand/10 text-brand dark:bg-brand/20">
            <GraduationCap className="size-7" />
            <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-xs">
              <BookOpen className="size-3" />
            </span>
          </div>
          <h2 className="mt-0.5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {isEditing ? "Edit Programme" : "Add Programme"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isEditing
              ? "Update programme details, academic level, and status."
              : `New degree or academic programme in ${selectedUniversity?.name || "Institution"}`}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 flex flex-col gap-4">
          {lookups?.isSuperAdmin && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="prog-university" className={LABEL_CLASS}>
                University *
              </Label>
              <Select
                value={universityId}
                onValueChange={(v) => {
                  setUniversityId(v ?? "");
                  clearError("universityId");
                }}
              >
                <SelectTrigger
                  id="prog-university"
                  size="lg"
                  aria-invalid={Boolean(errors.universityId)}
                  className={SELECT_TRIGGER_CLASS}
                >
                  <SelectValue placeholder="Select university">
                    {selectedUniversity?.name || "Select university"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {lookups.universities.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.universityId && (
                <p className="text-xs font-medium text-destructive">{errors.universityId}</p>
              )}
            </div>
          )}

          {/* Programme Name (own line) */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="prog-name" className={LABEL_CLASS}>
              Programme Name *
            </Label>
            <Input
              id="prog-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearError("name");
              }}
              placeholder="e.g. B.Tech Computer Science"
              maxLength={250}
              aria-invalid={Boolean(errors.name)}
              className={INPUT_CLASS}
              required
            />
            {errors.name && (
              <p className="text-xs font-medium text-destructive">{errors.name}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="prog-code" className={LABEL_CLASS}>
              Code
            </Label>
            <Input
              id="prog-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. BTECH-CS"
              maxLength={50}
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="prog-level" className={LABEL_CLASS}>
                Education Level
              </Label>
              <Select
                value={String(educationLevel)}
                onValueChange={(v) => setEducationLevel(Number(v) as EducationLevel)}
              >
                <SelectTrigger id="prog-level" size="lg" className={SELECT_TRIGGER_CLASS}>
                  <SelectValue placeholder="Select Level">
                    {selectedLevelLabel}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {EDUCATION_LEVEL_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={String(opt.value)}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="prog-field" className={LABEL_CLASS}>
                Field of Study
              </Label>
              <Select
                value={fieldOfStudyId}
                onValueChange={(v) => setFieldOfStudyId(v ?? "none")}
              >
                <SelectTrigger id="prog-field" size="lg" className={SELECT_TRIGGER_CLASS}>
                  <SelectValue placeholder="Select Field of Study">
                    {selectedField ? selectedField.name : "None"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {(lookups?.fieldsOfStudy ?? []).map((f) => (
                    <SelectItem key={f.id} value={String(f.id)}>
                      {f.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="prog-duration" className={LABEL_CLASS}>
                Duration (Years)
              </Label>
              <Input
                id="prog-duration"
                type="number"
                step="0.5"
                min="0.5"
                max="15"
                value={durationYears}
                onChange={(e) => {
                  setDurationYears(e.target.value);
                  clearError("durationYears");
                }}
                placeholder="e.g. 4"
                aria-invalid={Boolean(errors.durationYears)}
                className={INPUT_CLASS}
              />
              {errors.durationYears && (
                <p className="text-xs font-medium text-destructive">{errors.durationYears}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="prog-status" className={LABEL_CLASS}>
                Status
              </Label>
              <Select
                value={String(status)}
                onValueChange={(v) => setStatus(Number(v) as ProgrammeStatus)}
              >
                <SelectTrigger id="prog-status" size="lg" className={SELECT_TRIGGER_CLASS}>
                  <SelectValue placeholder="Select Status">
                    {selectedStatusLabel}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {PROGRAMME_STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={String(opt.value)}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Footer matching Student Batches modal */}
          <div className="mt-1 flex items-center justify-between gap-3 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
              className="h-11 rounded-full px-6 text-sm font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="h-11 rounded-full bg-brand px-8 text-sm font-semibold text-white shadow-md hover:bg-brand/90 cursor-pointer"
            >
              {isSaving && <Loader2 className="mr-2 size-4 animate-spin" />}
              {isSaving
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Add Programme"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
