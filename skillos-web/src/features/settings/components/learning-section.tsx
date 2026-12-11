"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { comingSoon } from "@/lib/coming-soon";
import { STUDENT_SKILL_PASSPORT_PATH } from "@/lib/routes";
import { SkillChipIcon } from "@/features/skill-passport/components/skill-chip-icon";
import {
  isUniversityStudentProfile,
  useCoursesForStage,
  useOnboardingOptions,
  useOnboardingProfile,
  useSaveOnboardingStepMutation,
} from "@/features/onboarding/data/queries";
import { Field, fieldAria } from "@/components/form/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CompleteOnboardingPayload } from "@/features/onboarding/schemas/onboarding";
import type { OnboardingOptionsData } from "@/services/app-onboarding-api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DotPill } from "@/components/shared/status-pill";
import { QueryErrorState } from "@/components/shared/query-error-state";
import { MultiSelect } from "@/components/form/multi-select";
import { UnsavedChangesBar } from "@/components/form/unsaved-changes-bar";
import { CONTROL_SIZE, SECTION_CARD, SettingsSectionSkeleton } from "./settings-parts";

interface LearningForm {
  stage: string;
  customStage: string;
  course: string;
  language: string;
  targetRoles: string[];
}

function fromProfile(p: CompleteOnboardingPayload | null | undefined): LearningForm {
  return {
    stage: p?.stage ?? "",
    customStage: p?.customStage ?? "",
    course: p?.course ?? "",
    language: p?.language ?? "",
    targetRoles: p?.targetRoles ?? [],
  };
}

/** Options from the server, plus the saved value if the server no longer lists it. */
function withCurrent(options: string[], current: string): string[] {
  return current && !options.includes(current) ? [current, ...options] : options;
}

function withCurrentAll(options: string[], current: string[]): string[] {
  return [...current.filter((c) => !options.includes(c)), ...options];
}

function sameForm(a: LearningForm, b: LearningForm): boolean {
  return (
    a.stage === b.stage &&
    a.customStage.trim() === b.customStage.trim() &&
    a.course === b.course &&
    a.language === b.language &&
    a.targetRoles.length === b.targetRoles.length &&
    a.targetRoles.every((r, i) => r === b.targetRoles[i])
  );
}

const ASSESSMENT_LABEL: Record<string, string> = {
  completed: "Completed",
  started: "Started, not finished",
  skipped: "Skipped",
};

