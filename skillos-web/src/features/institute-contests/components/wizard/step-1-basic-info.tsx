"use client";

import { useState } from "react";
import {
  Compass,
  FileText,
  FolderKanban,
  Info,
  Palette,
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
import {
  type CompetencyTier,
  type ContestWizardState,
  WIZARD_COHORTS,
  WIZARD_COURSES,
  WIZARD_DOMAINS,
} from "./contest-wizard-types";

interface Step1Props {
  state: ContestWizardState;
  onChange: (patch: Partial<ContestWizardState>) => void;
}

const AVAILABLE_ENVS = ["C++20", "Java", "Python", "JavaScript", "Go", "Rust"] as const;
const TIERS: CompetencyTier[] = ["Beginner", "Intermediate", "Advanced"];

export function Step1BasicInfo({ state, onChange }: Step1Props) {
  const [envInput, setEnvInput] = useState("");

  const selectedCohorts = WIZARD_COHORTS.filter((c) =>
    state.selectedCohortIds.includes(c.id),
  );
  const totalTargeted = selectedCohorts.reduce((sum, c) => sum + c.enrolled, 0);

  const toggleDomain = (domain: string) => {
    onChange({
      domains: state.domains.includes(domain)
        ? state.domains.filter((d) => d !== domain)
        : [...state.domains, domain],
    });
  };

  const toggleCohort = (cohortId: string) => {
    onChange({
      selectedCohortIds: state.selectedCohortIds.includes(cohortId)
        ? state.selectedCohortIds.filter((id) => id !== cohortId)
        : [...state.selectedCohortIds, cohortId],
    });
  };

  const removeEnv = (env: string) => {
    onChange({ environments: state.environments.filter((e) => e !== env) });
  };

  const addEnv = (env: string) => {
    const trimmed = env.trim();
    if (!trimmed) return;
    const exists = state.environments.some(
      (e) => e.toLowerCase() === trimmed.toLowerCase(),
    );
    if (!exists) {
      onChange({ environments: [...state.environments, trimmed] });
    }
    setEnvInput("");
  };

  const remainingPresetEnvs = AVAILABLE_ENVS.filter(
    (e) => !state.environments.some((curr) => curr.toLowerCase() === e.toLowerCase()),
  );

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left 8 Columns */}
      <div className="flex flex-col gap-5 lg:col-span-8">
        {/* Card 1: Identity & Description */}
        <section className="rounded-[18px] border border-[#EDEBF8] bg-white p-6 shadow-[0px_4px_16px_0px_rgba(77,51,204,0.06)]">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#3346C9] text-white">
              <Compass className="size-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-[#16163A]">Identity &amp; Description</h2>
              <p className="text-xs text-[#5B5F7A]">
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
                placeholder="e.g., Annual Collegiate Coding Sprint 2025"
                className="mt-1.5 h-10 rounded-xl"
              />
            </div>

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
                className="mt-1.5 rounded-xl text-sm"
              />
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <Label htmlFor="wiz-env-input" className="text-xs font-semibold text-foreground">
                  Execution Environment
                </Label>
                <Info className="size-3.5 text-muted-foreground" />
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 rounded-xl border border-input bg-background px-3 py-2 transition-colors focus-within:border-[#3346C9] focus-within:ring-2 focus-within:ring-[#3346C9]/15">
                {state.environments.map((env) => (
                  <span
                    key={env}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE3FD] bg-[#ECF1FE]/80 px-3 py-1 text-xs font-semibold text-[#3346C9]"
                  >
                    <span>{env}</span>
                    <button
                      type="button"
                      onClick={() => removeEnv(env)}
                      aria-label={`Remove ${env}`}
                      className="rounded-full p-0.5 text-[#3346C9]/70 transition-colors hover:bg-[#3346C9]/15 hover:text-[#3346C9] cursor-pointer"
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}

                <input
                  id="wiz-env-input"
                  type="text"
                  value={envInput}
                  onChange={(e) => setEnvInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addEnv(envInput);
                    } else if (e.key === "Backspace" && !envInput && state.environments.length > 0) {
                      removeEnv(state.environments[state.environments.length - 1]);
                    }
                  }}
                  placeholder="Type language or tool & press Enter..."
                  className="min-w-[180px] flex-1 bg-transparent py-1 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
                />

                <div className="flex items-center gap-1.5">
                  {envInput.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => addEnv(envInput)}
                      className="inline-flex h-7 items-center gap-1 rounded-full bg-[#3346C9] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#2838A6] cursor-pointer"
                    >
                      <Plus className="size-3" />
                      Add
                    </button>
                  )}

                  {remainingPresetEnvs.length > 0 && (
                    <Select value="" onValueChange={(val) => val && addEnv(val)}>
                      <SelectTrigger className="h-7 w-auto gap-1 rounded-full border border-[#E2E4F0] bg-[#F7F8FE] px-2.5 text-xs font-medium text-[#5B5F7A] shadow-none hover:border-[#C5CAE6] hover:text-[#16163A]">
                        <SelectValue placeholder="Presets" />
                      </SelectTrigger>
                      <SelectContent align="end">
                        {remainingPresetEnvs.map((env) => (
                          <SelectItem key={env} value={env}>
                            {env}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Card 2: Curriculum Domain & Difficulty */}
        <section className="rounded-[18px] border border-[#EDEBF8] bg-white p-6 shadow-[0px_4px_16px_0px_rgba(77,51,204,0.06)]">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#3346C9] text-white">
              <FolderKanban className="size-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-[#16163A]">
                Curriculum Domain &amp; Difficulty
              </h2>
              <p className="text-xs text-[#5B5F7A]">
                Choose subject domains and set the target competency level.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-4">
            <div>
              <Label className="text-xs font-semibold text-foreground">
                Course Name <span className="text-rose-500">*</span>
              </Label>
              <Select
                value={state.courseName}
                onValueChange={(val) => val && onChange({ courseName: val })}
              >
                <SelectTrigger className="mt-1.5 h-10 w-full rounded-full text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {WIZARD_COURSES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {WIZARD_DOMAINS.slice(1).map((domain) => {
                const checked = state.domains.includes(domain);
                return (
                  <label
                    key={domain}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-xs transition-colors",
                      checked
                        ? "border-[#3346C9]/60 bg-[#ECF1FE]/70 font-semibold text-[#3346C9]"
                        : "border-[#E2E4F0] bg-white font-medium text-[#5B5F7A] hover:border-[#C5CAE6] hover:text-[#16163A]",
                    )}
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggleDomain(domain)}
                      className="size-4 rounded-[5px] border-[1.5px] border-[#B8BDD9] bg-white data-checked:border-[#3346C9] data-checked:bg-[#3346C9]"
                    />
                    <span>{domain}</span>
                  </label>
                );
              })}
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
                          ? "border-[#3346C9] bg-[#ECF1FE]/75 text-[#3346C9] shadow-2xs"
                          : "border-[#E2E4F0] bg-white text-[#5B5F7A] hover:border-[#C5CAE6] hover:text-[#16163A]",
                      )}
                    >
                      <RadioGroupItem
                        value={tier}
                        className={cn(
                          "size-4 shrink-0 border-[1.5px] bg-white data-checked:border-[#3346C9] data-checked:bg-white [&_[data-slot=radio-group-indicator]]:size-full [&_[data-slot=radio-group-indicator]>span]:size-2 [&_[data-slot=radio-group-indicator]>span]:bg-[#3346C9]",
                          selected ? "border-[#3346C9]" : "border-[#B8BDD9]",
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

        {/* Card 3: Contest Banner & Visual Identity */}
        <section className="rounded-[18px] border border-[#EDEBF8] bg-white p-6 shadow-[0px_4px_16px_0px_rgba(77,51,204,0.06)]">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#3346C9] text-white">
              <Palette className="size-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-[#16163A]">
                Contest Banner &amp; Visual Identity
              </h2>
              <p className="text-xs text-[#5B5F7A]">
                Add a series title and accent theme for branding across the portal.
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="wiz-series" className="text-xs font-semibold text-foreground">
                Series / Program Name
              </Label>
              <Input
                id="wiz-series"
                value={state.seriesName}
                onChange={(e) => onChange({ seriesName: e.target.value })}
                className="mt-1.5 h-10 rounded-xl"
              />
            </div>

            <div>
              <Label htmlFor="wiz-subtitle" className="text-xs font-semibold text-foreground">
                Contest Subtitle / Theme
              </Label>
              <Input
                id="wiz-subtitle"
                value={state.contestSubtitle}
                onChange={(e) => onChange({ contestSubtitle: e.target.value })}
                className="mt-1.5 h-10 rounded-xl"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Right 4 Columns */}
      <div className="flex flex-col gap-5 lg:col-span-4">
        {/* Green Audience Footprint Card */}
        <Card className="relative gap-0 overflow-hidden rounded-[20px] border-0 bg-[#149D4A] px-[18px] pt-[16px] pb-[16px] text-white ring-0 shadow-[0px_8px_24px_0px_rgba(20,157,74,0.18)]">
          {/* Figma Glow */}
          <div className="pointer-events-none absolute -top-2 -right-20 h-[122px] w-[187px] rounded-[80px] bg-[#96C7A9]/35" />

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
            <p className="mt-0.5 text-[13px] font-medium text-[#E4DEFF]">
              Eligible students targeted
            </p>

            <div className="mt-4 rounded-[14px] bg-[#F3F1FD] px-3.5 py-2.5 text-slate-800">
              <div className="grid grid-cols-2 gap-3">
                {(selectedCohorts.length > 0
                  ? selectedCohorts.slice(0, 2)
                  : WIZARD_COHORTS.slice(0, 2)
                ).map((cohort, index) => (
                  <div key={cohort.id} className="min-w-0">
                    <p className="flex items-center gap-2 text-[13px] leading-tight font-bold text-[#16163A]">
                      <span
                        className={cn(
                          "size-2.5 shrink-0 rounded-full",
                          index === 0 ? "bg-[#5B3CE8]" : "bg-[#1D5BF5]",
                        )}
                      />
                      <span className="truncate">{cohort.shortLabel}</span>
                    </p>
                    <p className="mt-0.5 truncate pl-[18px] text-[12px] font-medium text-[#5B5F7A]">
                      {cohort.badgeNote}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Host Institution */}
        <Card className="gap-3.5 rounded-[18px] border border-[#EDEBF8] bg-white py-5 ring-0 shadow-[0px_4px_16px_0px_rgba(77,51,204,0.06)]">
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 px-5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#3346C9] text-white shadow-xs">
              <FileText className="size-4" />
            </div>
            <CardTitle className="text-[15px] font-bold text-[#16163A]">
              Host Institution
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5">
            <div className="flex items-center gap-3 rounded-[12px] border border-[#EDEBF8]/70 bg-[#F7F8FE] px-3.5 py-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[#DFE4FC] text-sm font-bold text-[#3346C9]">
                T
              </div>
              <div className="min-w-0">
                <p className="truncate text-[13px] leading-tight font-bold text-[#16163A]">
                  Techlearns University
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[#5B5F7A]">
                  Faculty of Engineering &amp; Technology
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Access & Contest Scope */}
        <Card className="gap-3.5 rounded-[18px] border border-[#EDEBF8] bg-white py-5 ring-0 shadow-[0px_4px_16px_0px_rgba(77,51,204,0.06)]">
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 px-5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#3346C9] text-white shadow-xs">
              <Trophy className="size-4" />
            </div>
            <CardTitle className="text-[15px] font-bold text-[#16163A]">
              Access &amp; Contest Scope
            </CardTitle>
          </CardHeader>

          <CardContent className="px-5">
            <RadioGroup
              value={state.scope}
              onValueChange={(value) => {
                if (value === "private" || value === "public") {
                  onChange({ scope: value });
                }
              }}
              className="flex flex-col gap-2.5"
            >
              {[
                {
                  id: "private" as const,
                  title: "Private to Host Institution",
                  subtitle: "Campus SSO required",
                },
                {
                  id: "public" as const,
                  title: "Public Invitational",
                  subtitle: "External invite keys",
                },
              ].map((option) => {
                const selected = state.scope === option.id;
                return (
                  <label
                    key={option.id}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-[12px] border px-3.5 py-3 text-left transition-all",
                      selected
                        ? "border-[1.5px] border-[#3346C9] bg-[#ECF1FE]/75"
                        : "border-transparent bg-[#F7F8FE] hover:border-[#DCDFF5]",
                    )}
                  >
                    <RadioGroupItem
                      value={option.id}
                      className={cn(
                        "size-[18px] shrink-0 border-[1.5px] bg-white data-checked:border-[#3346C9] data-checked:bg-white [&_[data-slot=radio-group-indicator]]:size-full [&_[data-slot=radio-group-indicator]>span]:size-2.5 [&_[data-slot=radio-group-indicator]>span]:bg-[#3346C9]",
                        selected ? "border-[#3346C9]" : "border-[#B8BDD9]",
                      )}
                    />
                    <div className="min-w-0">
                      <p className="text-[13px] leading-tight font-bold text-[#16163A]">
                        {option.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#5B5F7A]">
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
        <Card className="gap-3.5 rounded-[18px] border border-[#EDEBF8] bg-white py-5 ring-0 shadow-[0px_4px_16px_0px_rgba(77,51,204,0.06)]">
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 px-5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#3346C9] text-white shadow-xs">
              <Users className="size-4" />
            </div>
            <CardTitle className="text-[15px] font-bold text-[#16163A]">
              Target Student Cohorts
            </CardTitle>
          </CardHeader>

          <CardContent className="flex flex-col gap-2.5 px-5">
            {WIZARD_COHORTS.map((cohort) => {
              const checked = state.selectedCohortIds.includes(cohort.id);
              return (
                <label
                  key={cohort.id}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-[12px] border px-3.5 py-3 transition-colors",
                    checked
                      ? "border-[#DCE3FD] bg-[#EAEFFD]"
                      : "border-transparent bg-[#F7F8FE] hover:border-[#DCDFF5]",
                  )}
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={() => toggleCohort(cohort.id)}
                    className="size-[18px] shrink-0 rounded-[5px] border-[1.5px] border-[#9EA5C4] bg-white data-checked:border-[#2D258C] data-checked:bg-[#2D258C]"
                  />
                  <div className="min-w-0">
                    <p className="text-[13px] leading-tight font-bold text-[#16163A]">
                      {cohort.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#5B5F7A]">
                      {cohort.badgeNote}
                    </p>
                  </div>
                </label>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
