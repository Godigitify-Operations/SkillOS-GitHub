"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  ClipboardList,
  Clock,
  Code2,
  GripVertical,
  HardDrive,
  Info,
  Layers,
  Lightbulb,
  Monitor,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  Timer,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { PROBLEM_BANK_PRESETS } from "../../data/mock-contests";
import type { ContestProblemConfig } from "../../types/contest";
import type { ContestWizardState } from "./contest-wizard-types";

interface Step3Props {
  state: ContestWizardState;
  onChange: (patch: Partial<ContestWizardState>) => void;
}

const DIFFICULTY_BADGE: Record<ContestProblemConfig["difficulty"], string> = {
  Easy: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  Medium: "bg-amber-50 text-amber-700 border-amber-200/80",
  Hard: "bg-rose-50 text-rose-700 border-rose-200/80",
};

export function Step3Challenges({ state, onChange }: Step3Props) {
  const [search, setSearch] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState<string>("all");
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customTitle, setCustomTitle] = useState("");
  const [customDifficulty, setCustomDifficulty] =
    useState<ContestProblemConfig["difficulty"]>("Medium");
  const [customPoints, setCustomPoints] = useState(100);

  const totalPoints = useMemo(
    () => state.problems.reduce((sum, p) => sum + p.points, 0),
    [state.problems],
  );

  const estDuration = useMemo(
    () =>
      state.problems.reduce(
        (sum, p) => sum + (p.difficulty === "Easy" ? 20 : p.difficulty === "Medium" ? 30 : 35),
        0,
      ),
    [state.problems],
  );

  const visibleProblems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.problems.filter((p) => {
      if (difficultyFilter !== "all" && p.difficulty !== difficultyFilter) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.tags.some((t) => t.toLowerCase().includes(q))) {
        return false;
      }
      return true;
    });
  }, [state.problems, search, difficultyFilter]);

  const availableBank = useMemo(
    () => PROBLEM_BANK_PRESETS.filter((b) => !state.problems.some((p) => p.id === b.id)),
    [state.problems],
  );

  const updateProblems = (next: ContestProblemConfig[]) => {
    onChange({
      problems: next.map((item, idx) => ({
        ...item,
        code: String(idx + 1).padStart(2, "0"),
      })),
    });
  };

  const moveProblem = (id: string, delta: -1 | 1) => {
    const idx = state.problems.findIndex((p) => p.id === id);
    const nextIdx = idx + delta;
    if (idx < 0 || nextIdx < 0 || nextIdx >= state.problems.length) return;
    const copy = [...state.problems];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    updateProblems(copy);
  };

  const addFromBank = (bankId: string) => {
    const preset = PROBLEM_BANK_PRESETS.find((p) => p.id === bankId);
    if (!preset) return;
    updateProblems([...state.problems, preset]);
    toast.success(`Added "${preset.title}" from TechLearns Bank.`);
  };

  const handleCreateCustom = () => {
    if (!customTitle.trim()) {
      toast.error("Please enter a problem title.");
      return;
    }
    const created: ContestProblemConfig = {
      id: `custom-${Date.now()}`,
      code: String(state.problems.length + 1).padStart(2, "0"),
      title: customTitle.trim(),
      difficulty: customDifficulty,
      points: customPoints,
      testCasesCount: 16,
      hiddenCasesCount: 12,
      tags: ["Custom", customDifficulty],
      solvedCount: 0,
      attemptsCount: 0,
    };
    updateProblems([...state.problems, created]);
    setCustomTitle("");
    setCustomModalOpen(false);
    toast.success(`Created "${created.title}".`);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Top 3 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="flex-row items-start gap-3.5 rounded-[18px] border border-[#EDEBF8] bg-white p-5 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-[#5B3CE8] text-white">
            <ClipboardList className="size-5" />
          </div>
          <div>
            <p className="text-[26px] leading-none font-bold tabular-nums text-[#16163A]">
              {state.problems.length}
            </p>
            <p className="mt-1 text-xs font-semibold text-[#16163A]">Problems Selected</p>
            <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[10px] font-semibold text-[#059669]">
              ✓ Ready for compiler sandbox
            </p>
          </div>
        </Card>

        <Card className="flex-row items-start gap-3.5 rounded-[18px] border border-[#EDEBF8] bg-white p-5 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-[#F59E0B] text-white">
            <BarChart3 className="size-5" />
          </div>
          <div>
            <p className="text-[26px] leading-none font-bold tabular-nums text-[#16163A]">
              {totalPoints}
            </p>
            <p className="mt-1 text-xs font-semibold text-[#16163A]">Total Points Weight</p>
            <p className="mt-1.5 text-[11px] text-[#5B5F7A]">
              {state.problems.length > 0
                ? `${Math.round(totalPoints / state.problems.length)} pts standard (normalized avg)`
                : "No problems selected"}
            </p>
          </div>
        </Card>

        <Card className="flex-row items-start gap-3.5 rounded-[18px] border border-[#EDEBF8] bg-white p-5 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-[#4F46E5] text-white">
            <Clock className="size-5" />
          </div>
          <div>
            <p className="text-[26px] leading-none font-bold tabular-nums text-[#16163A]">
              {estDuration}{" "}
              <span className="text-sm font-semibold text-[#16163A]">mins</span>
            </p>
            <p className="mt-1 text-xs font-semibold text-[#16163A]">Est. Target Duration</p>
            <p className="mt-1.5 text-[11px] text-[#5B5F7A]">
              Contest window: {state.durationMinutes} mins
            </p>
          </div>
        </Card>
      </div>

      {/* Filter & Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1 sm:max-w-[240px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#5B5F7A]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search"
              className="h-10 rounded-lg border-[#E2E4F0] bg-white pl-8.5 text-xs sm:text-sm"
            />
          </div>

          <Select
            value={difficultyFilter}
            onValueChange={(val) => setDifficultyFilter(val || "all")}
          >
            <SelectTrigger className="h-10 w-[155px] rounded-lg border-[#E2E4F0] bg-white text-xs font-medium text-[#16163A]">
              <SelectValue>
                {difficultyFilter === "all" ? "All Difficulties" : difficultyFilter}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Difficulties</SelectItem>
              <SelectItem value="Easy">Easy</SelectItem>
              <SelectItem value="Medium">Medium</SelectItem>
              <SelectItem value="Hard">Hard</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            size="sm"
            onClick={() => setCustomModalOpen(true)}
            className="h-10 gap-1.5 rounded-lg bg-[#3346C9] px-4 text-xs font-semibold text-white hover:bg-[#2838A6] cursor-pointer"
          >
            <Plus className="size-3.5" />
            Create Custom Problem
          </Button>

          <Select
            value=""
            onValueChange={(val) => val && addFromBank(val)}
            disabled={availableBank.length === 0}
          >
            <SelectTrigger className="h-10 w-[215px] rounded-lg border-[#E2E4F0] bg-white text-xs font-semibold text-[#16163A]">
              <div className="flex items-center gap-1.5">
                <Plus className="size-3.5 text-[#3346C9]" />
                <span>
                  {availableBank.length > 0 ? "Add From TechLearns Bank" : "All Bank Items Added"}
                </span>
              </div>
            </SelectTrigger>
            <SelectContent align="end">
              {availableBank.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.title} ({item.difficulty})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* 2-Column Challenges List + Sandbox Rules */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left 8 cols */}
        <div className="flex flex-col gap-3.5 lg:col-span-8">
          {visibleProblems.map((problem) => {
            const sharePct =
              totalPoints > 0 ? ((problem.points / totalPoints) * 100).toFixed(1) : "0.0";
            const avgSolveMins =
              problem.difficulty === "Easy" ? 20 : problem.difficulty === "Medium" ? 30 : 35;
            return (
              <Card
                key={problem.id}
                className="gap-0 rounded-[18px] border border-[#EDEBF8] bg-white p-4 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.05)] transition-colors hover:border-[#C5CAE6]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-2.5">
                    <GripVertical className="mt-2.5 size-4 shrink-0 text-[#B8BDD9]" />
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[#3346C9] font-mono text-sm font-bold text-white">
                      {problem.code}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[14px] font-bold text-[#16163A]">{problem.title}</h3>
                        <span
                          className={cn(
                            "rounded-md border px-2 py-0.5 text-[10px] font-semibold",
                            DIFFICULTY_BADGE[problem.difficulty],
                          )}
                        >
                          {problem.difficulty}
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {problem.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-[#ECF1FE] px-2 py-0.5 text-[10px] font-semibold text-[#3346C9]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    <div className="flex items-center gap-1 rounded-lg bg-[#ECF1FE] px-2.5 py-1 text-xs font-bold text-[#3346C9]">
                      <Layers className="size-3.5 shrink-0" />
                      <Input
                        type="number"
                        min={10}
                        max={500}
                        value={problem.points}
                        onChange={(e) => {
                          const val = Math.max(10, Number(e.target.value) || 50);
                          updateProblems(
                            state.problems.map((p) =>
                              p.id === problem.id ? { ...p, points: val } : p,
                            ),
                          );
                        }}
                        className="h-5 w-10 border-0 bg-transparent p-0 text-right font-mono text-xs font-bold text-[#3346C9] shadow-none focus-visible:ring-0"
                        aria-label={`${problem.title} points`}
                      />
                      <span>Pts</span>
                    </div>
                    <span className="text-[10px] text-[#5B5F7A]">{sharePct}% of total</span>
                  </div>
                </div>

                {/* Metadata row */}
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-[#F1F0FA] pt-2.5 text-[11px] text-[#5B5F7A]">
                  <span className="inline-flex items-center gap-1.5">
                    <Code2 className="size-3.5 text-[#5B5F7A]" />
                    {problem.testCasesCount} Test cases (
                    <strong className="font-semibold text-[#16163A]">
                      {problem.testCasesCount - problem.hiddenCasesCount} visible
                    </strong>
                    )
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="size-3.5 text-[#5B5F7A]" />
                    ~{avgSolveMins} mins avg. solve
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Code2 className="size-3.5 text-[#5B5F7A]" />
                    C++, Java, Python, Rust
                  </span>
                </div>

                {/* Footer actions */}
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F0FA] pt-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#059669]">
                    <span className="size-1.5 rounded-full bg-[#10B981]" />
                    Auto-grader verification active
                  </span>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      className="h-7 gap-1 px-2 text-xs font-semibold text-[#16163A] hover:bg-[#F7F8FE] cursor-pointer"
                      onClick={() => toast.success(`Sandbox test passed for "${problem.title}".`)}
                    >
                      <Play className="size-3 fill-[#3346C9] text-[#3346C9]" />
                      Test Sandbox
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      className="h-7 gap-1 px-2 text-xs font-semibold text-[#16163A] hover:bg-[#F7F8FE] cursor-pointer"
                      onClick={() => toast.info(`Configuring test cases for "${problem.title}".`)}
                    >
                      <SlidersHorizontal className="size-3" />
                      Configure
                    </Button>
                    <button
                      type="button"
                      onClick={() => moveProblem(problem.id, -1)}
                      aria-label="Move problem up"
                      className="inline-flex size-7 items-center justify-center rounded-lg border border-[#E2E4F0] text-[#5B5F7A] hover:bg-[#F7F8FE] cursor-pointer"
                    >
                      <ArrowUp className="size-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveProblem(problem.id, 1)}
                      aria-label="Move problem down"
                      className="inline-flex size-7 items-center justify-center rounded-lg border border-[#E2E4F0] text-[#5B5F7A] hover:bg-[#F7F8FE] cursor-pointer"
                    >
                      <ArrowDown className="size-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateProblems(state.problems.filter((p) => p.id !== problem.id))
                      }
                      aria-label={`Remove ${problem.title}`}
                      className="inline-flex size-7 items-center justify-center rounded-lg border border-[#E2E4F0] text-[#5B5F7A] hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}

          {visibleProblems.length === 0 && (
            <div className="rounded-[18px] border border-dashed border-[#E2E4F0] bg-white p-10 text-center text-xs text-[#5B5F7A]">
              No problems match your filter. Add one from the TechLearns Bank or create a custom
              problem.
            </div>
          )}
        </div>

        {/* Right 4 cols */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          <Card className="gap-4 rounded-[18px] border border-[#EDEBF8] bg-white p-5 ring-0 shadow-[0px_4px_18px_0px_rgba(89,64,204,0.07)]">
            <CardHeader className="flex flex-row items-start gap-3 space-y-0 p-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#3346C9] text-white">
                <Code2 className="size-4" />
              </div>
              <div>
                <CardTitle className="text-[15px] font-bold text-[#16163A]">
                  Scoring &amp; Sandbox Engine
                </CardTitle>
                <p className="mt-0.5 text-xs text-[#5B5F7A]">TechLearns V4 Virtual Compiler</p>
              </div>
            </CardHeader>

            <CardContent className="flex flex-col gap-4 p-0">
              <div className="flex items-start justify-between gap-3 rounded-[12px] border border-[#EDEBF8] bg-[#F7F8FE] p-3.5">
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border border-[#EDEBF8] bg-white text-[#3346C9]">
                    <SlidersHorizontal className="size-3.5" />
                  </div>
                  <div>
                    <p className="inline-flex items-center gap-1 text-xs font-bold text-[#16163A]">
                      Partial Credit Evaluation
                      <Info className="size-3 text-[#5B5F7A]" />
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[#5B5F7A]">
                      5 Points deducted for runtime error submissions before success.
                    </p>
                  </div>
                </div>
                <Switch
                  checked={state.partialCreditEvaluation}
                  onCheckedChange={(val) => onChange({ partialCreditEvaluation: val })}
                  className="shrink-0 data-checked:bg-[#3346C9]"
                />
              </div>

              <div>
                <p className="text-xs font-bold text-[#16163A]">Default Limits &amp; Runtimes</p>
                <div className="mt-2.5 flex flex-col gap-2 text-xs">
                  <div className="flex items-center justify-between rounded-[12px] border border-[#EDEBF8]/80 bg-[#F7F8FE] px-3.5 py-3">
                    <span className="inline-flex items-center gap-2 text-[#5B5F7A]">
                      <Timer className="size-3.5 text-[#5B5F7A]" />
                      Time Limit per Test
                    </span>
                    <span className="font-mono text-sm font-bold text-[#16163A]">2.000s</span>
                  </div>
                  <div className="flex items-center justify-between rounded-[12px] border border-[#EDEBF8]/80 bg-[#F7F8FE] px-3.5 py-3">
                    <span className="inline-flex items-center gap-2 text-[#5B5F7A]">
                      <Code2 className="size-3.5 text-[#5B5F7A]" />
                      Supported Languages
                    </span>
                    <span className="font-mono text-sm font-bold text-[#16163A]">
                      {state.languages.length} Active
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-[12px] border border-[#EDEBF8]/80 bg-[#F7F8FE] px-3.5 py-3">
                    <span className="inline-flex items-center gap-2 text-[#5B5F7A]">
                      <HardDrive className="size-3.5 text-[#5B5F7A]" />
                      Memory Ceiling
                    </span>
                    <span className="font-mono text-sm font-bold text-[#16163A]">256 MB</span>
                  </div>
                  <div className="flex items-center justify-between rounded-[12px] border border-[#EDEBF8]/80 bg-[#F7F8FE] px-3.5 py-3">
                    <span className="inline-flex items-center gap-2 text-[#5B5F7A]">
                      <Monitor className="size-3.5 text-[#5B5F7A]" />
                      Compilers
                    </span>
                    <span className="font-mono text-sm font-bold text-[#16163A]">14</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="gap-2 rounded-[18px] border border-[#EDEBF8] bg-white p-5 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
            <div className="flex size-8 items-center justify-center rounded-lg bg-[#ECF1FE] text-[#3346C9]">
              <Lightbulb className="size-4" />
            </div>
            <p className="text-xs font-bold text-[#16163A]">Pedagogical Recommendation</p>
            <p className="text-xs leading-relaxed text-[#5B5F7A]">
              Contests with 4 problems yield optimal separation metrics when structured with a
              1-Easy, 2-Medium, 1-Hard progression.
            </p>
          </Card>
        </div>
      </div>

      {/* Create Custom Problem Dialog */}
      <Dialog open={customModalOpen} onOpenChange={setCustomModalOpen}>
        <DialogContent className="sm:max-w-[440px] rounded-[24px] border border-[#F1F5F9] bg-white p-6 shadow-[0px_0px_0px_1px_rgba(226,232,240,0.8),0px_20px_40px_-15px_rgba(67,56,202,0.12)]">
          <DialogHeader className="gap-1.5 border-b border-[#F1F5F9] pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4F46E5]">
                <Plus className="size-4" />
              </div>
              <DialogTitle className="text-[15px] font-bold text-[#0F172A]">
                Create Custom Contest Problem
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-[#64748B]">
              Add a new problem to this contest&apos;s challenge queue.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3.5 py-1">
            <div>
              <Label htmlFor="custom-prob-title" className="text-xs font-semibold text-[#334155]">
                Problem Title
              </Label>
              <Input
                id="custom-prob-title"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g., Fenwick Tree Dynamic Queries"
                className="mt-1.5 h-10 rounded-[12px] border-[#E2E8F0] bg-[#F8FAFC] text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold text-[#334155]">Difficulty</Label>
                <Select
                  value={customDifficulty}
                  onValueChange={(val) =>
                    setCustomDifficulty((val as ContestProblemConfig["difficulty"]) || "Medium")
                  }
                >
                  <SelectTrigger className="mt-1.5 h-10 w-full rounded-[12px] border-[#E2E8F0] bg-[#F8FAFC] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Easy">Easy</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="Hard">Hard</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="custom-prob-pts" className="text-xs font-semibold text-[#334155]">
                  Points Weight
                </Label>
                <Input
                  id="custom-prob-pts"
                  type="number"
                  min={10}
                  max={500}
                  value={customPoints}
                  onChange={(e) => setCustomPoints(Number(e.target.value) || 100)}
                  className="mt-1.5 h-10 rounded-[12px] border-[#E2E8F0] bg-[#F8FAFC] font-mono text-xs"
                />
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2 pt-1">
            <Button
              variant="outline"
              onClick={() => setCustomModalOpen(false)}
              className="h-9 rounded-lg border-[#E2E8F0] bg-[#F8FAFC] px-4 text-xs font-semibold text-[#334155] hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateCustom}
              className="h-9 rounded-lg bg-[#4F46E5] px-4 text-xs font-bold text-white shadow-[0px_4px_6px_-1px_rgba(79,70,229,0.2)] hover:bg-[#4338CA] cursor-pointer"
            >
              Add Problem
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