function LearningForm({
  profile,
  options,
}: {
  profile: CompleteOnboardingPayload | null;
  options: OnboardingOptionsData | null;
}) {
  const ids = { stage: useId(), custom: useId(), course: useId(), language: useId(), rolesLabel: useId() };
  const [base, setBase] = useState<LearningForm>(() => fromProfile(profile));
  const [form, setForm] = useState<LearningForm>(base);
  const save = useSaveOnboardingStepMutation();
  const courses = useCoursesForStage(form.stage || undefined);

  // Campus learners' stage and programme come from their institute, not from them.
  const managed = isUniversityStudentProfile(profile);
  const stages = withCurrent(options?.educationStages ?? [], form.stage);
  const courseOptions = withCurrent(
    courses.data ?? options?.coursesByStage?.[form.stage] ?? [],
    form.course,
  );
  const languages = withCurrent(options?.learningLanguages ?? [], form.language);
  // MultiSelect only shows values it has options for, so keep saved roles the server no longer lists.
  const roleOptions = withCurrentAll(options?.targetRoles ?? [], form.targetRoles).map((r) => ({ value: r, label: r }));

  const managedHelp = managed ? "Set by your institute." : undefined;
  const courseHelp = managedHelp ?? (courses.isFetching ? "Loading courses…" : undefined);

  const dirty = !sameForm(form, base);
  const invalid =
    !form.stage ||
    (form.stage === "Other" && !form.customStage.trim()) ||
    !form.course ||
    !form.language ||
    form.targetRoles.length === 0;

  const onSave = async () => {
    if (invalid) {
      toast.error(
        form.targetRoles.length === 0
          ? "Pick at least one target role."
          : "Fill in your stage, course and coding language.",
      );
      return;
    }
    try {
      await save.mutateAsync({
        stage: form.stage,
        customStage: form.stage === "Other" ? form.customStage.trim() : undefined,
        course: form.course,
        language: form.language,
        targetRoles: form.targetRoles,
      });
      const saved = { ...form, customStage: form.customStage.trim() };
      setBase(saved);
      setForm(saved);
      toast.success("Learning profile saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "We couldn't save your learning profile.");
    }
  };

  return (
    <>
      <Card className={SECTION_CARD}>
        <CardHeader>
          <CardTitle>Learning profile</CardTitle>
          <CardDescription>From your onboarding. It shapes course recommendations and your dashboard.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
          <Field label="Education stage" htmlFor={ids.stage} description={managedHelp}>
            <Select
              value={form.stage || undefined}
              disabled={managed}
              onValueChange={(value) => value && setForm((f) => ({ ...f, stage: value, course: "" }))}
            >
              <SelectTrigger
                id={ids.stage}
                className={`${CONTROL_SIZE} w-full font-normal`}
                {...fieldAria(ids.stage, undefined, managedHelp)}
              >
                <SelectValue placeholder="Choose…" />
              </SelectTrigger>
              <SelectContent>
                {stages.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {form.stage === "Other" && (
            <Field label="Describe your stage" htmlFor={ids.custom}>
              <Input
                id={ids.custom}
                className={CONTROL_SIZE}
                value={form.customStage}
                maxLength={100}
                disabled={managed}
                onChange={(e) => setForm((f) => ({ ...f, customStage: e.target.value }))}
              />
            </Field>
          )}
          <Field label="Course" htmlFor={ids.course} description={courseHelp}>
            <Select
              value={form.course || undefined}
              disabled={managed || !form.stage}
              onValueChange={(value) => value && setForm((f) => ({ ...f, course: value }))}
            >
              <SelectTrigger
                id={ids.course}
                className={`${CONTROL_SIZE} w-full font-normal`}
                {...fieldAria(ids.course, undefined, courseHelp)}
              >
                <SelectValue placeholder="Choose…" />
              </SelectTrigger>
              <SelectContent>
                {courseOptions.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Preferred coding language" htmlFor={ids.language}>
            <Select
              value={form.language || undefined}
              onValueChange={(value) => value && setForm((f) => ({ ...f, language: value }))}
            >
              <SelectTrigger id={ids.language} className={`${CONTROL_SIZE} w-full font-normal`}>
                <SelectValue placeholder="Choose…" />
              </SelectTrigger>
              <SelectContent>
                {languages.map((l) => (
                  <SelectItem key={l} value={l}>
                    {l}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>

        <div className="flex flex-col gap-2">
          <div id={ids.rolesLabel} className="text-xs font-semibold text-slate-700">
            Target roles
          </div>
          <MultiSelect
            labelledBy={ids.rolesLabel}
            options={roleOptions}
            value={form.targetRoles}
            onChange={(targetRoles) => setForm((f) => ({ ...f, targetRoles }))}
            max={options?.maxTargetRoles}
            placeholder="Search roles to add"
          />
          {form.targetRoles.length === 0 && (
            <div role="alert" className="text-xs font-semibold text-destructive">
              Pick at least one target role.
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <div className="text-xs font-semibold text-slate-700">Skills you already have</div>
          <div className="flex flex-wrap items-center gap-2">
            {(profile?.skills ?? []).length === 0 ? (
              <span className="text-[13px] text-slate-500">None added yet.</span>
            ) : (
              profile!.skills!.map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700"
                >
                  <SkillChipIcon name={s} />
                  <span>{s}</span>
                </span>
              ))
            )}
            <Button variant="link" className="h-auto p-0 text-[13px] font-semibold" nativeButton={false} render={<Link href={STUDENT_SKILL_PASSPORT_PATH} />}>
              Manage on Skill Passport
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 px-4 py-3">
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-slate-900">Skill assessment</div>
            <div className="text-xs text-slate-500">
              {ASSESSMENT_LABEL[profile?.assessmentStatus ?? ""] ?? "Not taken"} · retake it to refresh your recommendations
            </div>
          </div>
          <Button variant="link" className="h-auto p-0 text-[13px] font-semibold" onClick={() => comingSoon("Retaking the skill assessment")}>
            Retake
          </Button>
        </div>
        </CardContent>
      </Card>

      {dirty && <UnsavedChangesBar onDiscard={() => setForm(base)} onSave={onSave} saving={save.isPending} />}
    </>
  );
}

export function LearningSection() {
  const profile = useOnboardingProfile();
  const options = useOnboardingOptions();

  if (profile.isPending || options.isPending) return <SettingsSectionSkeleton variant="learning" />;
  if (profile.isError) {
    return <QueryErrorState what="your learning profile" onRetry={() => profile.refetch()} isRetrying={profile.isFetching} />;
  }
  if (options.isError) {
    return <QueryErrorState what="learning options" onRetry={() => options.refetch()} isRetrying={options.isFetching} />;
  }

  return (
    <div className="flex flex-col gap-5">
      <LearningForm profile={profile.data ?? null} options={options.data ?? null} />
    </div>
  );
}
