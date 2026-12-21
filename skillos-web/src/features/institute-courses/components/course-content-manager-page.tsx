"use client";

import { CoursePublishingPanel } from "./course-publishing-panel";
import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ProgressRing } from "@/components/shared/progress-ring";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { cn } from "@/lib/utils";
import { INSTITUTE_COURSES_PATH } from "@/lib/routes";
import { toSafeResourceUrl } from "../lib/media-url";
import { useCoursesBasePath } from "../hooks/use-courses-base-path";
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
  useDeleteCourseLecture,
  useDeleteCourseModule,
  useDeleteCourseResource,
} from "../hooks/use-institute-courses";
import { ContentVisibility } from "@/services/types/enums";
import { toast } from "sonner";
import { DeleteConfirmDialog } from "@/components/ui/confirm-dialog";

interface Props {
  slug: string;
}

export function CourseContentManagerSkeleton() {
  return (
    <SkeletonScreen label="Loading course details" className="flex flex-col gap-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-28 rounded" />
        <Skeleton className="h-8 w-48 rounded-lg sm:h-9" />
        <Skeleton className="h-4 w-96 max-w-full rounded-md" />
      </div>

      {/* Course Hero Card */}
      <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-2xs md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-4">
          <Skeleton className="size-14 shrink-0 rounded-2xl sm:size-16" />
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-6 w-56 rounded-md sm:w-72" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Skeleton className="h-3.5 w-20 rounded" />
              <Skeleton className="h-3.5 w-16 rounded" />
              <Skeleton className="h-3.5 w-24 rounded" />
              <Skeleton className="h-3.5 w-24 rounded" />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2.5 self-start md:self-center">
          <Skeleton className="h-9 w-24 rounded-xl" />
          <Skeleton className="h-9 w-32 rounded-xl" />
        </div>
      </div>

      {/* Tabs Row */}
      <div className="flex items-center gap-8 border-b border-border pb-3">
        <Skeleton className="h-5 w-20 rounded" />
        <Skeleton className="h-5 w-16 rounded" />
        <Skeleton className="h-5 w-24 rounded" />
        <Skeleton className="h-5 w-22 rounded" />
      </div>

      {/* Main 2-Column Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Curriculum Modules */}
        <div className="flex flex-col gap-4 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-5 w-36 rounded-md" />
              <Skeleton className="h-5 w-44 rounded-full" />
            </div>
            <Skeleton className="h-4 w-24 rounded" />
          </div>

          {/* Expanded Module Card Skeleton */}
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-2xs">
            <div className="flex items-center justify-between px-4 py-3.5">
              <div className="flex items-center gap-3">
                <Skeleton className="size-4 rounded" />
                <Skeleton className="size-5 rounded-md" />
                <Skeleton className="h-4 w-48 rounded" />
              </div>
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-20 rounded-md" />
                <Skeleton className="h-5 w-16 rounded-md" />
                <Skeleton className="size-4 rounded" />
              </div>
            </div>
            <div className="flex flex-col divide-y divide-border/60 border-t border-border/60">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-8 rounded-lg" />
                    <div className="flex flex-col gap-1.5">
                      <Skeleton className="h-4 w-44 rounded sm:w-56" />
                      <Skeleton className="h-3 w-28 rounded" />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-6 w-16 rounded-md" />
                    <Skeleton className="size-7 rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Collapsed Module Card Skeletons */}
          {Array.from({ length: 2 }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3.5 shadow-2xs"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="size-4 rounded" />
                <Skeleton className="size-5 rounded-md" />
                <Skeleton className="h-4 w-44 rounded sm:w-56" />
              </div>
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-20 rounded-md" />
                <Skeleton className="h-5 w-16 rounded-md" />
                <Skeleton className="size-4 rounded" />
              </div>
            </div>
          ))}
        </div>

        {/* Right Column: Overview & Metrics */}
        <div className="flex flex-col gap-6 lg:col-span-4">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
            <Skeleton className="mb-4 h-5 w-36 rounded-md" />
            <div className="flex flex-col gap-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "flex items-center justify-between gap-4",
                    idx < 3 && "border-b border-border/60 pb-2.5",
                  )}
                >
                  <Skeleton className="h-3.5 w-24 rounded" />
                  <Skeleton className="h-4 w-28 rounded" />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-40 rounded-md" />
              <Skeleton className="h-4 w-10 rounded" />
            </div>
            <Skeleton className="mt-3 h-2 w-full rounded-full" />
            <Skeleton className="mt-2.5 h-3.5 w-48 rounded" />
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
            <Skeleton className="mb-4 h-5 w-44 rounded-md" />
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-16 rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </SkeletonScreen>
  );
}

