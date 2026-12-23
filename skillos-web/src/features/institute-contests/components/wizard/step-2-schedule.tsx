"use client";

import {
  Calendar,
  Clock,
  Code2,
  Eye,
  Info,
  Laptop,
  Lock,
  ScanSearch,
  Shield,
  Sparkles,
} from "lucide-react";
import { FaJava } from "react-icons/fa6";
import { SiCplusplus, SiGo, SiJavascript, SiPython, SiTypescript } from "react-icons/si";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  type ContestWizardState,
  WIZARD_LANGUAGES,
  type WizardLanguageCard,
} from "./contest-wizard-types";

interface Step2Props {
  state: ContestWizardState;
  onChange: (patch: Partial<ContestWizardState>) => void;
  errors?: Record<string, string>;
}

function LanguageLogo({ id }: { id: WizardLanguageCard["id"] }) {
  if (id === "python") {
    return (
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#3776AB]/10">
        <SiPython className="size-6 text-[#3776AB]" />
      </div>
    );
  }
  if (id === "cpp") {
    return (
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#00599C]/10">
        <SiCplusplus className="size-6 text-[#00599C]" />
      </div>
    );
  }
  if (id === "java") {
    return (
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#E76F00]/10">
        <FaJava className="size-6 text-[#E76F00]" />
      </div>
    );
  }
  if (id === "go") {
    return (
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#00ADD8]/10">
        <SiGo className="size-7 text-[#00ADD8]" />
      </div>
    );
  }
  if (id === "typescript") {
    return (
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#3178C6]/10">
        <SiTypescript className="size-6 rounded-[4px] text-[#3178C6]" />
      </div>
    );
  }
  return (
    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#F7DF1E]/20">
      <SiJavascript className="size-6 rounded-[4px] bg-[#16163A] text-[#F7DF1E]" />
    </div>
  );
}

