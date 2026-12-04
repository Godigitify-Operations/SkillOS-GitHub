"use client";

import {
  Calendar,
  Clock,
  Code2,
  Eye,
  Info,
  Laptop,
  Layers,
  Lock,
  Play,
  ScanSearch,
  Shield,
  Sparkles,
} from "lucide-react";
import { FaJava } from "react-icons/fa6";
import { SiCplusplus, SiGo, SiJavascript, SiPython } from "react-icons/si";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
  return (
    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#F7DF1E]/20">
      <SiJavascript className="size-6 rounded-[4px] bg-[#16163A] text-[#F7DF1E]" />
    </div>
  );
}

export function Step2Schedule({ state, onChange }: Step2Props) {
  const toggleLanguage = (langId: WizardLanguageCard["id"]) => {
    onChange({
      languages: state.languages.includes(langId)
        ? state.languages.filter((l) => l !== langId)
        : [...state.languages, langId],
    });
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left 7 cols */}
      <div className="flex flex-col gap-5 lg:col-span-7">
        {/* Card 1: Time Window & Duration */}
        <Card className="gap-5 rounded-[18px] border border-border bg-white p-6 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
          <CardHeader className="flex flex-row items-start gap-3 space-y-0 p-0">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-brand text-white">
              <Calendar className="size-4" />
            </div>
            <div>
              <CardTitle className="text-[15px] font-bold text-foreground">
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
                  onChange={(e) => onChange({ startDateTime: e.target.value })}
                  className="mt-1.5 h-10 rounded-lg border-border text-xs"
                />
              </div>

              <div>
                <Label htmlFor="wiz-end" className="text-xs font-semibold text-foreground">
                  End Date &amp; Time <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="wiz-end"
                  type="datetime-local"
                  value={state.endDateTime}
                  onChange={(e) => onChange({ endDateTime: e.target.value })}
                  className="mt-1.5 h-10 rounded-lg border-border text-xs"
                />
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
                  onCheckedChange={(checked) => onChange({ flexibleStartWindow: checked })}
                  aria-label="Flexible Start Window"
                  className="data-checked:bg-brand"
                />
              </div>

              {state.flexibleStartWindow && (
                <div className="mt-3 flex items-start gap-2 rounded-[10px] border border-brand/25 bg-white px-3.5 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
                  <Info className="mt-0.5 size-3.5 shrink-0 text-brand" />
                  <span>
                    Students can initiate their test session at any point between{" "}
                    <strong className="font-semibold text-brand">10:00 AM</strong> and{" "}
                    <strong className="font-semibold text-brand">04:00 PM IST</strong> without
                    penalty. The remaining time ticks down automatically.
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label className="text-xs font-semibold text-foreground">
                  Contest Duration Limit
                </Label>
                <Select
                  value={String(state.durationMinutes)}
                  onValueChange={(val) => onChange({ durationMinutes: Number(val) || 120 })}
                >
                  <SelectTrigger className="mt-1.5 h-10 w-full rounded-lg border-border text-xs font-medium">
                    <div className="flex items-center gap-2">
                      <Clock className="size-3.5 text-muted-foreground" />
                      <SelectValue />
                    </div>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="60">1 Hour (Fixed)</SelectItem>
                    <SelectItem value="90">90 Mins (Fixed)</SelectItem>
                    <SelectItem value="120">2 Hours (Fixed)</SelectItem>
                    <SelectItem value="180">3 Hours (Fixed)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-semibold text-foreground">Session Type</Label>
                <Select
                  value={state.sessionType}
                  onValueChange={(val) => val && onChange({ sessionType: val })}
                >
                  <SelectTrigger className="mt-1.5 h-10 w-full rounded-lg border-border text-xs font-medium">
                    <div className="flex items-center gap-2">
                      <Layers className="size-3.5 text-muted-foreground" />
                      <SelectValue />
                    </div>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Single Sitting (Continuous)">
                      Single Sitting (Continuous)
                    </SelectItem>
                    <SelectItem value="Checkpointed Lab Window">Checkpointed Lab Window</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* 5-min grace callout */}
            <label className="flex cursor-pointer items-center gap-3.5 rounded-[14px] border border-border/70 bg-muted/40 px-4 py-3.5 transition-colors hover:border-brand/25">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/contests/grace-folder.svg"
                alt=""
                width={29}
                height={29}
                className="size-7 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-foreground">
                  Allow 5-min grace period for network latency and compilation recovery.
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                  If candidates encounter connectivity drops during an active code execution,
                  execution state and buffer are restored securely.
                </p>
              </div>
              <Checkbox
                checked={state.gracePeriodEnabled}
                onCheckedChange={(checked) => onChange({ gracePeriodEnabled: checked })}
                className="size-[18px] shrink-0 rounded-[5px] border-[1.5px] border-muted-foreground/50 bg-white data-checked:border-brand data-checked:bg-brand"
              />
            </label>
          </CardContent>
        </Card>

        {/* Card 2: Allowed Programming Languages & Runtime */}
        <Card className="gap-5 rounded-[18px] border border-border bg-white p-6 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
          <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 p-0">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-brand text-white">
                <Code2 className="size-4" />
              </div>
              <div>
                <CardTitle className="text-[15px] font-bold text-foreground">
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

      {/* Right 5 cols: TechLearns Shield */}
      <div className="lg:col-span-5">
        <Card className="gap-4 rounded-[18px] border border-border bg-white p-6 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
          <CardHeader className="flex flex-row items-start gap-3 space-y-0 p-0">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-brand text-white">
              <Shield className="size-4" />
            </div>
            <div>
              <CardTitle className="text-[15px] font-bold text-foreground">
                TechLearns Shield™
              </CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Automated Academic Integrity Guardrails
              </p>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-3.5 p-0">
            <p className="text-xs leading-relaxed text-foreground">
              Configure real-time behavioral heuristics and browser locks. High integrity ratings
              unlock certified university credit export.
            </p>

            <div className="flex flex-col gap-2.5">
              {[
                {
                  key: "fullScreenEnforcement" as const,
                  icon: ScanSearch,
                  title: "Full-Screen Enforcement",
                  desc: "Forces locked kiosk mode. Browser auto-submits code on repeated escape attempts (> 3 strikes).",
                  checked: state.fullScreenEnforcement,
                },
                {
                  key: "tabSwitchMonitor" as const,
                  icon: Eye,
                  title: "Tab Switch & Focus Monitor",
                  desc: "Issues alerts if student blurs viewport; captures synchronized screenshots for post-contest faculty review.",
                  checked: state.tabSwitchMonitor,
                },
                {
                  key: "aiPlagiarismScan" as const,
                  icon: Sparkles,
                  title: "AI Plagiarism & AST Similarity",
                  desc: "Real-time abstract syntax tree analysis against student peer submissions and known LLM token patterns.",
                  checked: state.aiPlagiarismScan,
                },
                {
                  key: "clipboardLock" as const,
                  icon: Lock,
                  title: "Copy-Paste & Clipboard Lock",
                  desc: "Disables external OS clipboard pasting into the coding buffer. Allows internal editor cut-copy-paste.",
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

            <div className="rounded-[14px] border border-border bg-muted/40 p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/contests/proctor-doc.svg"
                alt=""
                width={48}
                height={48}
                className="size-12"
              />
              <p className="mt-2.5 text-[13px] font-bold text-foreground">Proctor Preview Ready</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Preview how candidate screen lockdown manifests.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3 h-9 w-full gap-2 rounded-lg border-brand/45 bg-white text-xs font-semibold text-brand hover:bg-brand-tint/60 cursor-pointer"
                onClick={() =>
                  toast.info("Proctor Lockdown Simulation (Preview)", {
                    description: `Fullscreen: ${state.fullScreenEnforcement ? "ON" : "OFF"} • Tab Monitor: ${state.tabSwitchMonitor ? "ON" : "OFF"} • AST Scan: ${state.aiPlagiarismScan ? "ON" : "OFF"}`,
                  })
                }
              >
                <Play className="size-3.5" />
                Simulate Test
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
