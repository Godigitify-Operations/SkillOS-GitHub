"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Check,
  ClipboardList,
  Clock,
  Code2,
  GripVertical,
  HardDrive,
  Info,
  Layers,
  Lightbulb,
  Monitor,
  Pencil,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  Timer,
  Trash2,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { comingSoon } from "@/lib/coming-soon";
import { Field } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FluidArrowRight } from "@/components/ui/fluid-arrow";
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
import { RichTextEditor } from "@/components/shared/rich-text-editor";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useContestProblemBank } from "../../data/queries";
import type { ContestProblemConfig } from "../../types/contest";
import {
  generateRunnerTemplates,
  generateStarterStubForLanguage,
  RUNNER_PARAM_TYPE_OPTIONS,
  RUNNER_RETURN_TYPE_OPTIONS,
  type RunnerParamSpec,
  type RunnerParamType,
  type RunnerReturnType,
} from "../../utils/runner-template-generator";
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

function ProblemPointsInput({
  value,
  ariaLabel,
  onCommit,
}: {
  value: number;
  ariaLabel: string;
  onCommit: (nextPoints: number) => void;
}) {
  const [raw, setRaw] = useState(String(value));
  const [isEditing, setIsEditing] = useState(false);

  const displayValue = isEditing ? raw : String(value);
  const parsed = Number(displayValue);
  const outOfRange =
    isEditing &&
    (displayValue.trim() === "" || !Number.isFinite(parsed) || parsed < 10 || parsed > 500);

  return (
    <div className="flex flex-col items-end gap-0.5">
      <div
        className={cn(
          "flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold",
          outOfRange
            ? "bg-rose-50 text-rose-600 ring-1 ring-rose-300"
            : "bg-brand-tint text-brand",
        )}
      >
        <Layers className="size-3.5 shrink-0" />
        <Input
          type="number"
          min={10}
          max={500}
          value={displayValue}
          onFocus={() => {
            setRaw(String(value));
            setIsEditing(true);
          }}
          onChange={(e) => {
            const nextRaw = e.target.value;
            setRaw(nextRaw);
            const n = Number(nextRaw);
            if (nextRaw.trim() !== "" && Number.isFinite(n) && n >= 10 && n <= 500) {
              onCommit(Math.round(n));
            }
          }}
          onBlur={() => {
            setIsEditing(false);
            const n = Number(raw);
            const clamped =
              raw.trim() === "" || !Number.isFinite(n)
                ? value
                : Math.min(500, Math.max(10, Math.round(n)));
            setRaw(String(clamped));
            if (clamped !== value) {
              onCommit(clamped);
            }
          }}
          className={cn(
            "h-5 w-11 border-0 bg-transparent p-0 text-right font-mono text-xs font-bold shadow-none focus-visible:ring-0",
            outOfRange ? "text-rose-600" : "text-brand",
          )}
          aria-label={ariaLabel}
          aria-invalid={outOfRange}
        />
        <span>Pts</span>
      </div>
      {outOfRange && (
        <span className="text-[10px] font-medium text-rose-600">Enter 10–500</span>
      )}
    </div>
  );
}

