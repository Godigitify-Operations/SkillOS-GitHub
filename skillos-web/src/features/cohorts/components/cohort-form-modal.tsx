"use client";

import { useEffect, useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ChevronDown, Code2, Laptop, X } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Field, fieldAria } from "@/components/form/field";
import { applyApiFieldErrors } from "@/components/form/api-field-errors";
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
  type CohortListItemDto,
} from "@/services/cohorts-api";
import { getErrorMessage } from "@/services/errors";
import { formatLocalDate } from "@/lib/date-format";
import { useCohortDetail, useCohortLookups } from "../data/queries";
import { useCreateCohortMutation, useUpdateCohortMutation } from "../data/mutations";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cohort?: CohortDetailDto | CohortListItemDto | null;
  onSuccess?: () => void;
}

const MAX_SEMESTER = 12;
const SEMESTER_OPTIONS = Array.from({ length: MAX_SEMESTER }, (_, i) => i + 1);

function toDateInput(iso?: string | null): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

function parseLocalDate(ymd?: string): Date | undefined {
  if (!ymd) return undefined;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!match) return undefined;
  const parsed = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

function buildSemesterRange(upToSemester: number): number[] {
  if (upToSemester < 1) return [];
  const clamped = Math.min(upToSemester, MAX_SEMESTER);
  return Array.from({ length: clamped }, (_, i) => i + 1);
}

function getInitialSemesters(cohort?: CohortDetailDto | CohortListItemDto | null): number[] {
  if (!cohort) return [];
  if (cohort.semesters && cohort.semesters.length > 0) {
    return [...new Set(cohort.semesters)].sort((a, b) => a - b);
  }
  return cohort.currentSemester ? [cohort.currentSemester] : [];
}

function createCohortFormSchema(isEditing: boolean, today: string) {
  return z
    .object({
      programmeId: z.string().min(1, "Program is required."),
      name: z
        .string()
        .trim()
        .min(1, "Batch / Cohort name is required.")
        .max(200, "Batch / Cohort name must be at most 200 characters."),
      code: z
        .string()
        .trim()
        .min(1, "Batch / Cohort code is required.")
        .max(50, "Batch / Cohort code must be at most 50 characters."),
      maxSeats: z
        .string()
        .trim()
        .refine(
          (val) => !val || (Number.isInteger(Number(val)) && Number(val) >= 1),
          "Max student capacity must be at least 1.",
        ),
      startDate: z
        .string()
        .min(1, "Start date is required.")
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Please enter a valid date."),
      endDate: z
        .string()
        .min(1, "End date is required.")
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Please enter a valid date."),
      semesters: z.array(z.number().int().min(1).max(MAX_SEMESTER)),
    })
    .refine((data) => !data.startDate || !data.endDate || data.endDate > data.startDate, {
      message: "End date must be after start date.",
      path: ["endDate"],
    });
}

type CohortFormValues = z.infer<ReturnType<typeof createCohortFormSchema>>;

const API_FIELDS: readonly (keyof CohortFormValues)[] = [
  "programmeId",
  "name",
  "code",
  "maxSeats",
  "startDate",
  "endDate",
  "semesters",
];

const LABEL_CLASS = "text-[11px] font-bold uppercase tracking-wider text-foreground";
const ERROR_CLASS = "text-xs text-rose-600 dark:text-rose-400";

