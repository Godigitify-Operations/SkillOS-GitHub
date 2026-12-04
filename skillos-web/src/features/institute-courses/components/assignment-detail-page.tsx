"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Edit3,
  FileText,
  Folder,
  Globe,
  Lock,
  Sparkles,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { DeleteConfirmDialog } from "@/components/ui/confirm-dialog";
import { getErrorMessage } from "@/services/errors";
import { INSTITUTE_COURSES_PATH } from "@/lib/routes";
import { ContentVisibility } from "@/services/types/enums";
import type {
  AssignmentItemDto,
  ModuleContentDto,
} from "@/services/institute-courses-api";
import {
  useCourseContentManagerDetail,
  useDeleteCourseAssignment,
} from "../hooks/use-institute-courses";
import { cn } from "@/lib/utils";

interface Props {
  slug: string;
  assignmentId: string;
}

export function AssignmentDetailPage({ slug, assignmentId }: Props) {
  const router = useRouter();
  const { data: course, isLoading, isError } = useCourseContentManagerDetail(slug);
  const deleteAssignmentMutation = useDeleteCourseAssignment(slug);

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // Locate the assignment across all modules
  const {
    currentModule,
    currentAssignment,
    allAssignmentsInModule,
    nextAssignment,
    prevAssignment,
  } = useMemo(() => {
    if (!course?.modules) {
      return {
        currentModule: null,
        currentAssignment: null,
        allAssignmentsInModule: [],
        nextAssignment: null,
        prevAssignment: null,
      };
    }

    let foundMod: ModuleContentDto | null = null;
    let foundAssignment: AssignmentItemDto | null = null;
    let foundIdx = -1;

    for (const mod of course.modules) {
      const assignments = mod.assignments ?? [];
      const idx = assignments.findIndex((a) => String(a.id) === assignmentId);
      if (idx !== -1) {
        foundMod = mod;
        foundAssignment = assignments[idx];
        foundIdx = idx;
        break;
      }
    }

    const assignments = foundMod?.assignments ?? [];
    const prev = foundIdx > 0 ? assignments[foundIdx - 1] : null;
    const next = foundIdx >= 0 && foundIdx < assignments.length - 1 ? assignments[foundIdx + 1] : null;

    return {
      currentModule: foundMod,
      currentAssignment: foundAssignment,
      allAssignmentsInModule: assignments,
      nextAssignment: next,
      prevAssignment: prev,
    };
  }, [course, assignmentId]);

  const handleDeleteAssignment = async () => {
    if (!currentAssignment) return;
    try {
      await deleteAssignmentMutation.mutateAsync(currentAssignment.id);
      toast.success("Assignment deleted successfully");
      setIsDeleteDialogOpen(false);
      router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}?tab=assignments`);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err) || "Failed to delete assignment");
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 pb-12">
        <div className="flex items-center justify-between gap-4">
          <Skeleton className="h-6 w-48 rounded-xl" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-24 rounded-xl" />
            <Skeleton className="h-8 w-24 rounded-xl" />
          </div>
        </div>
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 flex flex-col gap-6">
            <Skeleton className="h-64 rounded-2xl" />
            <Skeleton className="h-48 rounded-2xl" />
          </div>
          <div className="flex flex-col gap-6">
            <Skeleton className="h-48 rounded-2xl" />
            <Skeleton className="h-48 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !course || !currentAssignment) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border p-16 text-center bg-card shadow-2xs">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive mb-4">
          <FileText className="size-7" />
        </div>
        <h3 className="text-base font-semibold text-foreground">Assignment Not Found</h3>
        <p className="mt-1 text-sm text-muted-foreground max-w-md">
          The requested assignment could not be found or may have been deleted from this course.
        </p>
        <div className="mt-5">
          <Link href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}?tab=assignments`}>
            <Button className="h-9 rounded-xl px-4 text-sm font-semibold gap-1.5">
              <ArrowLeft className="size-4" />
              Back to Course
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const isPublished = currentAssignment.visibility === ContentVisibility.VisibleToStudents;
  const submissionRate =
    currentAssignment.totalStudentsCount > 0
      ? Math.round((currentAssignment.submittedCount / currentAssignment.totalStudentsCount) * 100)
      : 0;

  const formattedDueDate = currentAssignment.dueDateIso || currentAssignment.dueDate
    ? new Date(currentAssignment.dueDateIso || currentAssignment.dueDate!).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* Top Breadcrumb & Quick Controls */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link
            href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}?tab=assignments`}
            className="inline-flex items-center gap-1.5 font-semibold hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            Curriculum
          </Link>
          <span>/</span>
          <span className="truncate max-w-[180px] sm:max-w-xs">{course.title}</span>
          <span>/</span>
          <span className="text-foreground font-medium truncate max-w-[200px]">
            {currentModule?.title || "Module"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Sibling navigation */}
          {prevAssignment ? (
            <Link
              href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/assignments/${encodeURIComponent(prevAssignment.id)}`}
            >
              <Button variant="outline" size="sm" className="h-8 gap-1 rounded-lg px-3 text-xs font-medium">
                <ChevronLeft className="size-3.5" />
                Previous
              </Button>
            </Link>
          ) : (
            <Button variant="outline" size="sm" disabled className="h-8 gap-1 rounded-lg px-3 text-xs font-medium opacity-50">
              <ChevronLeft className="size-3.5" />
              Previous
            </Button>
          )}

          {nextAssignment ? (
            <Link
              href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/assignments/${encodeURIComponent(nextAssignment.id)}`}
            >
              <Button variant="outline" size="sm" className="h-8 gap-1 rounded-lg px-3 text-xs font-medium">
                Next
                <ChevronRight className="size-3.5" />
              </Button>
            </Link>
          ) : (
            <Button variant="outline" size="sm" disabled className="h-8 gap-1 rounded-lg px-3 text-xs font-medium opacity-50">
              Next
              <ChevronRight className="size-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Assignment Header Card */}
      <Card className="rounded-2xl border border-border bg-card p-6 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
          <div className="flex items-start gap-4 flex-1 min-w-0">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
              <FileText className="size-6" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1.5">
                <Badge
                  variant="outline"
                  className="gap-1 rounded-md border-amber-500/20 bg-amber-500/10 text-xs font-semibold text-amber-700 dark:text-amber-300 px-2 py-0.5"
                >
                  <Folder className="size-3" />
                  {currentModule?.title || "Module Assignment"}
                </Badge>

                <Badge
                  variant="outline"
                  className={cn(
                    "gap-1 rounded-md text-xs font-semibold px-2 py-0.5",
                    isPublished
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : "border-border bg-muted/60 text-muted-foreground"
                  )}
                >
                  {isPublished ? (
                    <>
                      <Globe className="size-3" />
                      Published
                    </>
                  ) : (
                    <>
                      <Lock className="size-3" />
                      Draft
                    </>
                  )}
                </Badge>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground truncate">
                {currentAssignment.title}
              </h1>

              {/* Quick meta pills */}
              <div className="flex items-center gap-3 sm:gap-4 flex-wrap mt-3 text-xs text-muted-foreground font-medium">
                <span className="font-mono bg-muted/60 px-2 py-0.5 rounded-md font-semibold text-foreground">
                  {currentAssignment.assignmentCode || "A-01"}
                </span>

                <div className="flex items-center gap-1.5">
                  <Trophy className="size-3.5 text-amber-500" />
                  <span>{currentAssignment.totalPoints} Points</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <Calendar className="size-3.5 text-brand" />
                  <span>{formattedDueDate ? `Due: ${formattedDueDate}` : "No due date"}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <Users className="size-3.5 text-sky-500" />
                  <span>
                    {currentAssignment.totalStudentsCount > 0
                      ? `${currentAssignment.submittedCount} / ${currentAssignment.totalStudentsCount} Submissions`
                      : "No submissions yet"}
                  </span>
                </div>

                <span>•</span>
                <span>Course: {course.title}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start">
            <Link
              href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/assignments/${encodeURIComponent(currentAssignment.id)}/edit`}
            >
              <Button
                variant="outline"
                className="h-9 gap-1.5 rounded-xl px-4 text-sm font-semibold border-border bg-card hover:bg-brand-tint/30 hover:text-brand hover:border-brand/40 cursor-pointer shadow-2xs"
              >
                <Edit3 className="size-4" />
                Edit Assignment
              </Button>
            </Link>

            <Button
              variant="destructive"
              disabled={deleteAssignmentMutation.isPending}
              onClick={() => setIsDeleteDialogOpen(true)}
              className="h-9 gap-1.5 rounded-xl px-4 text-sm font-semibold cursor-pointer"
            >
              <Trash2 className="size-4" />
              Delete Assignment
            </Button>
          </div>
        </div>
      </Card>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column (2 Cols) */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Card: Assignment Instructions & Problem Statement */}
          <Card className="rounded-2xl border border-border bg-card p-6 shadow-2xs">
            <div className="flex items-center gap-2.5 pb-4 border-b border-border/60 mb-5">
              <FileText className="size-4 text-brand" />
              <h2 className="text-base font-semibold text-foreground">
                Assignment Instructions &amp; Problem Statement
              </h2>
            </div>

            {currentAssignment.description ? (
              <div
                className="prose prose-sm max-w-none text-sm text-foreground dark:prose-invert leading-relaxed"
                dangerouslySetInnerHTML={{ __html: currentAssignment.description }}
              />
            ) : (
              <div className="flex flex-col items-center justify-center p-8 rounded-xl border border-dashed border-border text-center bg-muted/20 gap-3">
                <FileText className="size-8 text-muted-foreground/60" />
                <p className="text-sm text-muted-foreground">
                  No detailed description or problem statement provided for this assignment.
                </p>
                <Link
                  href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/assignments/${encodeURIComponent(currentAssignment.id)}/edit`}
                >
                  <Button variant="outline" className="h-9 gap-1.5 px-4 text-sm font-semibold rounded-xl">
                    <Edit3 className="size-4" />
                    Add Instructions
                  </Button>
                </Link>
              </div>
            )}
          </Card>

          {/* Card: Student Submissions Overview */}
          <Card className="rounded-2xl border border-border bg-card p-6 shadow-2xs">
            <div className="flex items-center justify-between pb-4 border-b border-border/60 mb-5">
              <div className="flex items-center gap-2.5">
                <Users className="size-4 text-brand" />
                <h2 className="text-base font-semibold text-foreground">Student Submissions Overview</h2>
              </div>
              <Badge variant="outline" className="text-xs font-semibold px-2.5 py-0.5 rounded-full">
                {submissionRate}% Submission Rate
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <div className="rounded-xl border border-border bg-muted/20 p-4">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Enrolled Students
                </span>
                <p className="text-2xl font-bold text-foreground mt-1">
                  {currentAssignment.totalStudentsCount}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-muted/20 p-4">
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                  Submitted
                </span>
                <p className="text-2xl font-bold text-foreground mt-1">
                  {currentAssignment.submittedCount}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-muted/20 p-4">
                <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                  Pending
                </span>
                <p className="text-2xl font-bold text-foreground mt-1">
                  {Math.max(0, currentAssignment.totalStudentsCount - currentAssignment.submittedCount)}
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground mb-2">
                <span>Cohort Completion</span>
                <span>{currentAssignment.submittedCount} of {currentAssignment.totalStudentsCount} Submissions</span>
              </div>
              <Progress value={submissionRate} className="h-2 rounded-full" />
            </div>
          </Card>
        </div>

        {/* Right Column (1 Col) */}
        <div className="flex flex-col gap-6">
          {/* Assignment Metadata Card */}
          <Card className="rounded-2xl border border-border bg-card p-5 shadow-2xs flex flex-col gap-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-border/60">
              <Sparkles className="size-4 text-amber-500" />
              <h3 className="text-base font-semibold text-foreground">Assignment Details</h3>
            </div>

            <div className="flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Due Date</span>
                <span className="font-semibold text-foreground">
                  {formattedDueDate ?? "No Due Date"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Total Points</span>
                <span className="font-semibold text-foreground">
                  {currentAssignment.totalPoints} pts
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Module Placement</span>
                <span className="font-semibold text-foreground truncate max-w-[150px]">
                  {currentModule?.title || "Course"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Visibility Status</span>
                <span className="font-semibold text-foreground">
                  {isPublished ? "Visible to Students" : "Draft (Hidden)"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Assignment Code</span>
                <span className="font-mono font-semibold text-foreground">
                  {currentAssignment.assignmentCode || "A-01"}
                </span>
              </div>
            </div>
          </Card>

          {/* Module Assignments Sequence Card */}
          {allAssignmentsInModule.length > 1 && (
            <Card className="rounded-2xl border border-border bg-card p-5 shadow-2xs flex flex-col gap-3">
              <div className="flex items-center justify-between pb-2 border-b border-border/60">
                <div className="flex items-center gap-2">
                  <Folder className="size-4 text-brand" />
                  <h3 className="text-base font-semibold text-foreground">Module Assignments</h3>
                </div>
                <Badge variant="secondary" className="rounded-full text-xs px-2 py-0.5">
                  {allAssignmentsInModule.length} Items
                </Badge>
              </div>

              <div className="flex flex-col gap-1.5">
                {allAssignmentsInModule.map((item, idx) => {
                  const isCurrent = item.id === currentAssignment.id;
                  return (
                    <Link
                      key={item.id}
                      href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/assignments/${encodeURIComponent(item.id)}`}
                      className={cn(
                        "flex items-center justify-between p-2.5 rounded-xl text-sm transition-colors",
                        isCurrent
                          ? "bg-brand/10 border border-brand/30 text-brand font-semibold"
                          : "hover:bg-muted/50 text-foreground"
                      )}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className="font-mono text-xs opacity-70">
                          {idx + 1}.
                        </span>
                        <span className="truncate">{item.title}</span>
                      </div>
                      <span className="text-xs opacity-70 shrink-0 font-medium ml-2">
                        {item.totalPoints} pts
                      </span>
                    </Link>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Delete Assignment Modal */}
      <DeleteConfirmDialog
        open={isDeleteDialogOpen}
        onOpenChange={(open) => {
          if (!open && !deleteAssignmentMutation.isPending) {
            setIsDeleteDialogOpen(false);
          }
        }}
        title="Delete Assignment"
        itemName={currentAssignment.title}
        onConfirm={handleDeleteAssignment}
        loading={deleteAssignmentMutation.isPending}
        closeOnConfirm={false}
      />
    </div>
  );
}
