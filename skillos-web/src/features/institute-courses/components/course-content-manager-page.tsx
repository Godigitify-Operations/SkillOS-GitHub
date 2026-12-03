"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
  ExternalLink,
  Eye,
  FilePlus,
  FileText,
  Folder,
  FolderPlus,
  Globe,
  GripVertical,
  Layers,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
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
  AssignmentItemDto,
  LessonLabItemDto,
  ModuleContentDto,
  ResourceItemDto,
} from "@/services/institute-courses-api";
import {
  useCourseContentManagerDetail,
  useDeleteCourseAssignment,
  useDeleteCourseLab,
  useDeleteCourseResource,
} from "../hooks/use-institute-courses";
import { ContentVisibility } from "@/services/types/enums";
import { toast } from "sonner";
import { DeleteConfirmDialog } from "@/components/ui/confirm-dialog";

interface Props {
  slug: string;
}

export function CourseContentManagerPage({ slug }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const initialTab =
    tabParam === "resources" || tabParam === "labs" || tabParam === "assignments" || tabParam === "modules"
      ? tabParam
      : "modules";

  const { data: course, isLoading, isError, error } = useCourseContentManagerDetail(slug);
  const deleteAssignmentMutation = useDeleteCourseAssignment(slug);
  const deleteResourceMutation = useDeleteCourseResource(slug);
  const deleteLabMutation = useDeleteCourseLab(slug);

  const [deleteTarget, setDeleteTarget] = useState<{
    type: "assignment" | "resource" | "lab";
    id: string;
    title: string;
  } | null>(null);

  const isDeletingItem =
    deleteAssignmentMutation.isPending ||
    deleteResourceMutation.isPending ||
    deleteLabMutation.isPending;

  const handleDeleteAssignment = (assignmentId: string, title: string) => {
    setDeleteTarget({ type: "assignment", id: assignmentId, title });
  };

  const handleDeleteResource = (resourceId: string, title: string) => {
    setDeleteTarget({ type: "resource", id: resourceId, title });
  };

  const handleDeleteLab = (labId: string, title: string) => {
    setDeleteTarget({ type: "lab", id: labId, title });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === "assignment") {
        await deleteAssignmentMutation.mutateAsync(deleteTarget.id);
        toast.success("Assignment deleted successfully");
      } else if (deleteTarget.type === "resource") {
        await deleteResourceMutation.mutateAsync(deleteTarget.id);
        toast.success("Resource deleted successfully");
      } else if (deleteTarget.type === "lab") {
        await deleteLabMutation.mutateAsync(deleteTarget.id);
        toast.success("Lab deleted successfully");
      }
      setDeleteTarget(null);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, `Failed to delete ${deleteTarget.type}`));
    }
  };

  const [activeTab, setActiveTab] = useState<"modules" | "labs" | "assignments" | "resources">(initialTab);

  // Track expanded state for each module (all open or selective)
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({
    "0": true, // First module open by default
  });

  const [allExpanded, setAllExpanded] = useState(false);

  // Real course modules from API
  const modulesList: ModuleContentDto[] = useMemo(() => {
    if (!course?.modules) return [];
    return [...course.modules].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
  }, [course]);

  const totalLecturesCount = useMemo(() => {
    return modulesList.reduce(
      (sum, m) => sum + (m.lectures?.length ?? m.lessons?.length ?? 0),
      0
    );
  }, [modulesList]);

  const allResourcesList = useMemo(() => {
    const list: (ResourceItemDto & { moduleTitle?: string })[] = [];
    modulesList.forEach((m) => {
      m.resources?.forEach((r) => {
        list.push({
          ...r,
          moduleTitle: r.moduleTitle || m.title,
        });
      });
    });
    return list;
  }, [modulesList]);

  const allAssignmentsList = useMemo(() => {
    const list: (AssignmentItemDto & { moduleTitle?: string; moduleId?: string })[] = [];
    modulesList.forEach((m) => {
      m.assignments?.forEach((a) => {
        list.push({
          ...a,
          moduleTitle: m.title,
          moduleId: m.moduleId,
        });
      });
    });
    return list;
  }, [modulesList]);

  const totalAssignmentPoints = useMemo(() => {
    return allAssignmentsList.reduce((acc, a) => acc + (a.totalPoints || 0), 0);
  }, [allAssignmentsList]);

  // Modules that have at least one lab (for the Labs tab)
  const modulesWithLabs = useMemo(() => {
    return modulesList.filter((m) => {
      const moduleLabs = m.labs ?? [];
      const count = moduleLabs.filter((l) => Boolean(l.labId)).length;
      return count > 0 || (m.totalLabs ?? 0) > 0 || moduleLabs.length > 0;
    });
  }, [modulesList]);

  const readyModulesCount = useMemo(() => {
    return modulesList.filter((m) => {
      const lecturesCount = m.lectures?.length ?? m.lessons?.length ?? 0;
      const labsCount = m.labs?.length ?? 0;
      return lecturesCount > 0 || labsCount > 0;
    }).length;
  }, [modulesList]);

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

  const readinessPct =
    totalModules > 0
      ? Math.round((readyModulesCount / totalModules) * 100)
      : (course?.courseProgressPercentage ?? 0);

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
          Manage Course
        </h1>
        <p className="text-sm text-muted-foreground">
          Build interactive coding labs, add resources, assignments and manage grading.
        </p>
      </div>

      {/* Course Hero Card */}
      <div className="flex flex-col gap-5 rounded-[18px] border border-[#DCE3FD] bg-gradient-to-r from-[#F7F9FF] via-white to-white p-5 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)] md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          {/* Large Square Course Icon */}
          <div className="flex size-14 shrink-0 items-center justify-center rounded-[14px] bg-[#3346C9] text-white shadow-xs sm:size-16">
            <BookOpen className="size-7 sm:size-8" />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-bold tracking-tight text-[#16163A] sm:text-xl">
                {courseTitle}
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Active
              </span>
            </div>

            {/* Counters row */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECF1FE] px-2.5 py-0.5 font-semibold text-[#3346C9]">
                <Layers className="size-3.5" />
                {totalModules} {totalModules === 1 ? "Module" : "Modules"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F3FF] px-2.5 py-0.5 font-semibold text-[#6D28D9]">
                <Code2 className="size-3.5" />
                {totalLabs} {totalLabs === 1 ? "Lab" : "Labs"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F7F8FE] px-2.5 py-0.5 font-medium text-[#5B5F7A]">
                <FileText className="size-3.5" />
                {totalResources} Resources
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFBEB] px-2.5 py-0.5 font-medium text-[#B45309]">
                <CheckCircle2 className="size-3.5" />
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
              className="h-9 gap-1.5 rounded-md border-[#DCE3FD] bg-[#F7F8FE] px-3.5 text-xs font-semibold text-[#16163A] hover:bg-[#ECF1FE] cursor-pointer"
            >
              <Eye className="size-3.5 text-[#3346C9]" />
              Preview
            </Button>
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Add Content"
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#3346C9] px-4 text-xs font-semibold text-white shadow-xs hover:bg-[#2838A6] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3346C9]/40"
            >
              <Plus className="size-4" />
              Add Content
              <ChevronDown className="size-3.5 opacity-80" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 rounded-xl p-1.5">
              <DropdownMenuItem
                onClick={() => router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/modules/new`)}
                className="gap-2 rounded-lg text-xs font-medium cursor-pointer"
              >
                <FolderPlus className="size-4 text-brand" />
                <span>Add Module</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/lectures/new`)}
                className="gap-2 rounded-lg text-xs font-medium cursor-pointer"
              >
                <Video className="size-4 text-purple-600" />
                <span>Add Lecture</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/labs/new`)}
                className="gap-2 rounded-lg text-xs font-medium cursor-pointer"
              >
                <Code2 className="size-4 text-emerald-600" />
                <span>Add Lab</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/assignments/new`)}
                className="gap-2 rounded-lg text-xs font-medium cursor-pointer"
              >
                <FilePlus className="size-4 text-amber-500" />
                <span>Add Assignment</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/resources/new`)}
                className="gap-2 rounded-lg text-xs font-medium cursor-pointer"
              >
                <FileText className="size-4 text-sky-500" />
                <span>Add Resource</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Tabs Row */}
      <div className="flex items-center gap-5 overflow-x-auto border-b border-border text-sm font-semibold text-muted-foreground sm:gap-8">
        <button
          type="button"
          onClick={() => setActiveTab("modules")}
          className={cn(
            "relative shrink-0 whitespace-nowrap pb-3 pt-1 transition-colors cursor-pointer flex items-center gap-1.5",
            activeTab === "modules" ? "text-brand border-b-2 border-brand font-bold" : "hover:text-foreground"
          )}
        >
          <Layers className="size-4" />
          Modules
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("labs")}
          className={cn(
            "relative shrink-0 whitespace-nowrap pb-3 pt-1 transition-colors cursor-pointer flex items-center gap-1.5",
            activeTab === "labs" ? "text-brand border-b-2 border-brand font-bold" : "hover:text-foreground"
          )}
        >
          <Code2 className="size-4" />
          Labs
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("assignments")}
          className={cn(
            "relative shrink-0 whitespace-nowrap pb-3 pt-1 transition-colors cursor-pointer flex items-center gap-1.5",
            activeTab === "assignments" ? "text-brand border-b-2 border-brand font-bold" : "hover:text-foreground"
          )}
        >
          <FileText className="size-4" />
          Assignments
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("resources")}
          className={cn(
            "relative shrink-0 whitespace-nowrap pb-3 pt-1 transition-colors cursor-pointer flex items-center gap-1.5",
            activeTab === "resources" ? "text-brand border-b-2 border-brand font-bold" : "hover:text-foreground"
          )}
        >
          <Folder className="size-4" />
          Resources
        </button>
      </div>

      {/* Modules Tab View */}
      {activeTab === "modules" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Curriculum Modules & Lectures */}
          <div className="flex flex-col gap-4 lg:col-span-8">
            {/* Subheader */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <h3 className="text-base font-bold text-foreground">
                  Curriculum Modules
                </h3>
                <Badge
                  variant="secondary"
                  className="rounded-full bg-brand/10 text-brand font-medium text-xs px-2.5 py-0.5 border-none"
                >
                  {totalModules} Modules • {totalLecturesCount} Lectures • Semester {semester}
                </Badge>
              </div>

              <div className="flex items-center gap-3">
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
            </div>

            {/* Modules List */}
            <div className="flex flex-col gap-3">
              {modulesList.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border p-12 text-center bg-card shadow-2xs">
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-brand/10 text-brand mb-3">
                    <Folder className="size-6" />
                  </div>
                  <h4 className="text-sm font-bold text-foreground">No Curriculum Modules Yet</h4>
                  <p className="mt-1 text-xs text-muted-foreground max-w-sm">
                    This course does not have any modules created yet. Click below to add your first module and lectures.
                  </p>
                  <div className="mt-4 flex items-center gap-3">
                    <Button
                      size="sm"
                      onClick={() => router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/modules/new`)}
                      className="gap-1.5 rounded-xl bg-brand text-xs font-semibold text-white shadow-2xs hover:bg-brand/90"
                    >
                      <FolderPlus className="size-3.5" />
                      Add Module
                    </Button>
                  </div>
                </div>
              ) : (
                modulesList.map((module, idx) => {
                  const moduleId = module.moduleId || String(idx);
                  const isExpanded =
                    expandedModules[moduleId] ??
                    expandedModules[String(idx)] ??
                    idx === 0;

                  const lectures = module.lectures ?? module.lessons ?? [];
                  const labCount = module.totalLabs ?? module.labs?.length ?? 0;
                  const assignmentCount = module.assignments?.length ?? 0;

                  return (
                    <div
                      key={moduleId}
                      className="rounded-lg border border-border bg-card shadow-2xs transition-colors overflow-hidden"
                    >
                      {/* Module Header Bar */}
                      <div
                        onClick={() => toggleModule(moduleId, idx)}
                        className="flex items-center justify-between px-5 py-3.5 cursor-pointer hover:bg-muted/40 transition-colors select-none"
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
                            className="gap-1 rounded-full border-brand/20 bg-brand/5 text-[11px] font-semibold text-brand px-2.5 py-0.5"
                          >
                            <BookOpen className="size-3" />
                            {lectures.length} {lectures.length === 1 ? "Lecture" : "Lectures"}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="gap-1 rounded-full border-border bg-muted/50 text-[11px] font-semibold text-muted-foreground px-2.5 py-0.5"
                          >
                            <Code2 className="size-3" />
                            {labCount} Labs
                          </Badge>
                          {assignmentCount > 0 && (
                            <Badge
                              variant="outline"
                              className="gap-1 rounded-full border-border bg-muted/50 text-[11px] font-semibold text-muted-foreground px-2.5 py-0.5"
                            >
                              <FileText className="size-3" />
                              {assignmentCount} Assignments
                            </Badge>
                          )}
                          <div className="text-muted-foreground">
                            {isExpanded ? (
                              <ChevronUp className="size-4" />
                            ) : (
                              <ChevronDown className="size-4" />
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Module Body: Lectures list */}
                      {isExpanded && (
                        <div className="border-t border-border/60 bg-muted/5">
                          {lectures.length === 0 ? (
                            <div className="py-6 flex flex-col items-center justify-center gap-2.5 text-center text-xs text-muted-foreground">
                              <span>No lectures created in this module yet.</span>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  router.push(
                                    `${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/lectures/new?moduleId=${encodeURIComponent(module.moduleId || "")}`
                                  );
                                }}
                                className="h-7 text-xs font-semibold rounded-lg gap-1 border-brand/20 bg-brand/5 text-brand hover:bg-brand/10 cursor-pointer"
                              >
                                <Plus className="size-3" />
                                Add First Lecture
                              </Button>
                            </div>
                          ) : (
                            <div className="divide-y divide-border/40">
                              {lectures.map((lec, lIdx) => {
                                const lectureId = lec.lectureId || lec.lessonId || "";
                                const lectureUrl = `${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/lectures/${encodeURIComponent(lectureId)}`;

                                return (
                                  <div
                                    key={lectureId || lIdx}
                                    className="group flex items-center justify-between gap-3 p-3.5 hover:bg-brand-tint/20 transition-all"
                                  >
                                    <Link
                                      href={lectureUrl}
                                      className="flex flex-1 items-center gap-3 min-w-0 cursor-pointer"
                                    >
                                      <div className="flex size-7 items-center justify-center rounded-lg bg-brand/10 text-brand group-hover:bg-brand group-hover:text-white transition-colors shrink-0">
                                        <Video className="size-3.5" />
                                      </div>
                                      <div className="flex flex-col min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <span className="font-mono text-xs font-semibold text-muted-foreground group-hover:text-brand transition-colors">
                                            {lec.lectureNumber || lec.lessonNumber || `${idx + 1}.${lIdx + 1}`}
                                          </span>
                                          <span className="text-sm font-medium text-foreground group-hover:text-brand transition-colors truncate">
                                            {lec.title}
                                          </span>
                                          {lec.isFreePreview && (
                                            <Badge
                                              variant="outline"
                                              className="text-[10px] px-1.5 py-0 text-emerald-600 border-emerald-300 bg-emerald-50"
                                            >
                                              Free Preview
                                            </Badge>
                                          )}
                                        </div>
                                        {lec.durationFormatted && (
                                          <span className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                                            <Clock className="size-3" />
                                            {lec.durationFormatted}
                                          </span>
                                        )}
                                      </div>
                                    </Link>

                                    <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground shrink-0">
                                      <Link
                                        href={`${lectureUrl}/edit`}
                                        className="p-1 rounded-md hover:bg-brand-tint/60 hover:text-brand transition-colors cursor-pointer"
                                        title="Edit Lecture"
                                      >
                                        <Pencil className="size-3.5" />
                                      </Link>
                                      <Link
                                        href={lectureUrl}
                                        className="flex items-center gap-1 group-hover:text-brand transition-colors"
                                      >
                                        <span className="hidden sm:inline text-[11px]">View Details</span>
                                        <ChevronRight className="size-4 group-hover:translate-x-0.5 transition-transform" />
                                      </Link>
                                    </div>
                                  </div>
                                );
                              })}
                              <div className="p-2.5 bg-muted/15 border-t border-border/40 flex items-center justify-between">
                                <span className="text-[11px] text-muted-foreground font-medium pl-2">
                                  {lectures.length} {lectures.length === 1 ? "lecture" : "lectures"} in this module
                                </span>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    router.push(
                                      `${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/lectures/new?moduleId=${encodeURIComponent(module.moduleId || "")}`
                                    );
                                  }}
                                  className="h-7 text-xs font-semibold rounded-lg gap-1 text-brand hover:bg-brand-tint hover:text-brand cursor-pointer"
                                >
                                  <Plus className="size-3" />
                                  Add Lecture
                                </Button>
                              </div>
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

          {/* Right Column: Course Overview & Progress */}
          <div className="flex flex-col gap-6 lg:col-span-4">
            <Card className="gap-3.5 rounded-[18px] border border-[#EDEBF8] bg-white p-5 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
              <div className="flex items-center gap-2.5">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#ECF1FE] text-[#3346C9]">
                  <BookOpen className="size-4" />
                </div>
                <h4 className="text-sm font-bold text-[#16163A]">Course Overview</h4>
              </div>

              <div className="flex flex-col gap-1.5 text-xs">
                <div className="flex items-center justify-between gap-3 rounded-lg bg-[#F7F8FE] px-3 py-2.5">
                  <span className="inline-flex items-center gap-2 text-[#5B5F7A]">
                    <Code2 className="size-3.5 text-[#3346C9]" />
                    Course Code
                  </span>
                  <span className="rounded-md border border-[#DCE3FD] bg-[#ECF1FE] px-2 py-0.5 font-mono text-[11px] font-bold text-[#3346C9]">
                    {course?.courseCode || "N/A"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-lg bg-white px-3 py-2.5">
                  <span className="inline-flex shrink-0 items-center gap-2 text-[#5B5F7A]">
                    <Globe className="size-3.5 text-[#3346C9]" />
                    Department
                  </span>
                  <span className="truncate text-right font-semibold text-[#16163A]" title={course?.departmentName || "General Department"}>
                    {course?.departmentName || "General Department"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-lg bg-[#F7F8FE] px-3 py-2.5">
                  <span className="inline-flex items-center gap-2 text-[#5B5F7A]">
                    <Clock className="size-3.5 text-[#3346C9]" />
                    Semester
                  </span>
                  <span className="rounded-md border border-[#DDD6FE]/70 bg-[#F5F3FF] px-2 py-0.5 text-[11px] font-semibold text-[#6D28D9]">
                    Semester {semester}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-lg bg-white px-3 py-2.5">
                  <span className="inline-flex items-center gap-2 text-[#5B5F7A]">
                    <Layers className="size-3.5 text-[#3346C9]" />
                    Total Curriculum
                  </span>
                  <span className="font-bold tabular-nums text-[#16163A]">
                    {totalModules} Modules • {totalLecturesCount} Lectures
                  </span>
                </div>
              </div>
            </Card>

            <Card className="rounded-[18px] border border-[#DCE3FD] bg-gradient-to-br from-[#EEF2FF]/70 via-white to-white p-5 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-bold text-[#16163A]">Curriculum Readiness</h4>
                  <p className="mt-1 text-xs text-[#5B5F7A]">
                    {readyModulesCount} of {totalModules} modules ready for teaching
                  </p>
                </div>
                <div className="relative inline-flex size-16 shrink-0 items-center justify-center">
                  <svg width={64} height={64} className="-rotate-90">
                    <circle
                      cx={32}
                      cy={32}
                      r={26}
                      fill="none"
                      stroke="#E0E7FF"
                      strokeWidth={6}
                    />
                    <circle
                      cx={32}
                      cy={32}
                      r={26}
                      fill="none"
                      stroke="#3346C9"
                      strokeWidth={6}
                      strokeDasharray={2 * Math.PI * 26}
                      strokeDashoffset={
                        2 * Math.PI * 26 - (Math.max(0, Math.min(100, readinessPct)) / 100) * (2 * Math.PI * 26)
                      }
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute text-xs font-bold tabular-nums text-[#16163A]">
                    {readinessPct}%
                  </span>
                </div>
              </div>
            </Card>

            {/* Lab Submission Overview */}
            <Card className="gap-4 rounded-[18px] border border-[#EDEBF8] bg-white p-5 ring-0 shadow-[0px_4px_16px_0px_rgba(79,47,224,0.06)]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#ECF1FE] text-[#3346C9]">
                    <Code2 className="size-4" />
                  </div>
                  <h4 className="text-sm font-bold text-[#16163A]">
                    Lab Submission Overview
                  </h4>
                </div>
                <span className="rounded-full bg-[#F7F8FE] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#5B5F7A]">
                  {totalSubmissions} total
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Box 1: Total Submissions */}
                <div className="flex items-center gap-3 rounded-xl border border-[#DCE3FD] bg-gradient-to-br from-[#EEF2FF] via-[#F7F9FF] to-white p-3.5">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#3346C9] text-white shadow-xs">
                    <Code2 className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-lg font-bold leading-tight tabular-nums text-[#16163A]">
                      {totalSubmissions}
                    </div>
                    <div className="truncate text-[11px] font-semibold text-[#5B5F7A]">
                      Submissions
                    </div>
                  </div>
                </div>

                {/* Box 2: Graded */}
                <div className="flex items-center gap-3 rounded-xl border border-[#A7F3D0] bg-gradient-to-br from-[#ECFDF5] via-[#F4FDF9] to-white p-3.5">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#10B981] text-white shadow-xs">
                    <Check className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-lg font-bold leading-tight tabular-nums text-[#16163A]">
                      {gradedSubmissions}
                    </div>
                    <div className="truncate text-[11px] font-semibold text-[#047857]">
                      Graded
                    </div>
                  </div>
                </div>

                {/* Box 3: Pending Review */}
                <div className="flex items-center gap-3 rounded-xl border border-[#FDE68A] bg-gradient-to-br from-[#FFFBEB] via-[#FFFDF5] to-white p-3.5">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#F59E0B] text-white shadow-xs">
                    <Clock className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-lg font-bold leading-tight tabular-nums text-[#16163A]">
                      {pendingReview}
                    </div>
                    <div className="truncate text-[11px] font-semibold text-[#B45309]">
                      Pending
                    </div>
                  </div>
                </div>

                {/* Box 4: Needs Attention */}
                <div className="flex items-center gap-3 rounded-xl border border-[#FECDD3] bg-gradient-to-br from-[#FFF1F2] via-[#FFF8F9] to-white p-3.5">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#EF4444] text-white shadow-xs">
                    <X className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-lg font-bold leading-tight tabular-nums text-[#16163A]">
                      {needsAttention}
                    </div>
                    <div className="truncate text-[11px] font-semibold text-[#BE123C]">
                      Flagged
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Labs Tab View */}
      {activeTab === "labs" && (
        <div className="flex flex-col gap-4">
            {/* Subheader */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <h3 className="text-base font-bold text-foreground">
                  Course Labs
                </h3>
                <Badge
                  variant="secondary"
                  className="rounded-full bg-brand/10 text-brand font-medium text-xs px-2.5 py-0.5 border-none"
                >
                  {modulesWithLabs.length} Modules • {totalLabs} Labs • Semester {semester}
                </Badge>
              </div>

              {modulesWithLabs.length > 0 && (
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
              )}
            </div>

            {/* Module Accordions */}
            <div className="flex flex-col gap-3">
              {modulesWithLabs.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border p-12 text-center bg-card shadow-2xs">
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-brand/10 text-brand mb-3">
                    <Code2 className="size-6" />
                  </div>
                  <h4 className="text-sm font-bold text-foreground">No Course Labs Yet</h4>
                  <p className="mt-1 text-xs text-muted-foreground max-w-sm">
                    No labs have been created in this course yet. Click below to add your first lab.
                  </p>
                  <div className="mt-4 flex items-center gap-3">
                    <Button
                      size="sm"
                      onClick={() => router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/labs/new`)}
                      className="gap-1.5 rounded-xl bg-brand text-xs font-semibold text-white shadow-2xs hover:bg-brand/90"
                    >
                      <Plus className="size-3.5" />
                      Add Lab
                    </Button>
                  </div>
                </div>
              ) : (
                modulesWithLabs.map((module, idx) => {
                  const moduleId = module.moduleId || String(idx);
                  const isExpanded =
                    expandedModules[moduleId] ??
                    expandedModules[String(idx)] ??
                    idx === 0;

                  const moduleLabs: LessonLabItemDto[] = module.labs;

                  const labCount =
                    module.totalLabs ?? moduleLabs.filter((l) => Boolean(l.labId)).length;

                  const totalPoints =
                    module.totalPoints ??
                    moduleLabs.reduce((sum, item) => sum + (item.points || 0), 0);

                  return (
                    <div
                      key={moduleId}
                      className="rounded-lg border border-border bg-card shadow-2xs transition-colors overflow-hidden"
                    >
                      {/* Module Header Bar */}
                      <div
                        onClick={() => toggleModule(moduleId, idx)}
                        className="flex items-center justify-between px-5 py-3.5 cursor-pointer hover:bg-muted/40 transition-colors select-none"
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
                                    const targetLabId = lab.labId || lab.lessonId || "";
                                    const labUrl = targetLabId
                                      ? `${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/labs/${encodeURIComponent(targetLabId)}`
                                      : undefined;

                                    return (
                                      <tr
                                        key={lab.labId || lab.lessonId || lIdx}
                                        onClick={() => {
                                          if (labUrl) router.push(labUrl);
                                        }}
                                        className="hover:bg-brand-tint/15 transition-colors cursor-pointer group"
                                      >
                                        <td className="py-3 pl-4 pr-2 font-mono text-muted-foreground font-medium group-hover:text-brand transition-colors">
                                          {lab.labNumber || `1.${lIdx + 1}`}
                                        </td>
                                        <td className="py-3 px-3 font-medium text-foreground">
                                          {labUrl ? (
                                            <Link
                                              href={labUrl}
                                              className="group-hover:text-brand transition-colors font-semibold hover:underline"
                                              onClick={(e) => e.stopPropagation()}
                                            >
                                              {lab.title}
                                            </Link>
                                          ) : (
                                            lab.title
                                          )}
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
                                              {lab.type || "Lecture"}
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
                                                {labUrl ? (
                                                  <Link
                                                    href={labUrl}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="p-1 rounded hover:bg-muted hover:text-brand cursor-pointer transition-colors"
                                                    title="View Lab Details"
                                                  >
                                                    <Eye className="size-3.5" />
                                                  </Link>
                                                ) : (
                                                  <button
                                                    type="button"
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      handleActionClick(`View ${lab.title}`);
                                                    }}
                                                    className="p-1 rounded hover:bg-muted hover:text-foreground cursor-pointer"
                                                    title="View Lab Details"
                                                  >
                                                    <Eye className="size-3.5" />
                                                  </button>
                                                )}
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    router.push(
                                                      `${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/labs/${encodeURIComponent(lab.labId ?? "")}/edit`
                                                    );
                                                  }}
                                                  className="p-1 rounded hover:bg-muted hover:text-brand cursor-pointer"
                                                  title="Edit Lab"
                                                >
                                                  <Pencil className="size-3.5" />
                                                </button>
                                                <button
                                                  type="button"
                                                  disabled={deleteLabMutation.isPending}
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDeleteLab(lab.labId!, lab.title);
                                                  }}
                                                  className="p-1 rounded hover:bg-muted hover:text-destructive cursor-pointer transition-colors"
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
                                                    `${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/labs/new?${new URLSearchParams({ moduleId: String(moduleId) })}`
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
                            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground gap-2">
                              <p>No labs created in this module yet.</p>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  router.push(
                                    `${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/labs/new?${new URLSearchParams({ moduleId: String(moduleId) })}`
                                  )
                                }
                                className="h-7 gap-1 px-2.5 text-[11px] font-semibold text-brand hover:text-brand hover:bg-brand/10"
                              >
                                <Plus className="size-3" />
                                Add Lab to this Module
                              </Button>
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
      )}

      {/* Assignments Tab View */}
      {activeTab === "assignments" && (
        <div className="flex flex-col gap-4">
          {/* Subheader */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <h3 className="text-base font-bold text-foreground">
                  Course Assignments
                </h3>
                <Badge
                  variant="secondary"
                  className="rounded-full bg-brand/10 text-brand font-medium text-xs px-2.5 py-0.5 border-none"
                >
                  {allAssignmentsList.length} Assignments • {totalAssignmentPoints} Points • Semester {semester}
                </Badge>
              </div>
            </div>

            {/* Assignments Content */}
            {allAssignmentsList.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border p-12 text-center bg-card shadow-2xs">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500 mb-3">
                  <FileText className="size-6" />
                </div>
                <h4 className="text-sm font-bold text-foreground">No Course Assignments Yet</h4>
                <p className="mt-1 text-xs text-muted-foreground max-w-sm">
                  Create practice tasks, quizzes, or homework assignments for enrolled students.
                </p>
                <div className="mt-4">
                  <Button
                    size="sm"
                    onClick={() => router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/assignments/new`)}
                    className="gap-1.5 rounded-xl bg-brand text-xs font-semibold text-white shadow-2xs hover:bg-brand/90"
                  >
                    <Plus className="size-3.5" />
                    Add First Assignment
                  </Button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-card shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border/80 bg-muted/40 text-muted-foreground font-semibold">
                      <tr>
                        <th className="py-2.5 pl-4 pr-2">Assignment</th>
                        <th className="py-2.5 px-3">Module / Placement</th>
                        <th className="py-2.5 px-3">Points</th>
                        <th className="py-2.5 px-3">Due Date</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 pr-4 pl-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {allAssignmentsList.map((assign, aIdx) => {
                        const isPublished = assign.visibility === ContentVisibility.VisibleToStudents;
                        const assignmentUrl = `${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/assignments/${encodeURIComponent(assign.id)}`;

                        return (
                          <tr
                            key={assign.id || aIdx}
                            onClick={() => router.push(assignmentUrl)}
                            className="hover:bg-amber-500/5 transition-colors cursor-pointer group"
                          >
                            <td className="py-3 pl-4 pr-2 font-medium text-foreground">
                              <div className="flex items-center gap-2.5">
                                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 group-hover:scale-105 transition-transform">
                                  <FileText className="size-4" />
                                </div>
                                <div className="flex flex-col">
                                  <Link
                                    href={assignmentUrl}
                                    onClick={(e) => e.stopPropagation()}
                                    className="font-semibold text-foreground text-xs group-hover:text-brand transition-colors hover:underline"
                                  >
                                    {assign.title}
                                  </Link>
                                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                    <span className="font-mono font-medium">{assign.assignmentCode || `A-${aIdx + 1}`}</span>
                                    {assign.lessonTitle && (
                                      <>
                                        <span>•</span>
                                        <span>{assign.lessonTitle}</span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3 text-muted-foreground">
                              {assign.moduleTitle || "General Course"}
                            </td>
                            <td className="py-3 px-3 font-semibold text-foreground">
                              {assign.totalPoints} pts
                            </td>
                            <td className="py-3 px-3 text-muted-foreground font-medium">
                              {assign.dueDate || "No deadline"}
                            </td>
                            <td className="py-3 px-3">
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                  isPublished
                                    ? "border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                                    : "border border-border bg-muted/60 text-muted-foreground"
                                )}
                              >
                                {isPublished ? "Published" : "Draft"}
                              </span>
                            </td>
                            <td className="py-3 pr-4 pl-3 text-right">
                              <div className="flex items-center justify-end gap-1.5 text-muted-foreground">
                                <Link
                                  href={assignmentUrl}
                                  onClick={(e) => e.stopPropagation()}
                                  className="p-1 rounded hover:bg-muted hover:text-brand cursor-pointer transition-colors"
                                  title="View Assignment Details"
                                >
                                  <Eye className="size-3.5" />
                                </Link>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    router.push(
                                      `${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/assignments/${encodeURIComponent(assign.id)}/edit`
                                    );
                                  }}
                                  className="p-1 rounded hover:bg-muted hover:text-foreground cursor-pointer"
                                  title="Edit Assignment"
                                >
                                  <Pencil className="size-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteAssignment(assign.id, assign.title);
                                  }}
                                  className="p-1 rounded hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                                  title="Delete Assignment"
                                >
                                  <Trash2 className="size-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
        </div>
      )}

      {/* Resources Tab View */}
      {activeTab === "resources" && (
        <div className="flex flex-col gap-4">
          {/* Subheader */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <h3 className="text-base font-bold text-foreground">
                  Course Learning Resources
                </h3>
                <Badge
                  variant="secondary"
                  className="rounded-full bg-brand/10 text-brand font-medium text-xs px-2.5 py-0.5 border-none"
                >
                  {allResourcesList.length} Resources • Semester {semester}
                </Badge>
              </div>
            </div>

            {/* Resources Content */}
            {allResourcesList.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border p-12 text-center bg-card shadow-2xs">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 mb-3">
                  <Folder className="size-6" />
                </div>
                <h4 className="text-sm font-bold text-foreground">No Course Resources Yet</h4>
                <p className="mt-1 text-xs text-muted-foreground max-w-sm">
                  Add downloadable documents, slide decks, reference materials, or external documentation for enrolled students.
                </p>
                <div className="mt-4">
                  <Button
                    size="sm"
                    onClick={() => router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/resources/new`)}
                    className="gap-1.5 rounded-xl bg-brand text-xs font-semibold text-white shadow-2xs hover:bg-brand/90"
                  >
                    <Plus className="size-3.5" />
                    Add First Resource
                  </Button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-card shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border/80 bg-muted/40 text-muted-foreground font-semibold">
                      <tr>
                        <th className="py-2.5 pl-4 pr-2">Resource</th>
                        <th className="py-2.5 px-3">Type</th>
                        <th className="py-2.5 px-3">Module / Placement</th>
                        <th className="py-2.5 px-3">Size / Link</th>
                        <th className="py-2.5 pr-4 pl-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {allResourcesList.map((res, rIdx) => {
                        const typeLower = (res.type || "").toLowerCase();
                        const isVideo = typeLower.includes("video");
                        const isLink = typeLower.includes("link") || typeLower.includes("external");
                        const resourceUrl = `${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/resources/${encodeURIComponent(res.id)}`;

                        return (
                          <tr
                            key={res.id || rIdx}
                            onClick={() => router.push(resourceUrl)}
                            className="hover:bg-sky-500/5 transition-colors cursor-pointer group"
                          >
                            <td className="py-3 pl-4 pr-2 font-medium text-foreground">
                              <div className="flex items-center gap-2.5">
                                <div className={`flex size-8 shrink-0 items-center justify-center rounded-lg group-hover:scale-105 transition-transform ${isVideo
                                    ? "bg-purple-500/10 text-purple-600"
                                    : isLink
                                      ? "bg-emerald-500/10 text-emerald-600"
                                      : "bg-sky-500/10 text-sky-600"
                                  }`}>
                                  {isVideo ? (
                                    <Video className="size-4" />
                                  ) : isLink ? (
                                    <Globe className="size-4" />
                                  ) : (
                                    <FileText className="size-4" />
                                  )}
                                </div>
                                <div className="flex flex-col">
                                  <Link
                                    href={resourceUrl}
                                    onClick={(e) => e.stopPropagation()}
                                    className="font-semibold text-foreground text-xs group-hover:text-brand transition-colors hover:underline"
                                  >
                                    {res.title}
                                  </Link>
                                  {res.lectureTitle && (
                                    <span className="text-[11px] text-muted-foreground">
                                      Lecture: {res.lectureTitle}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <Badge
                                variant="outline"
                                className={`text-[10px] px-2 py-0 font-medium ${isVideo
                                    ? "border-purple-300 bg-purple-50 text-purple-700"
                                    : isLink
                                      ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                                      : "border-sky-300 bg-sky-50 text-sky-700"
                                  }`}
                              >
                                {res.type || "File"}
                              </Badge>
                            </td>
                            <td className="py-3 px-3 text-muted-foreground">
                              {res.moduleTitle || "General Course"}
                            </td>
                            <td className="py-3 px-3 text-muted-foreground font-mono text-[11px]">
                              {res.fileSizeBytes
                                ? `${(res.fileSizeBytes / 1024).toFixed(1)} KB`
                                : isLink
                                  ? "Web Link"
                                  : "—"}
                            </td>
                            <td className="py-3 pr-4 pl-3 text-right">
                              <div className="flex items-center justify-end gap-1.5 text-muted-foreground">
                                <Link
                                  href={resourceUrl}
                                  onClick={(e) => e.stopPropagation()}
                                  className="p-1 rounded hover:bg-muted hover:text-brand cursor-pointer transition-colors"
                                  title="View Resource Details"
                                >
                                  <Eye className="size-3.5" />
                                </Link>
                                {res.url && (
                                  <a
                                    href={res.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="p-1 rounded hover:bg-muted hover:text-brand transition-colors"
                                    title="Open / Download Resource"
                                  >
                                    <ExternalLink className="size-3.5" />
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteResource(res.id, res.title);
                                  }}
                                  className="p-1 rounded hover:bg-muted hover:text-destructive transition-colors cursor-pointer"
                                  title="Delete Resource"
                                >
                                  <Trash2 className="size-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <DeleteConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !isDeletingItem) {
            setDeleteTarget(null);
          }
        }}
        title={
          deleteTarget?.type === "assignment"
            ? "Delete Assignment"
            : deleteTarget?.type === "resource"
            ? "Delete Resource"
            : "Delete Lab"
        }
        itemName={deleteTarget?.title}
        loading={isDeletingItem}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