export function CohortFormModal({ open, onOpenChange, cohort, onSuccess }: Props) {
  const isEditing = Boolean(cohort);
  const today = formatLocalDate(new Date());
  const { data: lookups } = useCohortLookups();
  const {
    data: fullCohort,
    isLoading: isDetailLoading,
    isError: isDetailError,
  } = useCohortDetail(open && cohort?.id ? cohort.id : "");
  const detailCohort = fullCohort ?? cohort;
  const createMutation = useCreateCohortMutation();
  const updateMutation = useUpdateCohortMutation();

  const schema = useMemo(() => createCohortFormSchema(isEditing, today), [isEditing, today]);

  const form = useForm<CohortFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      programmeId: detailCohort?.programmeId?.toString() ?? "",
      name: detailCohort?.name ?? "",
      code: detailCohort?.code ?? "",
      maxSeats: detailCohort?.maxSeats?.toString() ?? "",
      startDate: toDateInput(detailCohort?.startDate),
      endDate: toDateInput(detailCohort?.endDate),
      semesters: getInitialSemesters(detailCohort),
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      programmeId: detailCohort?.programmeId?.toString() ?? "",
      name: detailCohort?.name ?? "",
      code: detailCohort?.code ?? "",
      maxSeats: detailCohort?.maxSeats?.toString() ?? "",
      startDate: toDateInput(detailCohort?.startDate),
      endDate: toDateInput(detailCohort?.endDate),
      semesters: getInitialSemesters(detailCohort),
    });
  }, [open, detailCohort, form]);

  const defaultUniversity =
    lookups?.universities.find((u) => u.programmes.length > 0) ?? lookups?.universities?.[0];

  const selectedUniversity = detailCohort?.universityId
    ? lookups?.universities.find((u) => u.id === detailCohort.universityId) ?? defaultUniversity
    : defaultUniversity;

  const allProgrammes = (lookups?.universities ?? []).flatMap((u) =>
    u.programmes.map((p) => ({ ...p, universityId: u.id })),
  );
  const programmes =
    selectedUniversity && selectedUniversity.programmes.length > 0
      ? selectedUniversity.programmes.map((p) => ({ ...p, universityId: selectedUniversity.id }))
      : allProgrammes;

  const watchedStartDate = form.watch("startDate");
  const watchedProgrammeId = form.watch("programmeId");
  const selectedProgramme = programmes.find((p) => String(p.id) === watchedProgrammeId);
  const maxProgrammeSemester = selectedProgramme?.maxSemesters ?? MAX_SEMESTER;
  const semesterOptions = Array.from({ length: maxProgrammeSemester }, (_, i) => i + 1);
  const effectiveUniversityId = selectedProgramme?.universityId ?? selectedUniversity?.id ?? "";

  const onSubmit = async (values: CohortFormValues) => {
    const existingDetail = fullCohort ?? (cohort && "issueCertificate" in cohort ? cohort : null);
    if (isEditing && !existingDetail) {
      toast.error("Unable to load batch details. Please close and try again.");
      return;
    }
    const startIso = new Date(values.startDate).toISOString();
    const endIso = new Date(values.endDate).toISOString();
    const sortedSemesters = [...new Set(values.semesters)].sort((a, b) => a - b);

    const basePayload = {
      name: values.name.trim(),
      code: values.code.trim(),
      description: existingDetail?.description ?? undefined,
      startDate: startIso,
      endDate: endIso,
      timezone: detailCohort?.timezone ?? "Asia/Kolkata",
      deliveryMode: detailCohort?.deliveryMode ?? CohortDeliveryMode.Online,
      visibility: detailCohort?.visibility ?? CohortVisibility.Private,
      maxSeats: values.maxSeats ? Number(values.maxSeats) : null,
      minSeats: existingDetail?.minSeats ?? null,
      leadInstructorId: existingDetail?.leadInstructorId ?? null,
      status: detailCohort?.status ?? CohortStatus.Open,
      universityId: effectiveUniversityId || null,
      programmeId: values.programmeId ? Number(values.programmeId) : null,
      startYear:
        existingDetail?.startYear ??
        (values.startDate ? new Date(values.startDate).getFullYear() : null),
      endYear:
        existingDetail?.endYear ??
        (values.endDate ? new Date(values.endDate).getFullYear() : null),
      department: existingDetail?.department ?? null,
      section: existingDetail?.section ?? null,
      currentSemester: sortedSemesters.length > 0 ? sortedSemesters[0] : null,
      semesters: sortedSemesters,
      courseId: existingDetail?.courseId ?? null,
      slug: existingDetail?.slug ?? null,
      price: existingDetail?.price ?? null,
      currency: existingDetail?.currency ?? null,
      enrollmentOpensAt: existingDetail?.enrollmentOpensAt ?? null,
      enrollmentClosesAt: existingDetail?.enrollmentClosesAt ?? null,
      refundPolicy: existingDetail?.refundPolicy ?? null,
      liveSessionLink: existingDetail?.liveSessionLink ?? null,
      communityLink: existingDetail?.communityLink ?? null,
      issueCertificate: existingDetail?.issueCertificate ?? false,
    };

    try {
      if (isEditing && detailCohort) {
        await updateMutation.mutateAsync({ id: detailCohort.id, ...basePayload });
        toast.success("Batch updated successfully.");
      } else {
        await createMutation.mutateAsync({ cohortType: CohortType.University, ...basePayload });
        toast.success("Academic batch created successfully.");
      }
      onSuccess?.();
      onOpenChange(false);
    } catch (err: unknown) {
      applyApiFieldErrors(err, form.setError, API_FIELDS);
      toast.error(getErrorMessage(err, "Failed to save batch."));
    }
  };

  const { errors } = form.formState;
  const isPending = createMutation.isPending || updateMutation.isPending || (isEditing && isDetailLoading) || (isEditing && isDetailError);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full sm:max-w-[512px] max-h-[90vh] overflow-y-auto rounded-[14px] p-6 sm:p-9 bg-card text-card-foreground border border-border shadow-2xl">
        {/* Centered Header matching Figma 1368:1806 */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="relative flex size-14 items-center justify-center rounded-2xl bg-brand/10 text-brand dark:bg-brand/20">
            <Laptop className="size-8" />
            <span className="absolute -right-1.5 -top-1.5 flex size-6 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-xs">
              <Code2 className="size-3.5" />
            </span>
          </div>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
            {isEditing ? "Edit Academic Batch" : "Create Academic Batch"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isEditing ? "Update Student Batch/Cohort" : "New Student Batch/Cohort"} in{" "}
            {selectedUniversity?.name || "Institution"}
          </p>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="mt-6 flex flex-col gap-5">
          {/* Program Name */}
          <Field
            label="Program Name"
            htmlFor="cohort-programmeId"
            error={errors.programmeId?.message}
            className="gap-1.5"
            labelClassName={LABEL_CLASS}
            errorClassName={ERROR_CLASS}
          >
            <Controller
              control={form.control}
              name="programmeId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={(v) => field.onChange(v ?? "")}>
                  <SelectTrigger
                    id="cohort-programmeId"
                    {...fieldAria("cohort-programmeId", errors.programmeId?.message)}
                    className="h-11 w-full rounded-xl border-border text-sm"
                  >
                    <SelectValue placeholder="Select Program">
                      {selectedProgramme?.name || "Select Program"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {programmes.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-muted-foreground">No programs available</div>
                    ) : (
                      programmes.map((p) => (
                        <SelectItem key={p.id} value={String(p.id)}>
                          {p.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>

          {/* Cohort Code */}
          <Field
            label="Cohort Code"
            htmlFor="cohort-code"
            error={errors.code?.message}
            className="gap-1.5"
            labelClassName={LABEL_CLASS}
            errorClassName={ERROR_CLASS}
          >
            <Input
              id="cohort-code"
              maxLength={50}
              placeholder="eg- CSE-2026-A"
              className="h-11 w-full rounded-xl border-border text-sm"
              {...fieldAria("cohort-code", errors.code?.message)}
              {...form.register("code")}
            />
          </Field>

          {/* Batch + Max Student Capacity */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Batch"
              htmlFor="cohort-name"
              error={errors.name?.message}
              className="gap-1.5"
              labelClassName={LABEL_CLASS}
              errorClassName={ERROR_CLASS}
            >
              <Input
                id="cohort-name"
                maxLength={200}
                placeholder="Enter Batch/ Cohort Name"
                className="h-11 w-full rounded-xl border-border text-sm"
                {...fieldAria("cohort-name", errors.name?.message)}
                {...form.register("name")}
              />
            </Field>

            <Field
              label="Max Student Capacity"
              htmlFor="cohort-maxSeats"
              error={errors.maxSeats?.message}
              className="gap-1.5"
              labelClassName={LABEL_CLASS}
              errorClassName={ERROR_CLASS}
            >
              <Input
                id="cohort-maxSeats"
                type="number"
                min={1}
                placeholder="eg- 100"
                className="h-11 w-full rounded-xl border-border text-sm"
                {...fieldAria("cohort-maxSeats", errors.maxSeats?.message)}
                {...form.register("maxSeats")}
              />
            </Field>
          </div>

          {/* Start Date + End Date */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Start Date"
              htmlFor="cohort-startDate"
              error={errors.startDate?.message}
              className="gap-1.5"
              labelClassName={LABEL_CLASS}
              errorClassName={ERROR_CLASS}
            >
              <Controller
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <DatePicker
                    id="cohort-startDate"
                    date={parseLocalDate(field.value)}
                    onDateChange={(d) => field.onChange(d ? formatLocalDate(d) : "")}
                    maxDate={new Date(2099, 11, 31)}
                    maxYear={2099}
                    placeholder="Select start date"
                    className="h-11 rounded-xl border-border text-sm"
                    aria-label="Start Date"
                    {...fieldAria("cohort-startDate", errors.startDate?.message)}
                  />
                )}
              />
            </Field>

            <Field
              label="End Date"
              htmlFor="cohort-endDate"
              error={errors.endDate?.message}
              className="gap-1.5"
              labelClassName={LABEL_CLASS}
              errorClassName={ERROR_CLASS}
            >
              <Controller
                control={form.control}
                name="endDate"
                render={({ field }) => (
                  <DatePicker
                    id="cohort-endDate"
                    date={parseLocalDate(field.value)}
                    onDateChange={(d) => field.onChange(d ? formatLocalDate(d) : "")}
                    minDate={parseLocalDate(watchedStartDate) ?? (isEditing ? undefined : parseLocalDate(today))}
                    maxDate={new Date(2099, 11, 31)}
                    maxYear={2099}
                    placeholder="Select end date"
                    className="h-11 rounded-xl border-border text-sm"
                    aria-label="End Date"
                    {...fieldAria("cohort-endDate", errors.endDate?.message)}
                  />
                )}
              />
            </Field>
          </div>

          {/* Semesters (Selecting Sem N selects Sem 1 through Sem N) */}
          <Field
            label="Semesters"
            htmlFor="cohort-semesters"
            error={errors.semesters?.message}
            className="gap-1.5"
            labelClassName={LABEL_CLASS}
            errorClassName={ERROR_CLASS}
          >
            <Controller
              control={form.control}
              name="semesters"
              render={({ field }) => {
                const selected = field.value ?? [];
                const maxSelected = selected.length > 0 ? Math.max(...selected) : 0;
                const selectUpToSemester = (sem: number) => {
                  field.onChange(buildSemesterRange(sem));
                };

                return (
                  <div className="flex flex-col gap-2">
                    <Popover>
                      <PopoverTrigger
                        id="cohort-semesters"
                        type="button"
                        {...fieldAria("cohort-semesters", errors.semesters?.message)}
                        className="flex h-11 w-full items-center justify-between rounded-xl border border-border bg-transparent px-3 text-sm text-foreground transition-colors hover:bg-muted/30 cursor-pointer"
                      >
                        <span className={selected.length === 0 ? "text-muted-foreground" : "truncate"}>
                          {selected.length === 0
                            ? "Select Semesters"
                            : selected.length === 1
                              ? `Sem ${selected[0]}`
                              : `Sem ${selected[0]} – Sem ${maxSelected} (${selected.length} semesters)`}
                        </span>
                        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                      </PopoverTrigger>
                      <PopoverContent align="start" className="w-[var(--anchor-width,320px)] p-2">
                        <div className="flex items-center justify-between border-b border-border/60 px-2 pb-2">
                          <span className="text-xs font-semibold text-muted-foreground">
                            {selected.length === 0
                              ? "Select highest semester"
                              : `Sem 1 – ${maxSelected} selected`}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => field.onChange([...semesterOptions])}
                              className="text-xs font-semibold text-brand hover:underline cursor-pointer"
                            >
                              Select all
                            </button>
                            {selected.length > 0 && (
                              <button
                                type="button"
                                onClick={() => field.onChange([])}
                                className="text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-1 pt-1">
                          {semesterOptions.map((sem) => {
                            const checked = selected.includes(sem);
                            return (
                              <label
                                key={sem}
                                className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-muted/50 cursor-pointer"
                              >
                                <Checkbox
                                  checked={checked}
                                  onCheckedChange={() => selectUpToSemester(sem)}
                                />
                                <span>Semester {sem}</span>
                              </label>
                            );
                          })}
                        </div>
                      </PopoverContent>
                    </Popover>

                    {selected.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {selected.map((sem) => (
                          <span
                            key={sem}
                            className="inline-flex items-center gap-1 rounded-md bg-brand-tint px-2 py-0.5 text-xs font-semibold text-brand"
                          >
                            Sem {sem}
                            <button
                              type="button"
                              aria-label={`Remove Semester ${sem}`}
                              onClick={() => selectUpToSemester(sem - 1)}
                              className="rounded-sm p-0.5 hover:bg-brand/15 cursor-pointer"
                            >
                              <X className="size-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }}
            />
          </Field>

          {/* Footer */}
          <div className="mt-2 flex items-center justify-between gap-3 border-t border-border pt-5">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="h-11 rounded-full px-6 text-sm font-semibold"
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
