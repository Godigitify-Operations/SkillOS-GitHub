"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Code2,
  Eye,
  FilePlus,
  FileText,
  Folder,
  FolderPlus,
  GraduationCap,
  GripVertical,
  Layers,
  Pencil,
  Plus,
  Settings,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { INSTITUTE_COURSES_PATH } from "@/lib/routes";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { comingSoon } from "@/lib/coming-soon";
import { getErrorMessage } from "@/services/errors";
import {
  LessonLabItemDto,
  ModuleContentDto,
} from "@/services/institute-courses-api";
import { useCourseContentManagerDetail } from "../hooks/use-institute-courses";

interface Props {
  slug: string;
}

export function CourseContentManagerPage({ slug }: Props) {
  const router = useRouter();
  const { data: course, isLoading, isError, error } = useCourseContentManagerDetail(slug);

  const [activeTab, setActiveTab] = useState<"labs" | "assignments" | "resources">("labs");

  // Track expanded state for each module (all open or selective)
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({
    "0": true, // First module open by default
  });

  const [allExpanded, setAllExpanded] = useState(false);

  // Real course modules from API
  const modulesList: ModuleContentDto[] = useMemo(() => {
    return course?.modules ?? [];
  }, [course]);

  const toggleModule = (id: string, idx: number) => {
    setExpandedModules((prev) => {
      const current = prev[id] ?? prev[String(idx)] ?? (idx === 0);
      return {
        ...prev,
        [id]: !current,
        [String(idx)]: !current,
      };
    });
  };

  const toggleAll = () => {
    const nextState = !allExpanded;
    setAllExpanded(nextState);
    const updated: Record<string, boolean> = {};
    modulesList.forEach((m, idx) => {
      updated[m.moduleId || String(idx)] = nextState;
      updated[String(idx)] = nextState;
    });
    setExpandedModules(updated);
  };

  const handleActionClick = (actionName: string) => {
    comingSoon(actionName);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-8 w-64 rounded-lg" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Skeleton className="h-96 lg:col-span-8 rounded-2xl" />
          <Skeleton className="h-96 lg:col-span-4 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError || !course) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <div className="size-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-3">
          <BookOpen className="size-6" />
        </div>
        <h3 className="text-base font-semibold text-foreground">Course not found</h3>
        <p className="mt-1 text-xs text-muted-foreground max-w-sm">
          {error ? getErrorMessage(error, "The requested course could not be found.") : "The requested course could not be found."}
        </p>
        <Link href={INSTITUTE_COURSES_PATH} className="mt-4">
          <Button variant="outline" size="sm">
            Back to Courses
          </Button>
        </Link>
      </div>
    );
  }

  const courseTitle = course?.title || "";
  const semester = course?.semester ?? 1;
  const totalModules = course?.totalModules ?? modulesList.length;
  const totalLabs = course?.totalLabs ?? 0;
  const totalResources = course?.totalResources ?? 0;
  const totalAssignments = course?.totalAssignments ?? 0;
  const progressPct = course?.courseProgressPercentage ?? 0;
  const completedMods = course?.completedModulesCount ?? 0;

  const totalSubmissions = course?.totalSubmissions ?? 0;
  const gradedSubmissions = course?.gradedSubmissions ?? 0;
  const pendingReview = course?.pendingReviewSubmissions ?? 0;
  const needsAttention = course?.needsAttentionSubmissions ?? 0;

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <Link
            href={INSTITUTE_COURSES_PATH}
            className="flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            Back to Courses
          </Link>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Course Content Manager
        </h1>
        <p className="text-sm text-muted-foreground">
          Build interactive coding labs, add resources, assignments and manage grading.
        </p>
      </div>

      {/* Course Hero Card */}
      <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-2xs md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-4">
          {/* Large Square Course Icon */}
          <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-brand text-white shadow-sm sm:size-16">
            <BookOpen className="size-7 sm:size-8" />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-foreground sm:text-xl">
                {courseTitle}
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Active
              </span>
            </div>

            {/* Counters row */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground sm:gap-4">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Layers className="size-3.5 text-brand" />
                {totalModules} Modules (Labs)
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-brand">
                <Code2 className="size-3.5" />
                {totalLabs} Labs
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <FileText className="size-3.5 text-muted-foreground" />
                {totalResources} Resources
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="size-3.5 text-muted-foreground" />
                {totalAssignments} Assignments
              </span>
            </div>
          </div>
        </div>

        {/* Right Action Buttons */}
        <div className="flex items-center gap-2 self-start md:self-center">
          <Link href={`/courses/${slug}`} target="_blank">
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 rounded-xl border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-muted/60"
            >
              <Eye className="size-3.5 text-muted-foreground" />
              Preview
            </Button>
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Add Content"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-semibold text-white shadow-2xs hover:bg-brand/90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              <Plus className="size-4" />
              Add Content
              <ChevronDown className="size-3.5 opacity-80" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 rounded-xl p-1.5">
              <DropdownMenuItem
                onClick={() => router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/labs/new`)}
                className="gap-2 rounded-lg text-xs font-medium cursor-pointer"
              >
                <Code2 className="size-4 text-brand" />
                <span>Add Lab (Module)</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleActionClick("Add Assignment")}
                className="gap-2 rounded-lg text-xs font-medium cursor-pointer"
              >
                <FilePlus className="size-4 text-amber-500" />
                <span>Add Assignment</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleActionClick("Add Resource")}
                className="gap-2 rounded-lg text-xs font-medium cursor-pointer"
              >
                <FolderPlus className="size-4 text-sky-500" />
                <span>Add Resource</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Tabs Row */}
      <div className="flex items-center gap-8 border-b border-border text-sm font-semibold text-muted-foreground">
        <button
          type="button"
          onClick={() => setActiveTab("labs")}
          className={cn(
            "relative pb-3 pt-1 transition-colors cursor-pointer flex items-center gap-1.5",
            activeTab === "labs" ? "text-brand border-b-2 border-brand" : "hover:text-foreground"
          )}
        >
          <Code2 className="size-4" />
          Labs (Modules)
        </button>
        <button
          type="button"
          onClick={() => comingSoon("Assignments")}
          className="relative pb-3 pt-1 transition-colors cursor-pointer flex items-center gap-1.5 hover:text-foreground"
        >
          <FileText className="size-4" />
          Assignments
        </button>
        <button
          type="button"
          onClick={() => comingSoon("Resources")}
          className="relative pb-3 pt-1 transition-colors cursor-pointer flex items-center gap-1.5 hover:text-foreground"
        >
          <Folder className="size-4" />
          Resources
        </button>
        <button
          type="button"
          onClick={() => comingSoon("Course Details")}
          className="relative pb-3 pt-1 transition-colors cursor-pointer flex items-center gap-1.5 hover:text-foreground"
        >
          <GraduationCap className="size-4" />
          Course Details
        </button>
        <button
          type="button"
          onClick={() => comingSoon("Settings")}
          className="relative pb-3 pt-1 transition-colors cursor-pointer flex items-center gap-1.5 hover:text-foreground"
        >
          <Settings className="size-4" />
          Settings
        </button>
      </div>

      {/* Main Content Layout (Left modules list + Right sidebar) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Course Labs (Modules) */}
        <div className="flex flex-col gap-4 lg:col-span-8">
          {/* Subheader */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <h3 className="text-base font-bold text-foreground">
                Course Labs (Modules)
              </h3>
              <Badge
                variant="secondary"
                className="rounded-full bg-brand/10 text-brand font-medium text-xs px-2.5 py-0.5 border-none"
              >
                {totalModules} Modules • {totalLabs} Labs • Semester {semester}
              </Badge>
            </div>

            <button
              type="button"
              onClick={toggleAll}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline cursor-pointer"
            >
              {allExpanded ? (
                <>
                  <ChevronUp className="size-3.5" />
                  Collapse All
                </>
              ) : (
                <>
                  <ChevronDown className="size-3.5" />
                  Expand All
                </>
              )}
            </button>
          </div>

          {/* Module Accordions */}
          <div className="flex flex-col gap-3">
            {modulesList.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border p-12 text-center bg-card shadow-2xs">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-brand/10 text-brand mb-3">
                  <Folder className="size-6" />
                </div>
                <h4 className="text-sm font-bold text-foreground">No Curriculum Modules Yet</h4>
                <p className="mt-1 text-xs text-muted-foreground max-w-sm">
                  This course does not have any modules or labs created yet. Click below to add the first lab.
                </p>
                <Button
                  size="sm"
                  onClick={() => router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/labs/new`)}
                  className="mt-4 gap-1.5 rounded-xl bg-brand text-xs font-semibold text-white shadow-2xs hover:bg-brand/90"
                >
                  <Plus className="size-3.5" />
                  Add Lab (Module)
                </Button>
              </div>
            ) : (
              modulesList.map((module, idx) => {
                const moduleId = module.moduleId || String(idx);
                const isExpanded =
                  expandedModules[moduleId] ??
                  expandedModules[String(idx)] ??
                  idx === 0;

                const rawLabs = module.labs ?? [];
                const rawLessons = module.lessons ?? [];

                // Real lessons fetched from tbl_course_curriculum_lessons in DB
                const moduleLabs: LessonLabItemDto[] =
                  rawLabs.length > 0
                    ? rawLabs
                    : rawLessons.map((l, lIdx) => ({
                        lessonId: l.lessonId,
                        labId: null,
                        labNumber: l.lessonNumber || `${idx + 1}.${lIdx + 1}`,
                        title: l.title,
                        type: l.hasLab ? "Guided" : "Lesson",
                        points: 0,
                        submittedCount: 0,
                        totalStudentsCount: 0,
                        submissionsRatio: "—",
                      }));

                const labCount =
                  module.totalLabs ?? moduleLabs.filter((l) => Boolean(l.labId)).length;

                const totalPoints =
                  module.totalPoints ??
                  moduleLabs.reduce((sum, item) => sum + (item.points || 0), 0);

                return (
                  <div
                    key={moduleId}
                    className="rounded-2xl border border-border bg-card shadow-2xs transition-all overflow-hidden"
                  >
                    {/* Module Header Bar */}
                    <div
                      onClick={() => toggleModule(moduleId, idx)}
                      className="flex items-center justify-between px-4 py-3.5 cursor-pointer hover:bg-muted/40 transition-colors select-none"
                    >
                      <div className="flex items-center gap-3">
                        <GripVertical className="size-4 text-muted-foreground/60 cursor-grab" />
                        <Folder className="size-5 text-brand" />
                        <span className="text-sm font-semibold text-foreground">
                          {module.title || `Module ${idx + 1}`}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <Badge
                          variant="outline"
                          className="gap-1 rounded-md border-brand/20 bg-brand/5 text-[11px] font-semibold text-brand px-2 py-0.5"
                        >
                          <Code2 className="size-3" />
                          {labCount} Labs
                        </Badge>
                        <Badge
                          variant="outline"
                          className="gap-1 rounded-md border-border bg-muted/50 text-[11px] font-semibold text-muted-foreground px-2 py-0.5"
                        >
                          <Sparkles className="size-3 text-amber-500" />
                          {totalPoints} Points
                        </Badge>
                        {isExpanded ? (
                          <ChevronUp className="size-4 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="size-4 text-muted-foreground" />
                        )}
                      </div>
                    </div>

                  {/* Module Contents (when open) */}
                  {isExpanded && (
                    <div className="border-t border-border/60 bg-muted/10 p-4">
                      {/* Labs Table */}
                      {moduleLabs.length > 0 ? (
                        <div className="overflow-x-auto rounded-xl border border-border/80 bg-card">
                          <table className="w-full text-left text-xs">
                            <thead className="border-b border-border/80 bg-muted/40 text-muted-foreground font-semibold">
                              <tr>
                                <th className="py-2.5 pl-4 pr-2 w-12">#</th>
                                <th className="py-2.5 px-3 font-semibold">Lab Title</th>
                                <th className="py-2.5 px-3">Type</th>
                                <th className="py-2.5 px-3">Points</th>
                                <th className="py-2.5 px-3">Submissions</th>
                                <th className="py-2.5 pr-4 pl-3 text-right">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                              {moduleLabs.map((lab: LessonLabItemDto, lIdx: number) => {
                                const typeStr = lab.type || "Guided";
                                const isGuided = typeStr.toLowerCase() === "guided";
                                const isProject = typeStr.toLowerCase() === "project";

                                return (
                                  <tr
                                    key={lab.labId || lab.lessonId || lIdx}
                                    className="hover:bg-muted/30 transition-colors"
                                  >
                                    <td className="py-3 pl-4 pr-2 font-mono text-muted-foreground font-medium">
                                      {lab.labNumber || `1.${lIdx + 1}`}
                                    </td>
                                    <td className="py-3 px-3 font-medium text-foreground">
                                      {lab.title}
                                    </td>
                                    <td className="py-3 px-3">
                                      {lab.labId ? (
                                        isGuided ? (
                                          <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300">
                                            Guided
                                          </span>
                                        ) : isProject ? (
                                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                                            Project
                                          </span>
                                        ) : (
                                          <span className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-2 py-0.5 text-[11px] font-semibold text-purple-700 dark:border-purple-800 dark:bg-purple-950/40 dark:text-purple-300">
                                            Practice
                                          </span>
                                        )
                                      ) : (
                                        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                                          {lab.type || "Lesson"}
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-3 px-3 font-semibold text-foreground">
                                      {lab.points && lab.points > 0 ? lab.points : "—"}
                                    </td>
                                    <td className="py-3 px-3 text-muted-foreground font-medium">
                                      {lab.totalStudentsCount > 0 ? `${lab.submittedCount} / ${lab.totalStudentsCount}` : "—"}
                                    </td>
                                    <td className="py-3 pr-4 pl-3 text-right">
                                      <div className="flex items-center justify-end gap-1.5 text-muted-foreground">
                                        {lab.labId ? (
                                          <>
                                            <button
                                              type="button"
                                              onClick={() => handleActionClick(`View ${lab.title}`)}
                                              className="p-1 rounded hover:bg-muted hover:text-foreground cursor-pointer"
                                              title="View Lab Details"
                                            >
                                              <Eye className="size-3.5" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                router.push(
                                                  `${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/labs/new?labId=${lab.labId}&moduleId=${moduleId}&lessonId=${lab.lessonId}`
                                                )
                                              }
                                              className="p-1 rounded hover:bg-muted hover:text-brand cursor-pointer"
                                              title="Edit Lab"
                                            >
                                              <Pencil className="size-3.5" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => handleActionClick(`Delete ${lab.title}`)}
                                              className="p-1 rounded hover:bg-muted hover:text-destructive cursor-pointer"
                                              title="Delete Lab"
                                            >
                                              <Trash2 className="size-3.5" />
                                            </button>
                                          </>
                                        ) : (
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                              router.push(
                                                `${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/labs/new?moduleId=${moduleId}&lessonId=${lab.lessonId}`
                                              )
                                            }
                                            className="h-7 gap-1 px-2.5 text-[11px] font-semibold text-brand hover:text-brand hover:bg-brand/10 cursor-pointer"
                                          >
                                            <Plus className="size-3" />
                                            Add Lab
                                          </Button>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                          No labs created in this module yet.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          {/* Card 1: Course Progress */}
          <Card className="rounded-2xl border border-border p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-foreground">Course Progress</h4>
              <span className="text-sm font-bold text-brand">{progressPct}%</span>
            </div>
            <div className="mt-3">
              <Progress value={progressPct} className="h-2 rounded-full bg-brand/10" />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {completedMods} of {totalModules} modules completed
            </p>
          </Card>

          {/* Card 2: Lab Submission Overview */}
          <Card className="rounded-2xl border border-border p-5 shadow-2xs">
            <h4 className="text-sm font-bold text-foreground mb-4">
              Lab Submission Overview
            </h4>

            <div className="grid grid-cols-2 gap-3">
              {/* Box 1: Total Submissions */}
              <div className="flex items-center gap-3 rounded-xl border border-brand/20 bg-brand/5 p-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                  <Code2 className="size-4" />
                </div>
                <div>
                  <div className="text-lg font-bold text-foreground leading-tight">
                    {totalSubmissions}
                  </div>
                  <div className="text-[11px] text-muted-foreground font-medium">
                    Total Submissions
                  </div>
                </div>
              </div>

              {/* Box 2: Graded */}
              <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-800 dark:bg-emerald-950/30">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
                  <Check className="size-4" />
                </div>
                <div>
                  <div className="text-lg font-bold text-emerald-800 dark:text-emerald-300 leading-tight">
                    {gradedSubmissions}
                  </div>
                  <div className="text-[11px] text-emerald-700/80 dark:text-emerald-400 font-medium">
                    Graded
                  </div>
                </div>
              </div>

              {/* Box 3: Pending Review */}
              <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3 dark:border-amber-800 dark:bg-amber-950/30">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300">
                  <Clock className="size-4" />
                </div>
                <div>
                  <div className="text-lg font-bold text-amber-800 dark:text-amber-300 leading-tight">
                    {pendingReview}
                  </div>
                  <div className="text-[11px] text-amber-700/80 dark:text-amber-400 font-medium">
                    Pending Review
                  </div>
                </div>
              </div>

              {/* Box 4: Needs Attention */}
              <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50/60 p-3 dark:border-rose-800 dark:bg-rose-950/30">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300">
                  <X className="size-4" />
                </div>
                <div>
                  <div className="text-lg font-bold text-rose-800 dark:text-rose-300 leading-tight">
                    {needsAttention}
                  </div>
                  <div className="text-[11px] text-rose-700/80 dark:text-rose-400 font-medium">
                    Needs Attention
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Card 3: Grading Settings */}
          <button
            type="button"
            onClick={() => comingSoon("Grading Settings")}
            className="group block w-full text-left rounded-2xl border border-border bg-card p-4 shadow-2xs transition-colors hover:border-brand/40 hover:bg-muted/30 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                  <Clock className="size-4" />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-foreground group-hover:text-brand transition-colors">
                    Grading Settings
                  </h5>
                  <p className="text-[11px] text-muted-foreground">
                    Configure scoring, auto-grade and review flow.
                  </p>
                </div>
              </div>
              <ChevronRight className="size-4 text-muted-foreground group-hover:text-brand transition-colors" />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