export function CourseContentManagerPage({ slug }: Props) {
  const coursesBasePath = useCoursesBasePath();
  const router = useRouter();
  const pathname = usePathname();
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
  const deleteModuleMutation = useDeleteCourseModule(slug);
  const deleteLectureMutation = useDeleteCourseLecture(slug);

  const [deleteTarget, setDeleteTarget] = useState<{
    type: "assignment" | "resource" | "lab" | "module" | "lecture";
    id: string;
    title: string;
  } | null>(null);

  const isDeletingItem =
    deleteAssignmentMutation.isPending ||
    deleteResourceMutation.isPending ||
    deleteLabMutation.isPending ||
    deleteModuleMutation.isPending ||
    deleteLectureMutation.isPending;

  const handleDeleteAssignment = (assignmentId: string, title: string) => {
    setDeleteTarget({ type: "assignment", id: assignmentId, title });
  };

  const handleDeleteResource = (resourceId: string, title: string) => {
    setDeleteTarget({ type: "resource", id: resourceId, title });
  };

  const handleDeleteLab = (labId: string, title: string) => {
    setDeleteTarget({ type: "lab", id: labId, title });
  };

  const handleDeleteModule = (moduleId: string, title: string) => {
    setDeleteTarget({ type: "module", id: moduleId, title });
  };

  const handleDeleteLecture = (lectureId: string, title: string) => {
    setDeleteTarget({ type: "lecture", id: lectureId, title });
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
      } else if (deleteTarget.type === "module") {
        await deleteModuleMutation.mutateAsync(deleteTarget.id);
        toast.success("Module deleted successfully");
      } else if (deleteTarget.type === "lecture") {
        await deleteLectureMutation.mutateAsync(deleteTarget.id);
        toast.success("Lecture deleted successfully");
      }
      setDeleteTarget(null);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, `Failed to delete ${deleteTarget.type}`));
    }
  };

  const [prevTabParam, setPrevTabParam] = useState(tabParam);
  const [activeTab, setActiveTab] = useState<"modules" | "labs" | "assignments" | "resources">(initialTab);
  if (tabParam !== prevTabParam) {
    setPrevTabParam(tabParam);
    setActiveTab(initialTab);
  }

  const handleTabChange = (tab: "modules" | "labs" | "assignments" | "resources") => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      const nextUrl = tab === "modules" ? pathname : `${pathname}?tab=${tab}`;
      window.history.replaceState(null, "", nextUrl);
    }
  };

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
    return <CourseContentManagerSkeleton />;
  }

  if (isError || !course) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <div className="size-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-3">
          <BookOpen className="size-6" />
        </div>
        <h3 className="text-base font-semibold text-foreground">Course not found</h3>
        <p className="mt-1 text-sm text-muted-foreground max-w-sm">
          {error ? getErrorMessage(error, "The requested course could not be found.") : "The requested course could not be found."}
        </p>
        <Link href={coursesBasePath} className="mt-4">
          <Button variant="outline" className="h-9 rounded-xl px-4 text-sm font-medium">
            Back to Courses
          </Button>
        </Link>
      </div>
    );
  }

  const courseTitle = course?.title || "";
  const semester = course?.semester ?? 0;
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

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <Link
            href={coursesBasePath}
            className="flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            Back to Courses
          </Link>
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          Manage Course
        </h1>
        <p className="text-sm text-muted-foreground">
          Build interactive coding labs, add resources, assignments and manage grading.
        </p>
      </div>

      <CoursePublishingPanel course={course} />

      {/* Course Hero Card */}
      <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-xs md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-4">
          {/* Course Banner Thumbnail or Fallback Icon */}
          {course.thumbnailUrl ? (
            <div className="relative aspect-[16/9] w-28 shrink-0 overflow-hidden rounded-xl border border-border bg-muted shadow-xs sm:w-36">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={course.thumbnailUrl}
                alt={courseTitle}
                className="size-full object-cover"
              />
            </div>
          ) : (
            <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-brand text-white shadow-xs sm:size-16">
              <BookOpen className="size-7 sm:size-8" />
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-foreground sm:text-xl">
                {courseTitle}
              </h2>
              <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold", course.isPublished ? "border-status-success/30 bg-status-success-soft text-status-success" : "border-border bg-muted text-muted-foreground")}>
                {course.isPublished ? "Published" : "Draft"}
              </span>
            </div>

            {/* Counters row */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground sm:gap-4">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Layers className="size-3.5 text-brand" />
                {totalModules} Modules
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
        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-center">
          {coursesBasePath !== INSTITUTE_COURSES_PATH && !course.programmeCourseId && (
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href={`/courses/${slug}`} target="_blank" />}
              className="h-10 gap-1.5 rounded-full border-border bg-card px-5 text-[15px] font-semibold text-foreground hover:bg-muted/60"
            >
              <Eye className="size-4 text-muted-foreground" />
              Preview
            </Button>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Add Content"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand px-5 text-[15px] font-semibold text-white shadow-xs hover:bg-brand-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              <Plus className="size-4" />
              Add Content
              <ChevronDown className="size-3.5 opacity-80" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 rounded-xl p-1.5">
              <DropdownMenuItem
                onClick={() => router.push(`${coursesBasePath}/${encodeURIComponent(slug)}/modules/new`)}
                className="gap-2 rounded-lg text-sm font-medium cursor-pointer"
              >
                <FolderPlus className="size-4 text-brand" />
                <span>Add Module</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => router.push(`${coursesBasePath}/${encodeURIComponent(slug)}/lectures/new`)}
                className="gap-2 rounded-lg text-sm font-medium cursor-pointer"
              >
                <Video className="size-4 text-brand-accent" />
                <span>Add Lecture</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => router.push(`${coursesBasePath}/${encodeURIComponent(slug)}/labs/new`)}
                className="gap-2 rounded-lg text-sm font-medium cursor-pointer"
              >
                <Code2 className="size-4 text-status-success" />
                <span>Add Lab</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => router.push(`${coursesBasePath}/${encodeURIComponent(slug)}/assignments/new`)}
                className="gap-2 rounded-lg text-sm font-medium cursor-pointer"
              >
                <FilePlus className="size-4 text-status-warning" />
                <span>Add Assignment</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => router.push(`${coursesBasePath}/${encodeURIComponent(slug)}/resources/new`)}
                className="gap-2 rounded-lg text-sm font-medium cursor-pointer"
              >
                <FileText className="size-4 text-brand-accent" />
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
          onClick={() => handleTabChange("modules")}
          className={cn(
            "relative pb-3 pt-1 transition-colors cursor-pointer flex items-center gap-1.5",
            activeTab === "modules" ? "text-brand border-b-2 border-brand font-bold" : "hover:text-foreground"
          )}
        >
          <Layers className="size-4" />
          Modules
        </button>
        <button
          type="button"
          onClick={() => handleTabChange("labs")}
          className={cn(
            "relative pb-3 pt-1 transition-colors cursor-pointer flex items-center gap-1.5",
            activeTab === "labs" ? "text-brand border-b-2 border-brand font-bold" : "hover:text-foreground"
          )}
        >
          <Code2 className="size-4" />
          Labs
        </button>
        <button
          type="button"
          onClick={() => handleTabChange("assignments")}
          className={cn(
            "relative pb-3 pt-1 transition-colors cursor-pointer flex items-center gap-1.5",
            activeTab === "assignments" ? "text-brand border-b-2 border-brand font-bold" : "hover:text-foreground"
          )}
        >
          <FileText className="size-4" />
          Assignments
        </button>
        <button
          type="button"
          onClick={() => handleTabChange("resources")}
          className={cn(
            "relative pb-3 pt-1 transition-colors cursor-pointer flex items-center gap-1.5",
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
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="text-base font-semibold text-foreground">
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
                  <h4 className="text-base font-semibold text-foreground">No Curriculum Modules Yet</h4>
                  <p className="mt-1 text-sm text-muted-foreground max-w-sm">
                    This course does not have any modules created yet. Click below to add your first module and lectures.
                  </p>
                  <div className="mt-4 flex items-center gap-3">
                    <Button
                      onClick={() => router.push(`${coursesBasePath}/${encodeURIComponent(slug)}/modules/new`)}
                      className="h-9 gap-1.5 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-2xs hover:bg-brand-light cursor-pointer"
                    >
                      <FolderPlus className="size-4" />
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
                      className="rounded-xl border border-border bg-card shadow-xs transition-all overflow-hidden"
                    >
                      {/* Module Header Bar */}
                      <div className="flex items-center justify-between hover:bg-muted/40 transition-colors">
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() => toggleModule(moduleId, idx)}
                          className="flex flex-1 items-center justify-between px-4 py-3.5 text-left cursor-pointer select-none"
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
                              className="h-7 gap-1.5 rounded-full border-brand/20 bg-brand-soft px-3.5 py-1 text-[13px] font-semibold text-brand [&>svg]:size-3!"
                            >
                              <BookOpen />
                              {lectures.length} {lectures.length === 1 ? "Lecture" : "Lectures"}
                            </Badge>
                            <Badge
                              variant="outline"
                              className="h-7 gap-1.5 rounded-full border-border bg-muted/50 px-3.5 py-1 text-[13px] font-semibold text-muted-foreground [&>svg]:size-3!"
                            >
                              <Code2 />
                              {labCount} {labCount === 1 ? "Lab" : "Labs"}
                            </Badge>
                            {assignmentCount > 0 && (
                              <Badge
                                variant="outline"
                                className="h-7 gap-1.5 rounded-full border-border bg-muted/50 px-3.5 py-1 text-[13px] font-semibold text-muted-foreground [&>svg]:size-3!"
                              >
                                <FileText />
                                {assignmentCount} {assignmentCount === 1 ? "Assignment" : "Assignments"}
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
                        </button>
                        {module.moduleId && (
                          <button
                            type="button"
                            onClick={() => handleDeleteModule(module.moduleId!, module.title || `Module ${idx + 1}`)}
                            aria-label={`Delete ${module.title || `Module ${idx + 1}`}`}
                            title="Delete Module"
                            className="mr-3 inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        )}
                      </div>

                      {/* Module Body: Lectures list */}
                      {isExpanded && (
                        <div className="border-t border-border/60 bg-muted/5">
                          {lectures.length === 0 ? (
                            <div className="py-6 flex flex-col items-center justify-center gap-3 text-center text-sm text-muted-foreground">
                              <span>No lectures created in this module yet.</span>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  router.push(
                                    `${coursesBasePath}/${encodeURIComponent(slug)}/lectures/new?moduleId=${encodeURIComponent(module.moduleId || "")}`
                                  );
                                }}
                                className="h-8 text-xs font-semibold rounded-lg px-3 gap-1.5 border-brand/20 bg-brand/5 text-brand hover:bg-brand/10 cursor-pointer"
                              >
                                <Plus className="size-3.5" />
                                Add First Lecture
                              </Button>
                            </div>
                          ) : (
                            <div className="divide-y divide-border/40">
                              {lectures.map((lec, lIdx) => {
                                const lectureId = lec.lectureId || lec.lessonId || "";
                                const lectureUrl = `${coursesBasePath}/${encodeURIComponent(slug)}/lectures/${encodeURIComponent(lectureId)}`;
                                const lectureLabs = (module.labs ?? []).filter(
                                  (lab) => Boolean(lab.labId) && lab.lessonId === lectureId
                                );
                                const lectureAssignments = (module.assignments ?? []).filter(
                                  (assign) => assign.lessonId === lectureId
                                );

                                return (
                                  <div key={lectureId || lIdx} className="flex flex-col">
                                    <div className="group flex items-center justify-between p-3.5 hover:bg-brand-tint/20 transition-all">
                                      <Link
                                        href={lectureUrl}
                                        className="flex flex-1 items-center gap-3 min-w-0 pr-3"
                                      >
                                        <div className="flex size-8 items-center justify-center rounded-lg bg-brand/10 text-brand group-hover:bg-brand group-hover:text-white transition-colors shrink-0">
                                          <Video className="size-4" />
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
                                                className="text-xs px-2 py-0 text-status-success border-status-success/30 bg-status-success-soft"
                                              >
                                                Free Preview
                                              </Badge>
                                            )}
                                          </div>
                                          {lec.durationFormatted && (
                                            <span className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                              <Clock className="size-3" />
                                              {lec.durationFormatted}
                                            </span>
                                          )}
                                        </div>
                                      </Link>

                                      <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground shrink-0">
                                        <Link
                                          href={`${lectureUrl}/edit?from=modules`}
                                          aria-label={`Edit ${lec.title}`}
                                          className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-brand hover:bg-brand-tint/30 hover:text-brand cursor-pointer"
                                          title="Edit Lecture"
                                        >
                                          <Pencil className="size-4" />
                                        </Link>
                                        {lectureId && (
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteLecture(lectureId, lec.title)}
                                            aria-label={`Delete ${lec.title}`}
                                            title="Delete Lecture"
                                            className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                                          >
                                            <Trash2 className="size-4" />
                                          </button>
                                        )}
                                        <Link
                                          href={lectureUrl}
                                          className="flex items-center gap-1 group-hover:text-brand transition-colors"
                                        >
                                          <span className="hidden sm:inline text-xs">View Details</span>
                                          <ChevronRight className="size-4 group-hover:translate-x-0.5 transition-transform" />
                                        </Link>
                                      </div>
                                    </div>

                                    {/* Nested Labs & Assignments under this Lecture */}
                                    {(lectureLabs.length > 0 || lectureAssignments.length > 0) && (
                                      <div className="ml-8 mr-3.5 mb-3 flex flex-col gap-1.5 border-l-2 border-brand/20 pl-3.5">
                                        {lectureLabs.map((lab, labIdx) => {
                                          const labId = lab.labId!;
                                          const labUrl = `${coursesBasePath}/${encodeURIComponent(slug)}/labs/${encodeURIComponent(labId)}`;

                                          return (
                                            <div
                                              key={labId || labIdx}
                                              className="group/item flex items-center justify-between rounded-xl border border-border/70 bg-card px-3 py-2 hover:border-brand/40 hover:bg-brand-tint/10 transition-colors"
                                            >
                                              <Link
                                                href={labUrl}
                                                className="flex flex-1 items-center gap-2.5 min-w-0 pr-2"
                                              >
                                                <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                                                  <Code2 className="size-3.5" />
                                                </div>
                                                <div className="flex flex-col min-w-0">
                                                  <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                                                      {lab.labNumber || `L-${labIdx + 1}`}
                                                    </span>
                                                    <span className="text-xs font-semibold text-foreground group-hover/item:text-brand truncate">
                                                      {lab.title}
                                                    </span>
                                                    <Badge
                                                      variant="outline"
                                                      className="rounded-md border-brand/20 bg-brand/5 px-1.5 py-0 text-[10px] font-semibold text-brand"
                                                    >
                                                      Lab • {lab.points} pts
                                                    </Badge>
                                                  </div>
                                                </div>
                                              </Link>

                                              <div className="flex items-center gap-1.5 shrink-0">
                                                <Link
                                                  href={`${labUrl}/edit?from=modules`}
                                                  aria-label={`Edit ${lab.title}`}
                                                  className="inline-flex size-7 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-brand hover:text-brand"
                                                  title="Edit Lab"
                                                >
                                                  <Pencil className="size-3.5" />
                                                </Link>
                                                <Link
                                                  href={labUrl}
                                                  className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:text-brand"
                                                  title="View Lab"
                                                >
                                                  <ChevronRight className="size-3.5" />
                                                </Link>
                                              </div>
                                            </div>
                                          );
                                        })}

                                        {lectureAssignments.map((assign, aIdx) => {
                                          const assignmentUrl = `${coursesBasePath}/${encodeURIComponent(slug)}/assignments/${encodeURIComponent(assign.id)}`;

                                          return (
                                            <div
                                              key={assign.id || aIdx}
                                              className="group/item flex items-center justify-between rounded-xl border border-border/70 bg-card px-3 py-2 hover:border-status-warning/30 hover:bg-status-warning/5 transition-colors"
                                            >
                                              <Link
                                                href={assignmentUrl}
                                                className="flex flex-1 items-center gap-2.5 min-w-0 pr-2"
                                              >
                                                <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-status-warning/10 text-status-warning">
                                                  <FileText className="size-3.5" />
                                                </div>
                                                <div className="flex flex-col min-w-0">
                                                  <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                                                      {assign.assignmentCode || `A-${aIdx + 1}`}
                                                    </span>
                                                    <span className="text-xs font-semibold text-foreground group-hover/item:text-brand truncate">
                                                      {assign.title}
                                                    </span>
                                                    <Badge
                                                      variant="outline"
                                                      className="rounded-md border-status-warning/30 bg-status-warning-soft/70 px-1.5 py-0 text-[10px] font-semibold text-status-warning"
                                                    >
                                                      Assignment • {assign.totalPoints} pts
                                                    </Badge>
                                                    {assign.dueDate && (
                                                      <span className="text-[11px] text-muted-foreground">
                                                        Due {assign.dueDate}
                                                      </span>
                                                    )}
                                                  </div>
                                                </div>
                                              </Link>

                                              <div className="flex items-center gap-1.5 shrink-0">
                                                <Link
                                                  href={`${assignmentUrl}/edit?from=modules`}
                                                  aria-label={`Edit ${assign.title}`}
                                                  className="inline-flex size-7 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-brand hover:text-brand"
                                                  title="Edit Assignment"
                                                >
                                                  <Pencil className="size-3.5" />
                                                </Link>
                                                <Link
                                                  href={assignmentUrl}
                                                  className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:text-brand"
                                                  title="View Assignment"
                                                >
                                                  <ChevronRight className="size-3.5" />
                                                </Link>
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                              <div className="p-2.5 bg-muted/15 border-t border-border/40 flex items-center justify-between">
                                <span className="text-xs text-muted-foreground font-medium pl-2">
                                  {lectures.length} {lectures.length === 1 ? "lecture" : "lectures"} in this module
                                </span>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    router.push(
                                      `${coursesBasePath}/${encodeURIComponent(slug)}/lectures/new?moduleId=${encodeURIComponent(module.moduleId || "")}`
                                    );
                                  }}
                                  className="h-8 px-3 text-xs font-semibold rounded-lg gap-1.5 text-brand hover:bg-brand-tint hover:text-brand cursor-pointer"
                                >
                                  <Plus className="size-3.5" />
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
            <Card className="gap-0 rounded-2xl border border-border bg-card p-5 shadow-xs">
              <div className="flex items-center gap-3 border-b border-border/60 pb-3.5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <BookOpen className="size-4.5" />
                </div>
                <h4 className="text-base font-semibold text-foreground">Course Overview</h4>
              </div>
              <div className="divide-y divide-border/60 text-sm">
                {Boolean(course?.programmeCourseId) && (
                  <>
                    <div className="flex items-center justify-between gap-4 py-3">
                      <span className="shrink-0 text-xs font-medium text-muted-foreground">Course Code</span>
                      <span className="rounded-full bg-brand-soft px-2.5 py-0.5 font-mono text-xs font-semibold text-brand">
                        {course?.courseCode || "N/A"}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-4 py-3">
                      <span className="shrink-0 pt-0.5 text-xs font-medium text-muted-foreground">Programme</span>
                      <span className="text-right font-medium text-foreground">{course?.departmentName || "—"}</span>
                    </div>
                  </>
                )}
                {semester > 0 && (
                  <div className="flex items-center justify-between gap-4 py-3">
                    <span className="shrink-0 text-xs font-medium text-muted-foreground">Semester</span>
                    <span className="text-right font-medium text-foreground">Semester {semester}</span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-4 pt-3">
                  <span className="shrink-0 text-xs font-medium text-muted-foreground">Total Curriculum</span>
                  <span className="text-right font-semibold tabular-nums text-foreground">
                    {totalModules} {totalModules === 1 ? "Module" : "Modules"} • {totalLecturesCount} {totalLecturesCount === 1 ? "Lecture" : "Lectures"}
                  </span>
                </div>
              </div>
            </Card>

            <Card className="gap-0 rounded-2xl border border-border bg-card p-5 shadow-xs">
              <div className="flex items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h4 className="text-base font-semibold text-foreground">Curriculum Readiness</h4>
                  <p className="text-xs text-muted-foreground">
                    {readyModulesCount} of {totalModules} {totalModules === 1 ? "module" : "modules"} ready for teaching
                  </p>
                </div>
                <ProgressRing
                  value={readinessPct}
                  size={64}
                  strokeWidth={6}
                  color="var(--brand)"
                  trackColor="color-mix(in srgb, var(--brand) 14%, transparent)"
                  label="Curriculum Readiness"
                >
                  <span className="text-sm font-extrabold tabular-nums text-brand">
                    {readinessPct}%
                  </span>
                </ProgressRing>
              </div>
            </Card>

            {/* Lab Submission Overview */}
            <Card className="gap-0 rounded-2xl border border-border bg-card p-5 shadow-xs">
              <div className="flex items-center gap-3 border-b border-border/60 pb-3.5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <Code2 className="size-4.5" />
                </div>
                <h4 className="text-base font-semibold text-foreground">
                  Lab Submission Overview
                </h4>
              </div>

              <div className="divide-y divide-border/60">
                {/* Row 1: Total Submissions */}
                <div className="flex items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                      <Code2 className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        Total Submissions
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        Submitted across all labs
                      </p>
                    </div>
                  </div>
                  <span className="text-xl font-extrabold tabular-nums text-foreground">
                    {totalSubmissions}
                  </span>
                </div>

                {/* Row 2: Graded */}
                <div className="flex items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-status-success-soft text-status-success dark:bg-status-success-soft/60 dark:text-status-success">
                      <Check className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        Graded
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        Evaluated &amp; scored
                      </p>
                    </div>
                  </div>
                  <span className="text-xl font-extrabold tabular-nums text-status-success dark:text-status-success">
                    {gradedSubmissions}
                  </span>
                </div>

                {/* Row 3: Pending Review */}
                <div className="flex items-center justify-between gap-3 pt-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-status-warning-soft text-status-warning dark:bg-status-warning-soft/60 dark:text-status-warning">
                      <Clock className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        Pending Review
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        Awaiting instructor review
                      </p>
                    </div>
                  </div>
                  <span className="text-xl font-extrabold tabular-nums text-status-warning dark:text-status-warning">
                    {pendingReview}
                  </span>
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-base font-semibold text-foreground">
                Course Labs
              </h3>
              <Badge
                variant="secondary"
                className="rounded-full bg-brand/10 text-brand font-medium text-xs px-2.5 py-0.5 border-none"
              >
                {totalModules} {totalModules === 1 ? "Module" : "Modules"} • {totalLabs} {totalLabs === 1 ? "Lab" : "Labs"}{semester > 0 ? ` • Semester ${semester}` : ""}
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
                <h4 className="text-base font-semibold text-foreground">No Course Labs Yet</h4>
                <p className="mt-1 text-sm text-muted-foreground max-w-sm">
                  No labs have been created in this course yet. Click below to add your first lab.
                </p>
                <div className="mt-4 flex items-center gap-3">
                  <Button
                    onClick={() => router.push(`${coursesBasePath}/${encodeURIComponent(slug)}/labs/new`)}
                    className="h-9 gap-1.5 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-2xs hover:bg-brand-light cursor-pointer"
                  >
                    <Plus className="size-4" />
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
                    className="rounded-xl border border-border bg-card shadow-xs transition-all overflow-hidden"
                  >
                    {/* Module Header Bar */}
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleModule(moduleId, idx)}
                      className="flex w-full items-center justify-between px-4 py-3.5 text-left cursor-pointer hover:bg-muted/40 transition-colors select-none"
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
                          className="h-7 gap-1.5 rounded-full border-brand/20 bg-brand-soft px-3.5 py-1 text-[13px] font-semibold text-brand [&>svg]:size-3!"
                        >
                          <Code2 />
                          {labCount} {labCount === 1 ? "Lab" : "Labs"}
                        </Badge>
                        <Badge
                          variant="outline"
                          className="h-7 gap-1.5 rounded-full border-border bg-muted/50 px-3.5 py-1 text-[13px] font-semibold text-muted-foreground [&>svg]:size-3!"
                        >
                          <Sparkles className="text-status-warning" />
                          {totalPoints} Points
                        </Badge>
                        {isExpanded ? (
                          <ChevronUp className="size-4 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="size-4 text-muted-foreground" />
                        )}
                      </div>
                    </button>

                    {/* Module Contents (when open) */}
                    {isExpanded && (
                      <div className="border-t border-border/60 bg-muted/10 p-4">
                        {/* Labs Table */}
                        {moduleLabs.length > 0 ? (
                          <div className="overflow-x-auto rounded-xl border border-border/80 bg-card">
                            <table className="w-full text-left text-sm">
                              <thead className="border-b border-border/80 bg-muted/40 text-xs text-muted-foreground font-semibold">
                                <tr>
                                  <th className="py-2.5 pl-4 pr-2 whitespace-nowrap">Code</th>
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
                                    ? `${coursesBasePath}/${encodeURIComponent(slug)}/labs/${encodeURIComponent(targetLabId)}`
                                    : undefined;

                                  return (
                                    <tr
                                      key={lab.labId || lab.lessonId || lIdx}
                                      className="hover:bg-brand-tint/15 transition-colors group"
                                    >
                                      <td className="py-3 pl-4 pr-2 font-mono text-xs text-muted-foreground font-medium whitespace-nowrap group-hover:text-brand transition-colors">
                                        {lab.labNumber || `1.${lIdx + 1}`}
                                      </td>
                                      <td className="py-3 px-3 text-sm font-medium text-foreground">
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
                                            <span className="inline-flex items-center gap-1 rounded-full border border-brand-accent/30 bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-accent dark:border-brand-accent/30 dark:bg-brand-soft/40 dark:text-brand-accent">
                                              Guided
                                            </span>
                                          ) : isProject ? (
                                            <span className="inline-flex items-center gap-1 rounded-full border border-status-warning/30 bg-status-warning-soft px-2.5 py-0.5 text-xs font-semibold text-status-warning dark:border-status-warning/30 dark:bg-status-warning-soft/40 dark:text-status-warning">
                                              Project
                                            </span>
                                          ) : (
                                            <span className="inline-flex items-center gap-1 rounded-full border border-brand-accent/30 bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-accent dark:border-brand-accent/30 dark:bg-brand-soft/40 dark:text-brand-accent">
                                              Practice
                                            </span>
                                          )
                                        ) : (
                                          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                                            {lab.type || "Lecture"}
                                          </span>
                                        )}
                                      </td>
                                      <td className="py-3 px-3 text-sm font-semibold text-foreground">
                                        {lab.points && lab.points > 0 ? lab.points : "—"}
                                      </td>
                                      <td className="py-3 px-3 text-xs text-muted-foreground font-medium">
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
                                                  aria-label={`View ${lab.title}`}
                                                  className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-brand hover:bg-brand-tint/30 hover:text-brand cursor-pointer"
                                                  title="View Lab Details"
                                                >
                                                  <Eye className="size-4" />
                                                </Link>
                                              ) : (
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleActionClick(`View ${lab.title}`);
                                                  }}
                                                  aria-label={`View ${lab.title}`}
                                                  className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-brand hover:bg-brand-tint/30 hover:text-foreground cursor-pointer"
                                                  title="View Lab Details"
                                                >
                                                  <Eye className="size-4" />
                                                </button>
                                              )}
                                              <button
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  router.push(
                                                    `${coursesBasePath}/${encodeURIComponent(slug)}/labs/${encodeURIComponent(lab.labId ?? "")}/edit?from=labs`
                                                  );
                                                }}
                                                aria-label={`Edit ${lab.title}`}
                                                className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-brand hover:bg-brand-tint/30 hover:text-brand cursor-pointer"
                                                title="Edit Lab"
                                              >
                                                <Pencil className="size-4" />
                                              </button>
                                              <button
                                                type="button"
                                                disabled={deleteLabMutation.isPending}
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleDeleteLab(lab.labId!, lab.title);
                                                }}
                                                aria-label={`Delete ${lab.title}`}
                                                className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                                                title="Delete Lab"
                                              >
                                                <Trash2 className="size-4" />
                                              </button>
                                            </>
                                          ) : (
                                            <Button
                                              variant="ghost"
                                              size="sm"
                                              onClick={() =>
                                                router.push(
                                                  `${coursesBasePath}/${encodeURIComponent(slug)}/labs/new?${new URLSearchParams({ moduleId: String(moduleId) })}`
                                                )
                                              }
                                              className="h-8 gap-1.5 px-3 text-xs font-semibold rounded-lg text-brand hover:text-brand hover:bg-brand/10 cursor-pointer"
                                            >
                                              <Plus className="size-3.5" />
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
                          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground gap-3">
                            <p>No labs created in this module yet.</p>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                router.push(
                                  `${coursesBasePath}/${encodeURIComponent(slug)}/labs/new?${new URLSearchParams({ moduleId: String(moduleId) })}`
                                )
                              }
                              className="h-8 gap-1.5 px-3 text-xs font-semibold rounded-lg text-brand hover:text-brand hover:bg-brand/10 cursor-pointer"
                            >
                              <Plus className="size-3.5" />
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-base font-semibold text-foreground">
                Course Assignments
              </h3>
              <Badge
                variant="secondary"
                className="rounded-full bg-brand/10 text-brand font-medium text-xs px-2.5 py-0.5 border-none"
              >
                {allAssignmentsList.length} Assignments • {totalAssignmentPoints} Points{semester > 0 ? ` • Semester ${semester}` : ""}
              </Badge>
            </div>
          </div>

          {/* Assignments Content */}
          {allAssignmentsList.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border p-12 text-center bg-card shadow-2xs">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-status-warning/10 text-status-warning mb-3">
                <FileText className="size-6" />
              </div>
              <h4 className="text-base font-semibold text-foreground">No Course Assignments Yet</h4>
              <p className="mt-1 text-sm text-muted-foreground max-w-sm">
                Create practice tasks, quizzes, or homework assignments for enrolled students.
              </p>
              <div className="mt-4">
                <Button
                  onClick={() => router.push(`${coursesBasePath}/${encodeURIComponent(slug)}/assignments/new`)}
                  className="h-9 gap-1.5 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-2xs hover:bg-brand-light cursor-pointer"
                >
                  <Plus className="size-4" />
                  Add First Assignment
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border/80 bg-muted/40 text-xs text-muted-foreground font-semibold">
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
                      const assignmentUrl = `${coursesBasePath}/${encodeURIComponent(slug)}/assignments/${encodeURIComponent(assign.id)}`;

                      return (
                        <tr
                          key={assign.id || aIdx}
                          className="hover:bg-status-warning/5 transition-colors group"
                        >
                          <td className="py-3 pl-4 pr-2 font-medium text-foreground">
                            <div className="flex items-center gap-2.5">
                              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-status-warning/10 text-status-warning group-hover:scale-105 transition-transform">
                                <FileText className="size-4" />
                              </div>
                              <div className="flex flex-col">
                                <Link
                                  href={assignmentUrl}
                                  onClick={(e) => e.stopPropagation()}
                                  className="text-sm font-semibold text-foreground group-hover:text-brand transition-colors hover:underline"
                                >
                                  {assign.title}
                                </Link>
                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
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
                          <td className="py-3 px-3 text-xs text-muted-foreground">
                            {assign.moduleTitle || "General Course"}
                          </td>
                          <td className="py-3 px-3 text-sm font-semibold text-foreground">
                            {assign.totalPoints} pts
                          </td>
                          <td className="py-3 px-3 text-xs text-muted-foreground font-medium">
                            {assign.dueDate || "No deadline"}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                                isPublished
                                  ? "border border-status-success/30 bg-status-success-soft text-status-success dark:border-status-success/30 dark:bg-status-success-soft/40 dark:text-status-success"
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
                                aria-label={`View ${assign.title}`}
                                className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-brand hover:bg-brand-tint/30 hover:text-brand cursor-pointer"
                                title="View Assignment Details"
                              >
                                <Eye className="size-4" />
                              </Link>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  router.push(
                                    `${coursesBasePath}/${encodeURIComponent(slug)}/assignments/${encodeURIComponent(assign.id)}/edit?from=assignments`
                                  );
                                }}
                                aria-label={`Edit ${assign.title}`}
                                className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-brand hover:bg-brand-tint/30 hover:text-brand cursor-pointer"
                                title="Edit Assignment"
                              >
                                <Pencil className="size-4" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteAssignment(assign.id, assign.title);
                                }}
                                aria-label={`Delete ${assign.title}`}
                                className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                                title="Delete Assignment"
                              >
                                <Trash2 className="size-4" />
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-base font-semibold text-foreground">
                Course Learning Resources
              </h3>
              <Badge
                variant="secondary"
                className="rounded-full bg-brand/10 text-brand font-medium text-xs px-2.5 py-0.5 border-none"
              >
                {allResourcesList.length} Resources{semester > 0 ? ` • Semester ${semester}` : ""}
              </Badge>
            </div>
          </div>

          {/* Resources Content */}
          {allResourcesList.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border p-12 text-center bg-card shadow-2xs">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-brand-accent/10 text-brand-accent mb-3">
                <Folder className="size-6" />
              </div>
              <h4 className="text-base font-semibold text-foreground">No Course Resources Yet</h4>
              <p className="mt-1 text-sm text-muted-foreground max-w-sm">
                Add downloadable documents, slide decks, reference materials, or external documentation for enrolled students.
              </p>
              <div className="mt-4">
                <Button
                  onClick={() => router.push(`${coursesBasePath}/${encodeURIComponent(slug)}/resources/new`)}
                  className="h-9 gap-1.5 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-2xs hover:bg-brand-light cursor-pointer"
                >
                  <Plus className="size-4" />
                  Add First Resource
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border/80 bg-muted/40 text-xs text-muted-foreground font-semibold">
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
                      const resourceUrl = `${coursesBasePath}/${encodeURIComponent(slug)}/resources/${encodeURIComponent(res.id)}`;
                      const safeExternalHref = toSafeResourceUrl(res.url);

                      return (
                        <tr
                          key={res.id || rIdx}
                          className="hover:bg-brand-accent/5 transition-colors group"
                        >
                          <td className="py-3 pl-4 pr-2 font-medium text-foreground">
                            <div className="flex items-center gap-2.5">
                              <div className={`flex size-8 shrink-0 items-center justify-center rounded-lg group-hover:scale-105 transition-transform ${isVideo
                                ? "bg-brand-accent/10 text-brand-accent"
                                : isLink
                                  ? "bg-status-success/10 text-status-success"
                                  : "bg-brand-accent/10 text-brand-accent"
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
                                  className="text-sm font-semibold text-foreground group-hover:text-brand transition-colors hover:underline"
                                >
                                  {res.title}
                                </Link>
                                {res.lectureTitle && (
                                  <span className="text-xs text-muted-foreground">
                                    Lecture: {res.lectureTitle}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <Badge
                              variant="outline"
                              className={`text-xs px-2 py-0.5 font-medium ${isVideo
                                ? "border-brand-accent/30 bg-brand-soft text-brand-accent"
                                : isLink
                                  ? "border-status-success/30 bg-status-success-soft text-status-success"
                                  : "border-brand-accent/30 bg-brand-soft text-brand-accent"
                                }`}
                            >
                              {res.type || "File"}
                            </Badge>
                          </td>
                          <td className="py-3 px-3 text-xs text-muted-foreground">
                            {res.moduleTitle || "General Course"}
                          </td>
                          <td className="py-3 px-3 text-muted-foreground font-mono text-xs">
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
                                aria-label={`View ${res.title}`}
                                className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-brand hover:bg-brand-tint/30 hover:text-brand cursor-pointer"
                                title="View Resource Details"
                              >
                                <Eye className="size-4" />
                              </Link>
                              {safeExternalHref && (
                                <a
                                  href={safeExternalHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  aria-label={`Open ${res.title} in new tab`}
                                  className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-brand hover:bg-brand-tint/30 hover:text-brand"
                                  title="Open in New Tab"
                                >
                                  <ExternalLink className="size-4" />
                                </a>
                              )}
                              <Link
                                href={`${resourceUrl}/edit?from=resources`}
                                onClick={(e) => e.stopPropagation()}
                                aria-label={`Edit ${res.title}`}
                                className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-brand hover:bg-brand-tint/30 hover:text-brand cursor-pointer"
                                title="Edit Resource"
                              >
                                <Pencil className="size-4" />
                              </Link>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteResource(res.id, res.title);
                                }}
                                aria-label={`Delete ${res.title}`}
                                className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                                title="Delete Resource"
                              >
                                <Trash2 className="size-4" />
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