export function Step3Challenges({ state, onChange }: Step3Props) {
  const [search, setSearch] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState<string>("all");
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [editingProblemId, setEditingProblemId] = useState<string | null>(null);
  const [customTitle, setCustomTitle] = useState("");
  const [customDescription, setCustomDescription] = useState("");
  const [customDifficulty, setCustomDifficulty] =
    useState<ContestProblemConfig["difficulty"]>("Medium");
  const [customPoints, setCustomPoints] = useState(100);
  const [customTagsInput, setCustomTagsInput] = useState("");
  const [customSetupSql, setCustomSetupSql] = useState("");
  const [executionMode, setExecutionMode] = useState<"stdin" | "function">("stdin");
  const [showAdvancedDrivers, setShowAdvancedDrivers] = useState(false);
  const [customRunnerTemplates, setCustomRunnerTemplates] = useState<Record<string, string>>({});
  const [runnerFnName, setRunnerFnName] = useState("solve");
  const [runnerReturnType, setRunnerReturnType] = useState<RunnerReturnType>("int");
  const [runnerParams, setRunnerParams] = useState<RunnerParamSpec[]>([
    { id: "rp-1", name: "nums", type: "int[]" },
  ]);
  const [activeRunnerLang, setActiveRunnerLang] = useState<string>(
    () => state.languages[0] ?? "python",
  );
  const [customTestCases, setCustomTestCases] = useState<
    NonNullable<ContestProblemConfig["testCases"]>
  >([
    {
      id: "tc-initial-1",
      title: "Sample Case 1",
      input: "",
      expectedOutput: "",
      isHidden: false,
      pointsWeight: 10,
    },
  ]);
  const [expandedProblemId, setExpandedProblemId] = useState<string | null>(null);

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

  const { data: problemBank = [] } = useContestProblemBank(state.universityId);

  const availableBank = useMemo(
    () => problemBank.filter((b) => !state.problems.some((p) => p.id === b.id)),
    [problemBank, state.problems],
  );

  const updateProblems = (next: ContestProblemConfig[]) => {
    onChange({
      problems: next.map((item, idx) => ({
        ...item,
        code: String(idx + 1).padStart(2, "0"),
        testCases: item.testCases ?? [],
        testCasesCount: item.testCases?.length ?? 0,
        hiddenCasesCount: item.testCases?.filter((testCase) => testCase.isHidden).length ?? 0,
      })),
    });
  };

  const updateTestCases = (
    problemId: string,
    testCases: NonNullable<ContestProblemConfig["testCases"]>,
  ) => {
    updateProblems(state.problems.map((problem) =>
      problem.id === problemId ? { ...problem, testCases } : problem,
    ));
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
    const preset = problemBank.find((p) => p.id === bankId);
    if (!preset) return;
    updateProblems([...state.problems, preset]);
    toast.success(`Added "${preset.title}" to contest.`);
  };

  const resetCustomForm = () => {
    setCustomTitle("");
    setCustomDescription("");
    setEditingProblemId(null);
    setCustomDifficulty("Medium");
    setCustomPoints(100);
    setCustomTagsInput("");
    setCustomSetupSql("");
    setExecutionMode("stdin");
    setShowAdvancedDrivers(false);
    setCustomRunnerTemplates({});
    setRunnerFnName("solve");
    setRunnerReturnType("int");
    setRunnerParams([{ id: "rp-1", name: "nums", type: "int[]" }]);
    setActiveRunnerLang(state.languages[0] ?? "python");
    setCustomTestCases([
      {
        id: `tc-${Date.now()}-1`,
        title: "Sample Case 1",
        input: "",
        expectedOutput: "",
        isHidden: false,
        pointsWeight: 10,
      },
    ]);
  };

  const openEditProblemModal = (problem: ContestProblemConfig) => {
    setEditingProblemId(problem.id);
    setCustomTitle(problem.title);
    setCustomDescription(problem.description ?? "");
    setCustomDifficulty(problem.difficulty);
    setCustomPoints(problem.points);
    setCustomTagsInput((problem.tags ?? []).join(", "));
    setCustomSetupSql(problem.setupSql ?? "");
    const hasSig = Boolean(problem.functionSignature);
    const savedOverrides = problem.runnerTemplateOverrides ?? {};
    let customOverrides = savedOverrides;
    if (problem.functionSignature && Object.keys(savedOverrides).length > 0) {
      const previousSpec = {
        functionName: problem.functionSignature.functionName,
        returnType: problem.functionSignature.returnType as RunnerReturnType,
        params: problem.functionSignature.parameters.map((param, idx) => ({
          id: `rp-existing-${idx}`,
          name: param.name,
          type: param.type as RunnerParamType,
        })),
      };
      const generated = generateRunnerTemplates(Object.keys(savedOverrides), previousSpec);
      customOverrides = Object.fromEntries(
        Object.entries(savedOverrides).filter(([language, template]) =>
          template.trim() !== generated[language]?.trim()),
      );
    }
    const hasRunners = Object.keys(customOverrides).length > 0;
    setExecutionMode(hasSig || hasRunners ? "function" : "stdin");
    setShowAdvancedDrivers(false);
    setCustomRunnerTemplates(customOverrides);
    if (problem.functionSignature) {
      setRunnerFnName(problem.functionSignature.functionName || "solve");
      setRunnerReturnType((problem.functionSignature.returnType as RunnerReturnType) || "int");
      setRunnerParams(
        problem.functionSignature.parameters.map((param, idx) => ({
          id: `rp-edit-${idx}`,
          name: param.name,
          type: (param.type as RunnerParamType) || "int",
        })),
      );
    } else {
      setRunnerFnName("solve");
      setRunnerReturnType("int");
      setRunnerParams([{ id: "rp-1", name: "nums", type: "int[]" }]);
    }
    setActiveRunnerLang(state.languages[0] ?? "python");
    setCustomTestCases(
      problem.testCases && problem.testCases.length > 0
        ? problem.testCases.map((tc) => ({ ...tc }))
        : [
            {
              id: `tc-${Date.now()}-1`,
              title: "Sample Case 1",
              input: "",
              expectedOutput: "",
              isHidden: false,
              pointsWeight: 10,
            },
          ],
    );
    setCustomModalOpen(true);
  };

  const handleCreateCustom = () => {
    if (!customTitle.trim()) {
      toast.error("Please enter a problem title.");
      return;
    }
    if (!Number.isFinite(customPoints) || customPoints < 10 || customPoints > 500) {
      toast.error("Problem points must be between 10 and 500.");
      return;
    }
    if (customTestCases.length === 0) {
      toast.error("Add at least one test case.");
      return;
    }
    const invalidCase = customTestCases.find((tc) => !tc.title.trim());
    if (invalidCase) {
      toast.error("Every test case needs a title.");
      return;
    }
    let nextFunctionSignature: ContestProblemConfig["functionSignature"] = null;
    let nextRunnerTemplates: Record<string, string> | null = null;

    if (executionMode === "function") {
      if (!runnerFnName.trim()) {
        toast.error("Please enter a function name for function-based execution.");
        return;
      }
      if (runnerParams.some((param) => !param.name.trim())) {
        toast.error("Every function parameter needs a name.");
        return;
      }

      const signatureSpec = {
        functionName: runnerFnName.trim(),
        returnType: runnerReturnType,
        params: runnerParams.map((param) => ({
          id: param.id,
          name: param.name.trim(),
          type: param.type,
        })),
      };

      nextFunctionSignature = {
        functionName: signatureSpec.functionName,
        returnType: signatureSpec.returnType,
        parameters: signatureSpec.params.map((param) => ({
          name: param.name,
          type: param.type,
        })),
      };

      const invalidOverride = state.languages.find((language) => {
        const value = customRunnerTemplates[language]?.trim();
        return Boolean(value) && !value.includes("{{USER_CODE}}");
      });
      if (invalidOverride) {
        toast.error(`The custom ${invalidOverride} driver must include {{USER_CODE}}, or clear it to auto-generate.`);
        return;
      }

      nextRunnerTemplates = Object.fromEntries(
        Object.entries(customRunnerTemplates).filter(([language, template]) =>
          state.languages.includes(language as (typeof state.languages)[number]) && template.trim(),
        ),
      );
    }

    const parsedTags = customTagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const normalizedCases = customTestCases.map((tc, index) => ({
      id: tc.id,
      title: tc.title.trim() || `Case ${index + 1}`,
      input: tc.input,
      expectedOutput: tc.expectedOutput,
      isHidden: tc.isHidden,
      pointsWeight: Math.max(0, Math.round(tc.pointsWeight)),
    }));

    const cleanedDescription = customDescription.replace(/^(?:<p>(?:<br\s*\/?>|\s)*<\/p>)+$/gi, "").trim();

    if (editingProblemId) {
      updateProblems(
        state.problems.map((p) =>
          p.id === editingProblemId
            ? {
                ...p,
                title: customTitle.trim(),
                description: cleanedDescription || null,
                difficulty: customDifficulty,
                points: Math.round(customPoints),
                testCasesCount: normalizedCases.length,
                hiddenCasesCount: normalizedCases.filter((tc) => tc.isHidden).length,
                testCases: normalizedCases,
                setupSql: customSetupSql.trim() || null,
                runnerTemplateOverrides: nextRunnerTemplates,
                functionSignature: nextFunctionSignature,
                tags: parsedTags.length > 0 ? parsedTags : [customDifficulty],
              }
            : p,
        ),
      );
      resetCustomForm();
      setCustomModalOpen(false);
      toast.success(`Updated "${customTitle.trim()}".`);
      return;
    }

    const created: ContestProblemConfig = {
      id: `custom-${Date.now()}`,
      code: String(state.problems.length + 1).padStart(2, "0"),
      title: customTitle.trim(),
      description: cleanedDescription || null,
      difficulty: customDifficulty,
      points: Math.round(customPoints),
      testCasesCount: normalizedCases.length,
      hiddenCasesCount: normalizedCases.filter((tc) => tc.isHidden).length,
      testCases: normalizedCases,
      setupSql: customSetupSql.trim() || null,
      runnerTemplateOverrides: nextRunnerTemplates,
      functionSignature: nextFunctionSignature,
      tags: parsedTags.length > 0 ? parsedTags : [customDifficulty],
      solvedCount: 0,
      attemptsCount: 0,
    };
    updateProblems([...state.problems, created]);
    resetCustomForm();
    setCustomModalOpen(false);
    toast.success(`Added "${created.title}" (${normalizedCases.length} test case${normalizedCases.length === 1 ? "" : "s"}).`);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Top 3 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="flex-row items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand text-white">
            <ClipboardList className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-2xl leading-none font-extrabold tabular-nums text-foreground">
              {state.problems.length}
            </p>
            <p className="mt-1 text-sm font-medium text-muted-foreground">Problems Selected</p>
          </div>
        </Card>

        <Card className="flex-row items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white">
            <BarChart3 className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-2xl leading-none font-extrabold tabular-nums text-foreground">
              {totalPoints}
            </p>
            <p className="mt-1 text-sm font-medium text-muted-foreground">Total Points Weight</p>
          </div>
        </Card>

        <Card className="flex-row items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white">
            <Clock className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-2xl leading-none font-extrabold tabular-nums text-foreground">
              {estDuration}{" "}
              <span className="text-sm font-semibold text-muted-foreground">mins</span>
            </p>
            <p className="mt-1 text-sm font-medium text-muted-foreground">Est. Target Duration</p>
          </div>
        </Card>
      </div>

      {/* Filter & Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[240px] flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search problems..."
              className="h-9 rounded-full border-border bg-card pl-9 text-sm"
            />
          </div>

          <Select
            value={difficultyFilter}
            onValueChange={(val) => setDifficultyFilter(val || "all")}
            modal={false}
          >
            <SelectTrigger className="h-9 w-[160px] rounded-full border-border bg-card px-4 text-sm font-medium text-foreground">
              <SelectValue>
                {difficultyFilter === "all" ? "All Difficulties" : difficultyFilter}
              </SelectValue>
            </SelectTrigger>
            <SelectContent style={{ maxHeight: "200px" }}>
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
            onClick={() => setCustomModalOpen(true)}
            className="h-10 gap-2 rounded-full bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand-hover cursor-pointer"
          >
            <Plus className="size-4" />
            Create Problem
          </Button>

          <Select
            value=""
            onValueChange={(val) => val && addFromBank(val)}
            disabled={availableBank.length === 0}
            modal={false}
          >
            <SelectTrigger className="h-10 rounded-full border-border bg-card px-4 text-sm font-semibold text-foreground">
              <div className="flex items-center gap-1.5">
                <Plus className="size-4 text-brand" />
                <span>
                  {availableBank.length > 0 ? "Add from Bank" : "All Added"}
                </span>
              </div>
            </SelectTrigger>
            <SelectContent align="end" style={{ maxHeight: "200px" }}>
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
            const testCases = problem.testCases ?? [];
            const sharePct =
              totalPoints > 0 ? ((problem.points / totalPoints) * 100).toFixed(1) : "0.0";
            const avgSolveMins =
              problem.difficulty === "Easy" ? 20 : problem.difficulty === "Medium" ? 30 : 35;
            return (
              <Card
                key={problem.id}
                className="gap-0 rounded-2xl border border-border bg-card p-4 shadow-xs transition-colors hover:border-border"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-2.5">
                    <GripVertical className="mt-2.5 size-4 shrink-0 text-muted-foreground/50" />
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-brand font-mono text-sm font-bold text-white">
                      {problem.code}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[14px] font-bold text-foreground">{problem.title}</h3>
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
                            className="rounded-md bg-brand-tint px-2 py-0.5 text-[10px] font-semibold text-brand"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    <ProblemPointsInput
                      value={problem.points}
                      ariaLabel={`${problem.title} points`}
                      onCommit={(val) =>
                        updateProblems(
                          state.problems.map((p) =>
                            p.id === problem.id ? { ...p, points: val } : p,
                          ),
                        )
                      }
                    />
                    <span className="text-[10px] text-muted-foreground">{sharePct}% of total</span>
                  </div>
                </div>

                {/* Metadata row */}
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Code2 className="size-3.5 text-muted-foreground" />
                    {testCases.length} configured test cases (
                    <strong className="font-semibold text-foreground">
                      {testCases.length - testCases.filter((testCase) => testCase.isHidden).length} visible
                    </strong>
                    )
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="size-3.5 text-muted-foreground" />
                    ~{avgSolveMins} mins avg. solve
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Code2 className="size-3.5 text-muted-foreground" />
                    C++, Java, Python, Rust
                  </span>
                </div>

                {/* Footer actions */}
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs">
                  <span className={cn(
                    "inline-flex items-center gap-1.5 text-[11px] font-semibold",
                    testCases.length > 0 ? "text-emerald-600" : "text-amber-700",
                  )}>
                    <span className={cn("size-1.5 rounded-full", testCases.length > 0 ? "bg-emerald-500" : "bg-amber-500")} />
                    {testCases.length > 0 ? `${testCases.length} cases ready for grading` : "Add cases before publishing"}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      className="h-7 gap-1 px-2 text-xs font-semibold text-foreground hover:bg-muted/40 cursor-pointer"
                      onClick={() => comingSoon(`Sandbox execution for "${problem.title}"`)}
                    >
                      <Play className="size-3 fill-brand text-brand" />
                      Test Sandbox
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      className="h-7 gap-1 px-2 text-xs font-semibold text-foreground hover:bg-muted/40 cursor-pointer"
                      onClick={() => openEditProblemModal(problem)}
                    >
                      <Pencil className="size-3" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      className="h-7 gap-1 px-2 text-xs font-semibold text-foreground hover:bg-muted/40 cursor-pointer"
                      onClick={() => setExpandedProblemId((current) => current === problem.id ? null : problem.id)}
                    >
                      <SlidersHorizontal className="size-3" />
                      {expandedProblemId === problem.id ? "Close cases" : "Configure cases"}
                    </Button>
                    <button
                      type="button"
                      onClick={() => moveProblem(problem.id, -1)}
                      aria-label="Move problem up"
                      className="inline-flex size-7 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-muted/40 cursor-pointer"
                    >
                      <ArrowUp className="size-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveProblem(problem.id, 1)}
                      aria-label="Move problem down"
                      className="inline-flex size-7 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-muted/40 cursor-pointer"
                    >
                      <ArrowDown className="size-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateProblems(state.problems.filter((p) => p.id !== problem.id))
                      }
                      aria-label={`Remove ${problem.title}`}
                      className="inline-flex size-7 items-center justify-center rounded-lg border border-border text-muted-foreground hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                </div>

                {expandedProblemId === problem.id && (
                  <section className="mt-3 space-y-3 border-t border-border/60 pt-3" aria-label={`${problem.title} test cases`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-foreground">Test cases</h4>
                        <p className="text-[11px] text-muted-foreground">Add up to 50 cases. Hidden case outputs stay private from students.</p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={testCases.length >= 50}
                        onClick={() => updateTestCases(problem.id, [...testCases, {
                          id: crypto.randomUUID(),
                          title: `Case ${testCases.length + 1}`,
                          input: "",
                          expectedOutput: "",
                          isHidden: false,
                          pointsWeight: 10,
                        }])}
                        className="h-8 gap-1.5 text-xs"
                      >
                        <Plus className="size-3" /> Add case
                      </Button>
                    </div>

                    {testCases.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
                        No test cases configured. Add at least one before publishing this contest.
                      </p>
                    ) : testCases.map((testCase, index) => (
                      <div key={testCase.id} className="space-y-3 rounded-xl border border-border bg-muted/20 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <Label className="text-xs font-semibold">Test case {index + 1}</Label>
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            aria-label={`Remove test case ${index + 1}`}
                            onClick={() => updateTestCases(problem.id, testCases.filter((item) => item.id !== testCase.id))}
                          >
                            <Trash2 className="size-3" /> Remove
                          </Button>
                        </div>
                        <Input
                          value={testCase.title}
                          maxLength={200}
                          aria-label={`Test case ${index + 1} title`}
                          onChange={(event) => updateTestCases(problem.id, testCases.map((item) => item.id === testCase.id ? { ...item, title: event.target.value } : item))}
                          placeholder="Case title"
                          className="h-9 text-xs"
                        />
                        <div className="grid gap-3 md:grid-cols-2">
                          <div className="space-y-1.5">
                            <Label className="text-[11px]">Input (stdin)</Label>
                            <Textarea
                              value={testCase.input}
                              maxLength={4096}
                              rows={3}
                              onChange={(event) => updateTestCases(problem.id, testCases.map((item) => item.id === testCase.id ? { ...item, input: event.target.value } : item))}
                              placeholder="Input passed to the program"
                              className="text-xs"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[11px]">Expected output</Label>
                            <Textarea
                              value={testCase.expectedOutput}
                              maxLength={4096}
                              rows={3}
                              onChange={(event) => updateTestCases(problem.id, testCases.map((item) => item.id === testCase.id ? { ...item, expectedOutput: event.target.value } : item))}
                              placeholder="Expected program output"
                              className="text-xs"
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <label className="flex items-center gap-2 text-xs font-medium">
                            <Switch
                              checked={testCase.isHidden}
                              onCheckedChange={(checked) => updateTestCases(problem.id, testCases.map((item) => item.id === testCase.id ? { ...item, isHidden: checked } : item))}
                            />
                            Hidden from students
                          </label>
                          <label className="flex items-center gap-2 text-xs font-medium">
                            Points
                            <Input
                              type="number"
                              min={0}
                              max={10000}
                              value={testCase.pointsWeight}
                              onChange={(event) => updateTestCases(problem.id, testCases.map((item) => item.id === testCase.id ? { ...item, pointsWeight: Number(event.target.value) } : item))}
                              className="h-8 w-24 text-xs"
                            />
                          </label>
                        </div>
                      </div>
                    ))}
                    <div className="space-y-1.5">
                      <Label className="text-[11px]">SQL setup script (optional)</Label>
                      <Textarea
                        value={problem.setupSql ?? ""}
                        maxLength={65536}
                        rows={3}
                        onChange={(event) => updateProblems(state.problems.map((item) => item.id === problem.id ? { ...item, setupSql: event.target.value } : item))}
                        placeholder="CREATE TABLE ...; INSERT INTO ...;"
                        className="font-mono text-xs"
                      />
                      <p className="text-[10px] text-muted-foreground">Used before each SQL test case. Leave empty for non-SQL problems.</p>
                    </div>
                  </section>
                )}
              </Card>
            );
          })}

          {visibleProblems.length === 0 && (
            <div className="rounded-[18px] border border-dashed border-border bg-white p-10 text-center text-xs text-muted-foreground">
              No problems match your filter. Add one from the TechLearns Bank or create a custom
              problem.
            </div>
          )}
        </div>

        {/* Right 4 cols */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          <Card className="gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
            <CardHeader className="flex flex-row items-start gap-3 space-y-0 p-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-brand text-white">
                <Code2 className="size-4" />
              </div>
              <div>
                <CardTitle className="text-[17px] font-bold text-foreground">
                  Scoring &amp; Sandbox Engine
                </CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">TechLearns V4 Virtual Compiler</p>
              </div>
            </CardHeader>

            <CardContent className="flex flex-col gap-4 p-0">
              <div className="flex items-start justify-between gap-3 rounded-[12px] border border-border bg-muted/40 p-3.5">
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border border-border bg-white text-brand">
                    <SlidersHorizontal className="size-3.5" />
                  </div>
                  <div>
                    <p className="inline-flex items-center gap-1 text-xs font-bold text-foreground">
                      Partial Credit Evaluation
                      <Info className="size-3 text-muted-foreground" />
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                      Award points based on passing test cases when partial credit is enabled.
                    </p>
                  </div>
                </div>
                <Switch
                  checked={state.partialCreditEvaluation}
                  onCheckedChange={(val) => onChange({ partialCreditEvaluation: val })}
                  aria-label="Partial Credit Evaluation"
                  className="shrink-0 data-checked:bg-brand"
                />
              </div>

              <div>
                <p className="text-xs font-bold text-foreground">Default Limits &amp; Runtimes</p>
                <div className="mt-2.5 flex flex-col gap-2 text-xs">
                  <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-3.5 py-3">
                    <span className="inline-flex items-center gap-2 text-muted-foreground">
                      <Timer className="size-3.5 text-muted-foreground" />
                      Time Limit per Test
                    </span>
                    <span className="text-right text-xs font-semibold text-foreground">JudgeBox service default</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-3.5 py-3">
                    <span className="inline-flex items-center gap-2 text-muted-foreground">
                      <Code2 className="size-3.5 text-muted-foreground" />
                      Supported Languages
                    </span>
                    <span className="font-mono text-sm font-bold text-foreground">
                      {state.languages.length} Active
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-3.5 py-3">
                    <span className="inline-flex items-center gap-2 text-muted-foreground">
                      <HardDrive className="size-3.5 text-muted-foreground" />
                      Memory Ceiling
                    </span>
                    <span className="text-right text-xs font-semibold text-foreground">JudgeBox service default</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-3.5 py-3">
                    <span className="inline-flex items-center gap-2 text-muted-foreground">
                      <Monitor className="size-3.5 text-muted-foreground" />
                      Enabled languages
                    </span>
                    <span className="font-mono text-sm font-bold text-foreground">{state.languages.length}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="gap-2 rounded-2xl border border-border bg-card p-5 shadow-xs">
            <div className="flex size-8 items-center justify-center rounded-lg bg-brand-tint text-brand">
              <Lightbulb className="size-4" />
            </div>
            <p className="text-xs font-bold text-foreground">Pedagogical Recommendation</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Contests with 4 problems yield optimal separation metrics when structured with a
              1-Easy, 2-Medium, 1-Hard progression.
            </p>
          </Card>
        </div>
      </div>

      {/* Create Custom Problem Dialog */}
      <Dialog
        open={customModalOpen}
        onOpenChange={(open) => {
          setCustomModalOpen(open);
          if (!open) resetCustomForm();
        }}
      >
        <DialogContent className="inset-0 top-0 left-0 translate-x-0 translate-y-0 flex h-dvh w-screen max-w-none sm:max-w-none flex-col gap-0 rounded-none border-0 bg-background p-0 shadow-none">
          <DialogHeader className="shrink-0 gap-1.5 px-6 pt-5 pb-1">
            <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 pr-10">
              <div>
                <DialogTitle className="text-[17px] font-bold text-foreground">
                  {editingProblemId ? "Edit Coding Problem" : "Create Coding Problem"}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Configure the problem statement, metadata, and test cases for automated JudgeBox grading.
                </DialogDescription>
              </div>
              <div className="hidden items-center gap-2 sm:flex">
                <span className="rounded-full border border-border bg-muted/30 px-3 py-1 text-xs font-semibold text-foreground">
                  {customPoints} pts
                </span>
                <span className="rounded-full border border-brand/25 bg-brand-tint/60 px-3 py-1 text-xs font-semibold text-brand">
                  {customTestCases.length} {customTestCases.length === 1 ? "test case" : "test cases"}
                </span>
              </div>
            </div>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto px-6 py-6">
            <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-start gap-6 lg:grid-cols-12">
              {/* Left 7 cols: Problem Metadata & Statement */}
              <div className="flex flex-col gap-5 lg:col-span-7">
                <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
                  <Field
                    label="Problem Title"
                    htmlFor="custom-prob-title"
                    required
                  >
                    <Input
                      id="custom-prob-title"
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      placeholder="e.g., Two Sum – Hash Map Lookup"
                    />
                  </Field>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <Field label="Difficulty" htmlFor="custom-prob-difficulty">
                      <Select
                        value={customDifficulty}
                        onValueChange={(val) =>
                          setCustomDifficulty((val as ContestProblemConfig["difficulty"]) || "Medium")
                        }
                        modal={false}
                      >
                        <SelectTrigger
                          id="custom-prob-difficulty"
                          className="h-8 data-[size=default]:h-8 w-full rounded-md border-input bg-background px-2.5 py-1 text-base font-normal shadow-none md:text-sm"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent style={{ maxHeight: "200px" }}>
                          <SelectItem value="Easy">Easy</SelectItem>
                          <SelectItem value="Medium">Medium</SelectItem>
                          <SelectItem value="Hard">Hard</SelectItem>
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field label="Points (10–500)" htmlFor="custom-prob-pts">
                      <Input
                        id="custom-prob-pts"
                        type="number"
                        min={10}
                        max={500}
                        value={customPoints}
                        onChange={(e) => setCustomPoints(Number(e.target.value) || 100)}
                        className="font-mono"
                      />
                    </Field>
                    <Field label="Tags" htmlFor="custom-prob-tags">
                      <Input
                        id="custom-prob-tags"
                        value={customTagsInput}
                        onChange={(e) => setCustomTagsInput(e.target.value)}
                        placeholder="Arrays, Hashing"
                      />
                    </Field>
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="flex min-h-5 items-center">
                      <Label className="leading-5">Problem Description</Label>
                    </div>
                    <RichTextEditor
                      value={customDescription}
                      onChange={setCustomDescription}
                      ariaLabel="Problem description"
                      title={customTitle || "Problem Description"}
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
                  <Field
                    label="SQL Setup Script"
                    htmlFor="custom-prob-sql"
                    optional
                    labelAction={<span className="text-xs leading-5 text-muted-foreground">SQL problems only</span>}
                  >
                    <Textarea
                      id="custom-prob-sql"
                      rows={3}
                      value={customSetupSql}
                      maxLength={65536}
                      onChange={(e) => setCustomSetupSql(e.target.value)}
                      placeholder="CREATE TABLE ...; INSERT INTO ...;"
                      className="rounded-md font-mono text-base md:text-sm"
                    />
                  </Field>
                </div>

                <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold">Execution Model</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Choose competitive STDIN/STDOUT or LeetCode-style function execution with auto-generated starter stubs and judge drivers.
                      </p>
                    </div>
                    <div className="inline-flex rounded-full border border-border bg-muted/40 p-1">
                      <button
                        type="button"
                        onClick={() => setExecutionMode("stdin")}
                        className={cn(
                          "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                          executionMode === "stdin"
                            ? "bg-brand text-white"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        STDIN / STDOUT
                      </button>
                      <button
                        type="button"
                        onClick={() => setExecutionMode("function")}
                        className={cn(
                          "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                          executionMode === "function"
                            ? "bg-brand text-white"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        Function Signature
                      </button>
                    </div>
                  </div>

                  {executionMode === "stdin" ? (
                    <div className="rounded-xl border border-border/70 bg-muted/25 p-3.5 text-xs text-muted-foreground">
                      Standard competitive programming mode: learners receive standard <code>stdin</code>/<code>stdout</code> scaffolds and submissions are executed directly against test cases.
                    </div>
                  ) : (
                    <>
                      {/* Function Contract Builder */}
                      <div className="space-y-3 rounded-xl border border-border/70 bg-muted/25 p-3.5">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <Field label="Function name" htmlFor="runner-fn-name">
                            <Input
                              id="runner-fn-name"
                              value={runnerFnName}
                              onChange={(e) => setRunnerFnName(e.target.value)}
                              placeholder="solve"
                              className="h-8 rounded-md px-2.5 py-1 font-mono text-base md:text-sm"
                            />
                          </Field>
                          <Field label="Return type" htmlFor="runner-return-type">
                            <Select
                              modal={false}
                              value={runnerReturnType}
                              onValueChange={(value) => setRunnerReturnType(value as RunnerReturnType)}
                            >
                              <SelectTrigger
                                id="runner-return-type"
                                className="h-8 w-full rounded-md px-2.5 py-1 font-mono text-base md:text-sm"
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent style={{ maxHeight: "200px" }}>
                                {RUNNER_RETURN_TYPE_OPTIONS.map((opt) => (
                                  <SelectItem key={opt.value} value={opt.value} className="font-mono text-xs">
                                    {opt.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </Field>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <Label className="text-xs font-medium text-muted-foreground">
                              Parameters (1 line per parameter in test case input)
                            </Label>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setRunnerParams((prev) => [
                                  ...prev,
                                  { id: `rp-${Date.now()}-${prev.length + 1}`, name: `arg${prev.length + 1}`, type: "int" },
                                ])
                              }
                              className="h-7 gap-1 rounded-full px-2.5 text-xs font-semibold cursor-pointer"
                            >
                              <Plus className="size-3" />
                              Add param
                            </Button>
                          </div>

                          {runnerParams.length === 0 ? (
                            <p className="text-xs text-muted-foreground">No parameters (zero-argument function).</p>
                          ) : (
                            <div className="space-y-2">
                              {runnerParams.map((param, idx) => (
                                <div key={param.id} className="flex items-center gap-2">
                                  <Input
                                    value={param.name}
                                    aria-label={`Parameter ${idx + 1} name`}
                                    onChange={(e) =>
                                      setRunnerParams((prev) =>
                                        prev.map((item) => (item.id === param.id ? { ...item, name: e.target.value } : item)),
                                      )
                                    }
                                    placeholder={`arg${idx + 1}`}
                                    className="h-8 flex-1 rounded-md px-2.5 py-1 font-mono text-base md:text-sm"
                                  />
                                  <Select
                                    modal={false}
                                    value={param.type}
                                    onValueChange={(value) =>
                                      setRunnerParams((prev) =>
                                        prev.map((item) =>
                                          item.id === param.id ? { ...item, type: value as RunnerParamType } : item,
                                        ),
                                      )
                                    }
                                  >
                                    <SelectTrigger className="h-8 w-32 rounded-md px-2.5 py-1 font-mono text-base md:text-sm">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent style={{ maxHeight: "200px" }}>
                                      {RUNNER_PARAM_TYPE_OPTIONS.map((opt) => (
                                        <SelectItem key={opt.value} value={opt.value} className="font-mono text-xs">
                                          {opt.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Remove parameter ${param.name || idx + 1}`}
                                    onClick={() => setRunnerParams((prev) => prev.filter((item) => item.id !== param.id))}
                                    className="size-8 shrink-0 rounded-full text-destructive hover:bg-destructive/10 cursor-pointer"
                                  >
                                    <Trash2 className="size-3.5" />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <p className="border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
                          Starter stubs &amp; judge drivers are auto-generated for all enabled languages on save. Arrays accept <code>[1,2,3]</code> or <code>1 2 3</code>; outputs are space-separated.
                        </p>
                      </div>

                      {/* Live Learner Starter Stub Preview + Optional Advanced Drivers */}
                      {state.languages.length > 0 && (() => {
                        const currentLang = state.languages.includes(activeRunnerLang as (typeof state.languages)[number])
                          ? activeRunnerLang
                          : state.languages[0];
                        const signatureSpec = {
                          functionName: runnerFnName,
                          returnType: runnerReturnType,
                          params: runnerParams,
                        };
                        const starterPreview = generateStarterStubForLanguage(currentLang, signatureSpec);
                        const currentDriverValue = customRunnerTemplates[currentLang] ?? "";

                        return (
                          <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap gap-1.5">
                                {state.languages.map((language) => {
                                  const isActive = language === currentLang;
                        const isCustomized = Boolean(customRunnerTemplates[language]?.includes("{{USER_CODE}}"));
                                  return (
                                    <button
                                      key={language}
                                      type="button"
                                      onClick={() => setActiveRunnerLang(language)}
                                      className={cn(
                                        "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                                        isActive
                                          ? "bg-brand text-white"
                                          : "border border-border bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                                      )}
                                    >
                                      {language.toUpperCase()}
                                      {isCustomized && <Check className="size-3" />}
                                    </button>
                                  );
                                })}
                              </div>

                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setShowAdvancedDrivers((prev) => !prev)}
                                className="h-8 gap-1.5 rounded-full px-3 text-xs font-semibold cursor-pointer"
                              >
                                <SlidersHorizontal className="size-3.5" />
                                {showAdvancedDrivers ? "Hide judge driver" : "Customize driver"}
                              </Button>
                            </div>

                            <div className="space-y-1.5">
                              <Label className="text-xs font-medium text-muted-foreground">
                                Learner starter code preview ({currentLang.toUpperCase()})
                              </Label>
                              <pre className="overflow-x-auto rounded-xl border border-border/70 bg-muted/30 p-3 font-mono text-xs text-foreground">
                                {starterPreview}
                              </pre>
                            </div>

                            {showAdvancedDrivers && (
                              <div className="space-y-2 rounded-xl border border-border/70 bg-muted/20 p-3.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <Label htmlFor={`runner-${currentLang}`} className="text-xs font-semibold">
                                    {currentLang.toUpperCase()} judge driver override (optional)
                                  </Label>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      if (!runnerFnName.trim()) {
                                        toast.error("Enter a function name first.");
                                        return;
                                      }
                                      setCustomRunnerTemplates({});
                                      toast.success("Cleared custom drivers; generated runners will follow the signature.");
                                    }}
                                    className="h-7 gap-1.5 rounded-full border-brand/25 bg-brand-soft px-3 text-xs font-semibold text-brand hover:bg-brand/15 cursor-pointer"
                                  >
                                    <Wand2 className="size-3" />
                                    Reset all drivers
                                  </Button>
                                </div>
                                <Textarea
                                  id={`runner-${currentLang}`}
                                  rows={8}
                                  value={currentDriverValue}
                                  onChange={(event) =>
                                    setCustomRunnerTemplates((current) => ({
                                      ...current,
                                      [currentLang]: event.target.value,
                                    }))
                                  }
                                  placeholder={`Leave empty to auto-generate on save, or customize with {{USER_CODE}}`}
                                  className="rounded-md font-mono text-xs"
                                />
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </>
                  )}
                </div>
              </div>

              {/* Right 5 cols: Test Cases */}
              <div className="rounded-2xl border border-border bg-card p-5 shadow-xs lg:col-span-5">
                <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-3.5">
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      Test Cases <span className="text-rose-500">*</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Add at least one test case. Hidden cases are only evaluated during final grading.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setCustomTestCases((prev) => [
                        ...prev,
                        {
                          id: `tc-${Date.now()}-${prev.length + 1}`,
                          title: `Case ${prev.length + 1}`,
                          input: "",
                          expectedOutput: "",
                          isHidden: true,
                          pointsWeight: 10,
                        },
                      ])
                    }
                    className="h-8 gap-1 rounded-full border-brand/25 bg-brand-soft px-3.5 text-xs font-semibold text-brand hover:bg-brand/15 cursor-pointer"
                  >
                    <Plus className="size-3.5" />
                    Add Case
                  </Button>
                </div>

                <div className="mt-4 space-y-3">
                  {customTestCases.map((tc, index) => (
                    <div
                      key={tc.id}
                      className="space-y-2.5 rounded-xl border border-border/70 bg-muted/25 p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Input
                          value={tc.title}
                          maxLength={200}
                          onChange={(e) =>
                            setCustomTestCases((prev) =>
                              prev.map((item, i) => (i === index ? { ...item, title: e.target.value } : item)),
                            )
                          }
                          placeholder={`Case ${index + 1}`}
                          className="h-8 max-w-[220px] bg-white text-xs font-medium"
                          aria-label={`Test case ${index + 1} title`}
                        />
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                            <span>Weight</span>
                            <Input
                              type="number"
                              min={0}
                              max={10000}
                              value={tc.pointsWeight}
                              onChange={(e) =>
                                setCustomTestCases((prev) =>
                                  prev.map((item, i) =>
                                    i === index
                                      ? { ...item, pointsWeight: Math.max(0, Number(e.target.value) || 0) }
                                      : item,
                                  ),
                                )
                              }
                              className="h-8 w-16 bg-white font-mono text-xs"
                            />
                          </label>
                          <label className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                            <Switch
                              checked={tc.isHidden}
                              onCheckedChange={(checked) =>
                                setCustomTestCases((prev) =>
                                  prev.map((item, i) => (i === index ? { ...item, isHidden: checked } : item)),
                                )
                              }
                              className="data-checked:bg-brand"
                            />
                            <span>Hidden</span>
                          </label>
                          {customTestCases.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setCustomTestCases((prev) => prev.filter((_, i) => i !== index))
                              }
                              className="rounded-md p-1 text-muted-foreground hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                              aria-label={`Remove test case ${index + 1}`}
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <Label className="text-[11px] text-muted-foreground">Standard Input</Label>
                          <Textarea
                            rows={3}
                            value={tc.input}
                            maxLength={4096}
                            onChange={(e) =>
                              setCustomTestCases((prev) =>
                                prev.map((item, i) => (i === index ? { ...item, input: e.target.value } : item)),
                              )
                            }
                            placeholder="e.g., 4\n2 7 11 15\n9"
                            className="mt-1 bg-white font-mono text-xs"
                          />
                        </div>
                        <div>
                          <Label className="text-[11px] text-muted-foreground">Expected Output</Label>
                          <Textarea
                            rows={3}
                            value={tc.expectedOutput}
                            maxLength={4096}
                            onChange={(e) =>
                              setCustomTestCases((prev) =>
                                prev.map((item, i) =>
                                  i === index ? { ...item, expectedOutput: e.target.value } : item,
                                ),
                              )
                            }
                            placeholder="e.g., 0 1"
                            className="mt-1 bg-white font-mono text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex justify-end gap-2.5 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCustomModalOpen(false)}
                    className="h-10 rounded-full px-5 text-[15px] font-semibold cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={handleCreateCustom}
                    className="group h-10 gap-2 rounded-full bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover cursor-pointer"
                  >
                    {editingProblemId ? "Save Problem" : "Add Problem"}
                    <FluidArrowRight size={17} className="transition-transform duration-200 group-hover:translate-x-1" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
