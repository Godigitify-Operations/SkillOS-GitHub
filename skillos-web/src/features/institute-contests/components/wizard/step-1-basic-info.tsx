"use client";

import { useState } from "react";
import {
  Compass,
  FileText,
  FolderKanban,
  Plus,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { ContestInstitutionOption } from "@/services/institute-contests-api";
import {
  type CompetencyTier,
  type ContestWizardState,
  type WizardCohortOption,
  type WizardCourseOption,
  WIZARD_DOMAINS,
} from "./contest-wizard-types";

interface Step1Props {
  state: ContestWizardState;
  onChange: (patch: Partial<ContestWizardState>) => void;
  cohorts: WizardCohortOption[];
  cohortsLoading?: boolean;
  courses: WizardCourseOption[];
  coursesLoading?: boolean;
  hostInstitutionName: string;
  isAdminConsole?: boolean;
  institutions?: ContestInstitutionOption[];
  institutionsLoading?: boolean;
  globalLearnerCount?: number;
  allowPublicScope?: boolean;
  contestCodeEditable?: boolean;
  errors?: Record<string, string>;
}

const TIERS: CompetencyTier[] = ["Beginner", "Intermediate", "Advanced"];

export function Step1BasicInfo({
  state,
  onChange,
  cohorts,
  cohortsLoading,
  courses,
  coursesLoading,
  hostInstitutionName,
  isAdminConsole = false,
  institutions = [],
  institutionsLoading = false,
  globalLearnerCount = 0,
  allowPublicScope = false,
  contestCodeEditable = true,
  errors = {},
}: Step1Props) {
  const [customDomainInput, setCustomDomainInput] = useState("");

  const isGlobalContest = isAdminConsole && state.scope === "public";
  const selectedCohorts = cohorts.filter((c) =>
    state.selectedCohortIds.includes(c.id),
  );
  const totalTargeted = isGlobalContest
    ? globalLearnerCount
    : selectedCohorts.reduce((sum, c) => sum + c.enrolled, 0);
  const hostInitial = hostInstitutionName.trim().charAt(0).toUpperCase() || "I";

  const toggleDomain = (domain: string) => {
    onChange({
      domains: state.domains.includes(domain)
        ? state.domains.filter((d) => d !== domain)
        : [...state.domains, domain],
    });
  };

  const addCustomDomain = () => {
    const trimmed = customDomainInput.trim();
    if (!trimmed) return;
    if (!state.domains.some((d) => d.toLowerCase() === trimmed.toLowerCase())) {
      onChange({ domains: [...state.domains, trimmed] });
    }
    setCustomDomainInput("");
  };

  const customDomains = state.domains.filter(
    (d) => !(WIZARD_DOMAINS as readonly string[]).includes(d),
  );

  const toggleCohort = (cohortId: string) => {
    onChange({
      selectedCohortIds: state.selectedCohortIds.includes(cohortId)
        ? state.selectedCohortIds.filter((id) => id !== cohortId)
        : [...state.selectedCohortIds, cohortId],
    });
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left 8 Columns */}
      <div className="flex flex-col gap-5 lg:col-span-8">
        {/* Card 1: Identity & Description */}
        <section className="rounded-[18px] border border-[#EDEBF8] bg-white p-6 shadow-none">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-brand text-white">
              <Compass className="size-4" />
            </div>
            <div>
              <h2 className="text-[17px] font-bold text-foreground">Identity &amp; Description</h2>
              <p className="text-xs text-muted-foreground">
                Set a clear title, guidelines and execution environment for the contest.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-4">
            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="wiz-title" className="text-xs font-semibold text-foreground">
                  Contest Title <span className="text-rose-500">*</span>
                </Label>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {state.title.length} / 100
                </span>
              </div>
              <Input
                id="wiz-title"
                maxLength={100}
                value={state.title}
                onChange={(e) => onChange({ title: e.target.value })}
                placeholder="e.g., Annual Collegiate Coding Sprint 2026"
                aria-invalid={Boolean(errors.title)}
                className="mt-1.5 h-9 rounded-[10px] border-[#E3E0F3] bg-[#F9FBFF]"
              />
              {errors.title && (
                <p className="mt-1 text-xs font-medium text-rose-600">{errors.title}</p>
              )}
            </div>

            {contestCodeEditable && (
              <div>
                <Label htmlFor="wiz-contest-code" className="text-xs font-semibold text-foreground">
                  Contest Code <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="wiz-contest-code"
                  maxLength={40}
                  value={state.contestCode}
                  onChange={(e) => onChange({ contestCode: e.target.value.toUpperCase() })}
                  placeholder="e.g., CONTEST-25"
                  aria-invalid={Boolean(errors.contestCode)}
                  className="mt-1.5 h-9 rounded-[10px] border-[#E3E0F3] bg-[#F9FBFF] font-mono uppercase"
                />
                {errors.contestCode && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{errors.contestCode}</p>
                )}
                <p className="mt-1 text-[11px] text-muted-foreground">
                  This code must be unique. If it is already in use, change it here and try again.
                </p>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="wiz-guidelines" className="text-xs font-semibold text-foreground">
                  Participant Guidelines <span className="text-rose-500">*</span>
                </Label>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {state.guidelines.length} / 500
                </span>
              </div>
              <Textarea
                id="wiz-guidelines"
                maxLength={500}
                rows={3}
                value={state.guidelines}
                onChange={(e) => onChange({ guidelines: e.target.value })}
                placeholder="Welcome message, tie-breaking rules, or instructions..."
                aria-invalid={Boolean(errors.guidelines)}
                className="mt-1.5 rounded-xl text-sm"
              />
              {errors.guidelines && (
                <p className="mt-1 text-xs font-medium text-rose-600">{errors.guidelines}</p>
              )}
            </div>
          </div>
        </section>

        {/* Card 2: Curriculum Domain & Difficulty */}
        <section className="rounded-[18px] border border-[#EDEBF8] bg-white p-6 shadow-none">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-brand text-white">
              <FolderKanban className="size-4" />
            </div>
            <div>
              <h2 className="text-[17px] font-bold text-foreground">
                Curriculum Domain &amp; Difficulty
              </h2>
              <p className="text-xs text-muted-foreground">
                Choose subject domains and set the target competency level.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-4">
            <div>
              <Label className="text-xs font-semibold text-foreground">
                Course Name <span className="text-muted-foreground font-normal">(Optional)</span>
              </Label>
              <Select
                value={state.programmeCourseId ?? ""}
                onValueChange={(val) => {
                  const selected = courses.find((c) => c.id === val);
                  if (selected) {
                    onChange({ programmeCourseId: selected.id, courseName: selected.courseName });
                  }
                }}
                disabled={isAdminConsole && !state.universityId}
              >
                <SelectTrigger className="mt-1.5 h-10 w-full rounded-full text-sm">
                  <SelectValue
                    placeholder={
                      isAdminConsole && !state.universityId
                        ? "Select a specific institution to link a course"
                        : coursesLoading
                          ? "Loading courses..."
                          : "Select a course (optional)"
                    }
                  >
                    {courses.find((c) => c.id === state.programmeCourseId)?.label ??
                      (state.courseName || undefined)}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {courses.length === 0 ? (
                    <SelectItem value="general" disabled>
                      {coursesLoading ? "Loading courses..." : "No institute courses found"}
                    </SelectItem>
                  ) : (
                    courses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.label}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2.5">
              <Label className="text-xs font-semibold text-foreground">Subject Domains</Label>
              <div className="flex flex-wrap gap-2.5">
                {WIZARD_DOMAINS.map((domain) => {
                  const checked = state.domains.includes(domain);
                  return (
                    <label
                      key={domain}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-xs transition-colors",
                        checked
                          ? "border-brand/60 bg-brand-tint/70 font-semibold text-brand"
                          : "border-border bg-white font-medium text-muted-foreground hover:border-border hover:text-foreground",
                      )}
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => toggleDomain(domain)}
                        className="size-4 rounded-[5px] border-[1.5px] border-border bg-white data-checked:border-brand data-checked:bg-brand"
                      />
                      <span>{domain}</span>
                    </label>
                  );
                })}
                {customDomains.map((domain) => (
                  <span
                    key={domain}
                    className="inline-flex items-center gap-1.5 rounded-full border border-brand/60 bg-brand-tint/70 px-3.5 py-2 text-xs font-semibold text-brand"
                  >
                    <span>{domain}</span>
                    <button
                      type="button"
                      onClick={() => toggleDomain(domain)}
                      aria-label={`Remove ${domain}`}
                      className="rounded-full p-0.5 text-brand/70 hover:bg-brand/15 hover:text-brand cursor-pointer"
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Input
                  value={customDomainInput}
                  onChange={(e) => setCustomDomainInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustomDomain();
                    }
                  }}
                  placeholder="Add custom domain (e.g., SQL, Cloud, Cybersecurity)..."
                  className="h-9 max-w-sm rounded-full border-[#E3E0F3] bg-[#F9FBFF] px-4 text-xs"
                />
                <button
                  type="button"
                  onClick={addCustomDomain}
                  disabled={!customDomainInput.trim()}
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-brand/30 bg-brand-tint/60 px-3.5 text-xs font-semibold text-brand transition-colors hover:bg-brand-tint disabled:opacity-45 cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  Add
                </button>
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold text-foreground">Competency Tier</Label>
              <RadioGroup
                value={state.competencyTier}
                onValueChange={(value) => {
                  if (value === "Beginner" || value === "Intermediate" || value === "Advanced") {
                    onChange({ competencyTier: value });
                  }
                }}
                className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3"
              >
                {TIERS.map((tier) => {
                  const selected = state.competencyTier === tier;
                  return (
                    <label
                      key={tier}
                      className={cn(
                        "flex cursor-pointer items-center gap-2.5 rounded-full border px-4 py-2.5 text-xs font-semibold transition-all",
                        selected
                          ? "border-brand bg-brand-tint/75 text-brand shadow-2xs"
                          : "border-border bg-white text-muted-foreground hover:border-border hover:text-foreground",
                      )}
                    >
                      <RadioGroupItem
                        value={tier}
                        className={cn(
                          "size-4 shrink-0 border-[1.5px] bg-white data-checked:border-brand data-checked:bg-white [&_[data-slot=radio-group-indicator]]:size-full [&_[data-slot=radio-group-indicator]>span]:size-2 [&_[data-slot=radio-group-indicator]>span]:bg-brand",
                          selected ? "border-brand" : "border-border",
                        )}
                      />
                      <span>{tier}</span>
                    </label>
                  );
                })}
              </RadioGroup>
            </div>
          </div>
        </section>
      </div>

      {/* Right 4 Columns */}
      <div className="flex flex-col gap-5 lg:col-span-4">
        {/* Green Audience Footprint Card */}
        <Card className="relative gap-0 overflow-hidden rounded-[20px] border-0 bg-emerald-600 px-[18px] pt-[16px] pb-[16px] text-white ring-0 shadow-[0px_8px_24px_0px_rgba(20,157,74,0.18)]">
          {/* Figma Glow */}
          <div className="pointer-events-none absolute -top-2 -right-20 h-[122px] w-[187px] rounded-[80px] bg-emerald-300/35" />

          {/* Figma Certificate SVG */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/contests/audience-certificate.svg"
            alt=""
            width={68}
            height={68}
            className="pointer-events-none absolute top-5 right-2.5 size-[68px]"
          />

          <CardHeader className="relative z-10 gap-0 p-0">
            <CardTitle className="inline-flex items-center gap-2 text-base font-semibold leading-tight text-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/contests/audience-users.svg"
                alt=""
                width={24}
                height={24}
                className="size-6 shrink-0"
              />
              <span>Audience Footprint</span>
            </CardTitle>
          </CardHeader>

          <CardContent className="relative z-10 p-0 pt-2.5">
            <p className="text-[38px] leading-[44px] font-bold tracking-tight tabular-nums text-white">
              {totalTargeted}
            </p>
            <p className="mt-0.5 text-[13px] font-medium text-white/80">
              {isGlobalContest ? "Active learners platform-wide" : "Eligible students targeted"}
            </p>

            <div
              className={cn(
                "mt-4 bg-muted/50 px-3.5 py-2.5 text-slate-800",
                isGlobalContest ? "rounded-full" : "rounded-[14px]",
              )}
            >
              {isGlobalContest ? (
                <p className="text-[12px] font-semibold text-foreground">
                  Global scope — open to all learners across SkillOS
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {(selectedCohorts.length > 0
                    ? selectedCohorts.slice(0, 2)
                    : cohorts.slice(0, 2)
                  ).map((cohort, index) => (
                    <div key={cohort.id} className="min-w-0">
                      <p className="flex items-center gap-2 text-[13px] leading-tight font-bold text-foreground">
                        <span
                          className={cn(
                            "size-2.5 shrink-0 rounded-full",
                            index === 0 ? "bg-brand" : "bg-blue-600",
                          )}
                        />
                        <span className="truncate">{cohort.shortLabel}</span>
                      </p>
                      <p className="mt-0.5 truncate pl-[18px] text-[12px] font-medium text-muted-foreground">
                        {cohort.badgeNote}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Host Institution / Global Contest Target */}
        <Card className="gap-3.5 rounded-[18px] border border-[#EDEBF8] bg-white py-5 ring-0 shadow-none">
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 px-5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-brand text-white shadow-xs">
              <FileText className="size-4" />
            </div>
            <CardTitle className="text-[17px] font-bold text-foreground">
              {isAdminConsole ? "Contest Hosting Scope" : "Host Institution"}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 px-5">
            {isAdminConsole ? (
              <>
                <RadioGroup
                  value={state.scope === "private" ? "institution" : "global"}
                  onValueChange={(value) => {
                    if (value === "global") {
                      onChange({ universityId: null, selectedCohortIds: [], scope: "public", programmeCourseId: null, courseName: "" });
                    } else if (value === "institution") {
                      const firstId = institutions[0]?.id ?? null;
                      onChange({ universityId: firstId, selectedCohortIds: [], scope: "private", programmeCourseId: null, courseName: "" });
                    }
                  }}
                  className="flex flex-col gap-2"
                >
                  {[
                    {
                      id: "global",
                      title: "Global Contest",
                      subtitle: "Open to all learners across SkillOS",
                    },
                    {
                      id: "institution",
                      title: "Specific Institution",
                      subtitle: "Restrict to a single college & its cohorts",
                    },
                  ].map((option) => {
                    const selected =
                      option.id === "global" ? state.scope !== "private" : state.scope === "private";
                    return (
                      <label
                        key={option.id}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 rounded-[12px] border px-3.5 py-2.5 text-left transition-all",
                          selected
                            ? "border-[1.5px] border-brand bg-brand-tint/75"
                            : "border-transparent bg-muted/40 hover:border-border",
                        )}
                      >
                        <RadioGroupItem
                          value={option.id}
                          className={cn(
                            "size-[18px] shrink-0 border-[1.5px] bg-white data-checked:border-brand data-checked:bg-white [&_[data-slot=radio-group-indicator]]:size-full [&_[data-slot=radio-group-indicator]>span]:size-2.5 [&_[data-slot=radio-group-indicator]>span]:bg-brand",
                            selected ? "border-brand" : "border-border",
                          )}
                        />
                        <div className="min-w-0">
                          <p className="text-[13px] leading-tight font-bold text-foreground">
                            {option.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {option.subtitle}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </RadioGroup>

                {state.scope === "private" && (
                  <div>
                    <Label className="text-xs font-semibold text-foreground">
                      Select Institution
                    </Label>
                    {!institutionsLoading && institutions.length === 0 ? (
                      <p className="mt-1.5 rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2.5 text-xs text-muted-foreground">
                        No partner institutions exist yet. Create a partner institution first, or switch to Global Contest.
                      </p>
                    ) : (
                      <Select
                        value={state.universityId ?? ""}
                        onValueChange={(value) =>
                          onChange({ universityId: value, selectedCohortIds: [], scope: "private", programmeCourseId: null, courseName: "" })
                        }
                        disabled={institutionsLoading || institutions.length === 0}
                      >
                        <SelectTrigger className="mt-1.5 h-10 w-full !rounded-lg">
                          <SelectValue
                            placeholder={
                              institutionsLoading ? "Loading institutions..." : "Choose an institution"
                            }
                          >
                            {institutions.find((inst) => inst.id === state.universityId)?.name ??
                              (institutionsLoading ? "Loading institutions..." : "Choose an institution")}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {institutions.map((inst) => (
                            <SelectItem key={inst.id} value={inst.id}>
                              {inst.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="flex items-center gap-3 rounded-[12px] border border-border/70 bg-muted/40 px-3.5 py-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-brand-soft text-sm font-bold text-brand">
                  {hostInitial}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[13px] leading-tight font-bold text-foreground">
                    {hostInstitutionName}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    Host Institution
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Access & Contest Scope */}
        <Card className="gap-3.5 rounded-[18px] border border-[#EDEBF8] bg-white py-5 ring-0 shadow-none">
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 px-5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-brand text-white shadow-xs">
              <Trophy className="size-4" />
            </div>
            <CardTitle className="text-[17px] font-bold text-foreground">
              Access &amp; Contest Scope
            </CardTitle>
          </CardHeader>

          <CardContent className="px-5">
            <RadioGroup
              value={isAdminConsole ? (state.universityId ? "private" : "public") : state.scope}
              onValueChange={(value) => {
                if (value === "private" && !(isAdminConsole && !state.universityId)) {
                  onChange({ scope: "private" });
                } else if (
                  value === "public" &&
                  (allowPublicScope || isAdminConsole) &&
                  !(isAdminConsole && state.universityId)
                ) {
                  onChange({ scope: "public" });
                }
              }}
              className="flex flex-col gap-2.5"
            >
              {[
                {
                  id: "private" as const,
                  title: "Private to Host Institution",
                  subtitle:
                    isAdminConsole && !state.universityId
                      ? "Disabled for global contests"
                      : "Campus SSO required",
                },
                ...(allowPublicScope || isAdminConsole || state.scope === "public"
                  ? [
                      {
                        id: "public" as const,
                        title: "Public Invitational",
                        subtitle:
                          isAdminConsole && state.universityId
                            ? "Disabled when restricted to a specific institution"
                            : !allowPublicScope && !isAdminConsole
                              ? "Read-only (set by platform admin)"
                              : "External invite keys",
                      },
                    ]
                  : []),
              ].map((option) => {
                const isDisabled =
                  (isAdminConsole &&
                    ((option.id === "public" && Boolean(state.universityId)) ||
                      (option.id === "private" && !state.universityId))) ||
                  (!allowPublicScope && !isAdminConsole && option.id === "public");
                const selected =
                  (isAdminConsole ? (state.universityId ? "private" : "public") : state.scope) === option.id;
                return (
                  <label
                    key={option.id}
                    className={cn(
                      "flex items-center gap-3 rounded-[12px] border px-3.5 py-3 text-left transition-all",
                      isDisabled
                        ? "cursor-not-allowed border-transparent bg-muted/30 opacity-55"
                        : "cursor-pointer",
                      !isDisabled && selected
                        ? "border-[1.5px] border-brand bg-brand-tint/75"
                        : !isDisabled && "border-transparent bg-muted/40 hover:border-border",
                    )}
                  >
                    <RadioGroupItem
                      value={option.id}
                      disabled={isDisabled}
                      className={cn(
                        "size-[18px] shrink-0 border-[1.5px] bg-white data-checked:border-brand data-checked:bg-white [&_[data-slot=radio-group-indicator]]:size-full [&_[data-slot=radio-group-indicator]>span]:size-2.5 [&_[data-slot=radio-group-indicator]>span]:bg-brand",
                        selected ? "border-brand" : "border-border",
                      )}
                    />
                    <div className="min-w-0">
                      <p className="text-[13px] leading-tight font-bold text-foreground">
                        {option.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {option.subtitle}
                      </p>
                    </div>
                  </label>
                );
              })}
            </RadioGroup>
          </CardContent>
        </Card>

        {/* Target Student Cohorts */}
        <Card
          id="wiz-cohorts"
          className={cn(
            "gap-3.5 rounded-[18px] border bg-white py-5 ring-0 shadow-none",
            errors?.selectedCohortIds ? "border-destructive" : "border-[#EDEBF8]",
          )}
        >
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 px-5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-brand text-white shadow-xs">
              <Users className="size-4" />
            </div>
            <div>
              <CardTitle className="text-[17px] font-bold text-foreground">
                Target Student Cohorts
              </CardTitle>
              {errors?.selectedCohortIds && (
                <p className="mt-0.5 text-xs font-medium text-destructive">
                  {errors.selectedCohortIds}
                </p>
              )}
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-2.5 px-5">
            {isAdminConsole && !state.universityId ? (
              <p className="rounded-[12px] bg-muted/40 px-3.5 py-4 text-center text-xs text-muted-foreground">
                Global contest — open to all learners (no cohort restriction).
              </p>
            ) : cohortsLoading ? (
              <p className="rounded-[12px] bg-muted/40 px-3.5 py-4 text-center text-xs text-muted-foreground">
                Loading institute cohorts...
              </p>
            ) : cohorts.length === 0 ? (
              <p className="rounded-[12px] bg-muted/40 px-3.5 py-4 text-center text-xs text-muted-foreground">
                No cohorts found for this institution yet.
              </p>
            ) : (
              cohorts.map((cohort) => {
                const checked = state.selectedCohortIds.includes(cohort.id);
                return (
                  <label
                    key={cohort.id}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-[12px] border px-3.5 py-3 transition-colors",
                      checked
                        ? "border-brand/25 bg-brand-tint"
                        : "border-transparent bg-muted/40 hover:border-border",
                    )}
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggleCohort(cohort.id)}
                      className="size-[18px] shrink-0 rounded-[5px] border-[1.5px] border-muted-foreground/50 bg-white data-checked:border-brand data-checked:bg-brand"
                    />
                    <div className="min-w-0">
                      <p className="text-[13px] leading-tight font-bold text-foreground">
                        {cohort.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {cohort.badgeNote}
                      </p>
                    </div>
                  </label>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