export function Step2Schedule({ state, onChange, errors }: Step2Props) {
  const toggleLanguage = (langId: WizardLanguageCard["id"]) => {
    onChange({
      languages: state.languages.includes(langId)
        ? state.languages.filter((l) => l !== langId)
        : [...state.languages, langId],
    });
  };

  const getSpanMinutes = (startStr: string, endStr: string): number | null => {
    const startMs = Date.parse(startStr);
    const endMs = Date.parse(endStr);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) return null;
    return Math.max(1, Math.round((endMs - startMs) / 60_000));
  };

  const windowSpanMinutes = getSpanMinutes(state.startDateTime, state.endDateTime);

  const handleScheduleChange = (patch: { startDateTime?: string; endDateTime?: string; flexibleStartWindow?: boolean }) => {
    const nextStart = patch.startDateTime ?? state.startDateTime;
    const nextEnd = patch.endDateTime ?? state.endDateTime;
    const nextFlexible = patch.flexibleStartWindow ?? state.flexibleStartWindow;
    const nextSpan = getSpanMinutes(nextStart, nextEnd);

    if (nextSpan !== null) {
      const nextDuration = !nextFlexible
        ? nextSpan
        : Math.min(state.durationMinutes, nextSpan);
      onChange({ ...patch, durationMinutes: nextDuration });
      return;
    }

    onChange(patch);
  };

  const baseDurationOptions = [5, 10, 15, 30, 60, 90, 120, 180];
  const durationOptions = Array.from(
    new Set([
      ...baseDurationOptions.filter((m) => windowSpanMinutes === null || m <= windowSpanMinutes),
      state.durationMinutes,
      ...(windowSpanMinutes !== null ? [windowSpanMinutes] : []),
    ]),
  )
    .filter((m) => m >= 1 && (windowSpanMinutes === null || m <= windowSpanMinutes))
    .sort((a, b) => a - b);

  const formatDurationLabel = (minutes: number) => {
    if (minutes === 60) return "1 Hour (60 min)";
    if (minutes === 120) return "2 Hours (120 min)";
    if (minutes === 180) return "3 Hours (180 min)";
    return `${minutes} Minute${minutes === 1 ? "" : "s"}`;
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left 7 cols */}
      <div className="flex flex-col gap-5 lg:col-span-7">
        {/* Card 1: Time Window & Duration */}
        <Card className="gap-5 rounded-[18px] border border-[#EDEBF8] bg-white p-6 ring-0 shadow-none">
          <CardHeader className="flex flex-row items-start gap-3 space-y-0 p-0">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-brand text-white">
              <Calendar className="size-4" />
            </div>
            <div>
              <CardTitle className="text-[17px] font-bold text-foreground">
                Time Window &amp; Duration
              </CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Configure session availability windows and absolute time limits.
              </p>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-4 p-0">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="wiz-start" className="text-xs font-semibold text-foreground">
                  Start Date &amp; Time <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="wiz-start"
                  type="datetime-local"
                  value={state.startDateTime}
                  onChange={(e) => handleScheduleChange({ startDateTime: e.target.value })}
                  aria-invalid={Boolean(errors?.startDateTime)}
                  className={cn(
                    "mt-1.5 h-9 rounded-[10px] bg-[#F9FBFF] text-xs",
                    errors?.startDateTime ? "border-destructive" : "border-[#E3E0F3]",
                  )}
                />
                {errors?.startDateTime && (
                  <p className="mt-1 text-xs font-medium text-destructive">{errors.startDateTime}</p>
                )}
              </div>

              <div>
                <Label htmlFor="wiz-end" className="text-xs font-semibold text-foreground">
                  End Date &amp; Time <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="wiz-end"
                  type="datetime-local"
                  value={state.endDateTime}
                  onChange={(e) => handleScheduleChange({ endDateTime: e.target.value })}
                  aria-invalid={Boolean(errors?.endDateTime)}
                  className={cn(
                    "mt-1.5 h-9 rounded-[10px] bg-[#F9FBFF] text-xs",
                    errors?.endDateTime ? "border-destructive" : "border-[#E3E0F3]",
                  )}
                />
                {errors?.endDateTime && (
                  <p className="mt-1 text-xs font-medium text-destructive">{errors.endDateTime}</p>
                )}
              </div>
            </div>

            {/* Flexible Start Window */}
            <div className="rounded-[14px] border border-border/70 bg-muted/40 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-brand text-white">
                    <Laptop className="size-4" />
                  </div>
                  <div>
                    <p className="text-[13px] font-bold text-foreground">Flexible Start Window</p>
                    <p className="text-[11px] text-muted-foreground">
                      Permit asynchronous start moments within the outer competition span.
                    </p>
                  </div>
                </div>
                <Switch
                  checked={state.flexibleStartWindow}
                  onCheckedChange={(checked) => handleScheduleChange({ flexibleStartWindow: checked })}
                  aria-label="Flexible Start Window"
                  className="data-checked:bg-brand"
                />
              </div>

              {state.flexibleStartWindow && (
                <div className="mt-3 flex items-start gap-2 rounded-[10px] border border-brand/25 bg-white px-3.5 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
                  <Info className="mt-0.5 size-3.5 shrink-0 text-brand" />
                  <span>
                    Students can start anytime between the selected{" "}
                    <strong className="font-semibold text-foreground">Start</strong> and{" "}
                    <strong className="font-semibold text-foreground">End</strong> time. Once started,
                    they get up to{" "}
                    <strong className="font-semibold text-brand">{state.durationMinutes} min</strong>{" "}
                    (capped at the End time).
                  </span>
                </div>
              )}
            </div>

            <div>
              <Label className="text-xs font-semibold text-foreground">
                Contest Duration Limit <span className="text-rose-500">*</span>
              </Label>
              <Select
                value={String(state.durationMinutes)}
                onValueChange={(val) => onChange({ durationMinutes: Number(val) || 120 })}
              >
                <SelectTrigger className="mt-1.5 h-9 w-full rounded-[10px] border-[#E3E0F3] bg-[#F9FBFF] text-xs font-medium">
                  <div className="flex items-center gap-2">
                    <Clock className="size-3.5 text-muted-foreground" />
                    <SelectValue />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  {durationOptions.map((minutes) => (
                    <SelectItem key={minutes} value={String(minutes)}>
                      {formatDurationLabel(minutes)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Allowed Programming Languages & Runtime */}
        <Card className="gap-5 rounded-[18px] border border-[#EDEBF8] bg-white p-6 ring-0 shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 p-0">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-brand text-white">
                <Code2 className="size-4" />
              </div>
              <div>
                <CardTitle className="text-[17px] font-bold text-foreground">
                  Allowed Programming Languages &amp; Runtime
                </CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Specify supported runtimes for algorithm grading sandboxes.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onChange({ languages: WIZARD_LANGUAGES.map((l) => l.id) })}
              className="shrink-0 text-xs font-bold text-brand hover:underline cursor-pointer"
            >
              Select All
            </button>
          </CardHeader>

          <CardContent className="grid grid-cols-1 gap-3 p-0 sm:grid-cols-6">
            {WIZARD_LANGUAGES.map((lang, index) => {
              const checked = state.languages.includes(lang.id);
              const isSecondRow = index >= 3;
              return (
                <label
                  key={lang.id}
                  className={cn(
                    "relative flex cursor-pointer items-center gap-3 rounded-[12px] border px-3.5 py-3.5 transition-all",
                    isSecondRow ? "sm:col-span-3" : "sm:col-span-2",
                    checked
                      ? "border-brand/25 bg-muted/40"
                      : "border-border bg-white hover:border-border",
                  )}
                >
                  <LanguageLogo id={lang.id} />
                  <div className="min-w-0 pr-6">
                    <p className="text-[13px] leading-tight font-bold text-foreground">
                      {lang.name}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                      {lang.version}
                    </p>
                  </div>
                  <Checkbox
                    checked={checked}
                    onCheckedChange={() => toggleLanguage(lang.id)}
                    className="absolute top-2.5 right-2.5 size-[18px] rounded-[5px] border-[1.5px] border-muted-foreground/50 bg-white data-checked:border-brand data-checked:bg-brand"
                  />
                </label>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Right 5 cols: Proctoring & Integrity Rules */}
      <div className="lg:col-span-5">
        <Card className="gap-4 rounded-[18px] border border-[#EDEBF8] bg-white p-6 ring-0 shadow-none">
          <CardHeader className="flex flex-row items-start gap-3 space-y-0 p-0">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-brand text-white">
              <Shield className="size-4" />
            </div>
            <div>
              <CardTitle className="text-[17px] font-bold text-foreground">
                Proctoring &amp; Integrity Rules
              </CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Optional browser restrictions during the contest
              </p>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-3.5 p-0">
            <div className="flex flex-col gap-2.5">
              {[
                {
                  key: "fullScreenEnforcement" as const,
                  icon: ScanSearch,
                  title: "Require Full-Screen",
                  desc: "Locks the contest view to full-screen and warns on exit.",
                  checked: state.fullScreenEnforcement,
                },
                {
                  key: "tabSwitchMonitor" as const,
                  icon: Eye,
                  title: "Tab-Switch Detection",
                  desc: "Logs an integrity alert when a student switches tabs or windows.",
                  checked: state.tabSwitchMonitor,
                },
                {
                  key: "aiPlagiarismScan" as const,
                  icon: Sparkles,
                  title: "Plagiarism Check",
                  desc: "Flags suspiciously similar submissions across participants.",
                  checked: state.aiPlagiarismScan,
                },
                {
                  key: "clipboardLock" as const,
                  icon: Lock,
                  title: "Block External Paste",
                  desc: "Prevents pasting code from outside the editor.",
                  checked: state.clipboardLock,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 rounded-[14px] border border-border/70 bg-muted/40 px-3.5 py-3"
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border border-border bg-white text-brand">
                        <Icon className="size-3.5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-foreground">{item.title}</p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={item.checked}
                      onCheckedChange={(val) => onChange({ [item.key]: val })}
                      aria-label={item.title}
                      className="shrink-0 data-checked:bg-brand"
                    />
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
