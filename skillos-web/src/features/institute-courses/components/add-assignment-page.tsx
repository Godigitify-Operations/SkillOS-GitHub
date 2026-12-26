"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  FileText,
  GraduationCap,
  Sparkles,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { RichTextEditor } from "@/components/shared/rich-text-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useCoursesBasePath } from "../hooks/use-courses-base-path";
import { getErrorMessage } from "@/services/errors";
import { ContentVisibility } from "@/services/types/enums";
import {
  useCourseContentManagerDetail,
  useCreateCourseAssignment,
  useUpdateCourseAssignment,
} from "../hooks/use-institute-courses";

const assignmentSchema = z.object({
  moduleId: z.string().min(1, "Please select a target module"),
  assignmentCode: z.string().trim().min(1, "Assignment code is required").max(50, "Max 50 characters"),
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(300, "Max 300 characters"),
  totalPoints: z.number().int().positive("Total points must be greater than zero"),
});

interface Props {
  slug: string;
  assignmentId?: string;
}

export function AddAssignmentPage({ slug, assignmentId }: Props) {
  const coursesBasePath = useCoursesBasePath();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialModuleId = searchParams.get("moduleId") ?? undefined;
  const initialLectureId = searchParams.get("lectureId") ?? "";
  const returnFrom = searchParams.get("from");

  const isEditing = Boolean(assignmentId);
  const assignmentsTabHref = `${coursesBasePath}/${encodeURIComponent(slug)}?tab=assignments`;
  const backHref =
    isEditing && assignmentId && returnFrom !== "assignments"
      ? `${coursesBasePath}/${encodeURIComponent(slug)}/assignments/${encodeURIComponent(assignmentId)}`
      : assignmentsTabHref;

  const { data: courseDetail } = useCourseContentManagerDetail(slug);
  const createMutation = useCreateCourseAssignment(slug);
  const updateMutation = useUpdateCourseAssignment(slug, assignmentId ?? "");

  // Form states
  const [selectedModuleId, setSelectedModuleId] = useState<string>("");
  const [selectedLectureId, setSelectedLectureId] = useState<string>(initialLectureId);
  const [assignmentCode, setAssignmentCode] = useState<string>("");
  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [totalPoints, setTotalPoints] = useState<string>("");
  const [dueDate, setDueDate] = useState<Date | undefined>(undefined);
  const [visibility, setVisibility] = useState<ContentVisibility>(ContentVisibility.VisibleToStudents);

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const hasInitializedRef = useRef(false);

  // Module options from course detail
  const modules = useMemo(() => courseDetail?.modules ?? [], [courseDetail]);

  const selectedModule = useMemo(
    () => modules.find((m) => m.moduleId === selectedModuleId),
    [modules, selectedModuleId]
  );
  const selectedModuleTitle = selectedModule ? selectedModule.title : "Select Module";
  const moduleLectures = selectedModule?.lectures ?? selectedModule?.lessons ?? [];

  // Initialize form when course loads
  useEffect(() => {
    if (!courseDetail || hasInitializedRef.current) return;
    hasInitializedRef.current = true;

    queueMicrotask(() => {
      if (isEditing && assignmentId) {
        for (const mod of courseDetail.modules) {
          const found = mod.assignments.find((a) => a.id === assignmentId);
          if (found) {
            setSelectedModuleId(mod.moduleId);
            setSelectedLectureId(found.lessonId ?? "");
            setAssignmentCode(found.assignmentCode || "");
            setTitle(found.title);
            setDescription(found.description || "");
            setTotalPoints(found.totalPoints != null ? String(found.totalPoints) : "");
            if (found.dueDateIso) {
              setDueDate(new Date(found.dueDateIso));
            } else if (found.dueDate) {
              const parsed = new Date(found.dueDate);
              if (!isNaN(parsed.getTime())) {
                setDueDate(parsed);
              }
            }
            setVisibility(found.visibility ?? ContentVisibility.VisibleToStudents);
            return;
          }
        }
      } else {
        // New Assignment setup: only preselect if explicitly provided in query params
        if (initialModuleId) {
          const targetMod = modules.find((m) => m.moduleId === initialModuleId);
          if (targetMod) {
            setSelectedModuleId(targetMod.moduleId);
          }
        }
      }
    });
  }, [courseDetail, isEditing, assignmentId, initialModuleId, modules]);

  const handleSave = async (overrideVisibility?: ContentVisibility) => {
    const parsedTotalPoints = totalPoints.trim() === "" ? 0 : Number(totalPoints);
    const parsed = assignmentSchema.safeParse({
      moduleId: selectedModuleId,
      assignmentCode,
      title,
      totalPoints: parsedTotalPoints,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please complete required fields");
      return;
    }

    const effectiveVisibility = overrideVisibility ?? visibility;
    if (effectiveVisibility === ContentVisibility.VisibleToStudents) {
      const strippedInstructions = description.replace(/<[^>]*>/g, " ").trim();
      if (!strippedInstructions) {
        toast.error("Assignment instructions are required before publishing.");
        return;
      }
      if (!dueDate) {
        toast.error("A due date is required before publishing an assignment.");
        return;
      }
    }

    const payload = {
      courseSlug: slug,
      assignmentCode: parsed.data.assignmentCode,
      title: parsed.data.title,
      description: description.trim() || null,
      totalPoints: parsed.data.totalPoints,
      dueDate: dueDate ? dueDate.toISOString() : null,
      visibility: effectiveVisibility,
      moduleId: parsed.data.moduleId,
      lectureId: selectedLectureId || null,
    };

    try {
      if (isEditing && assignmentId) {
        await updateMutation.mutateAsync(payload);
        toast.success("Assignment updated successfully");
      } else {
        await createMutation.mutateAsync(payload);
        toast.success("Assignment created successfully");
      }
      router.push(backHref);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to save assignment"));
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* Top Header & Breadcrumb */}
      <div className="flex flex-col gap-3">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors w-fit"
        >
          <ArrowLeft className="size-3.5" />
          <span>{isEditing && returnFrom !== "assignments" ? "Back to Assignment Details" : "Back to Assignments"}</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-brand">
              <FileText className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {isEditing ? "Edit Assignment" : "Add New Assignment"}
                </h1>
                <Badge variant="outline" className="text-xs font-semibold border-brand/30 text-brand bg-brand/5">
                  {courseDetail?.courseCode ?? "Course"}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">
                {courseDetail?.title ?? "Course Assignment Setup"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => router.push(backHref)}
              className="h-9 rounded-xl px-4 text-sm font-semibold cursor-pointer"
            >
              Cancel
            </Button>
            {!isEditing && (
              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={() => handleSave(ContentVisibility.Draft)}
                className="h-9 rounded-xl px-4 text-sm font-semibold border-border shadow-2xs hover:bg-muted cursor-pointer"
              >
                Save as Draft
              </Button>
            )}
            <Button
              type="button"
              disabled={isSaving}
              onClick={() => handleSave(isEditing ? visibility : ContentVisibility.VisibleToStudents)}
              className="h-9 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-2xs hover:bg-brand-light gap-1.5 cursor-pointer"
            >
              <Check className="size-4" />
              {isEditing ? "Update Assignment" : "Publish Assignment"}
            </Button>
          </div>
        </div>
      </div>

      {/* Main Grid: Form Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Primary Details */}
        <div className="flex flex-col gap-6 lg:col-span-8">
          {/* Card 1: Basic Information */}
          <Card className="rounded-2xl border border-border p-6 shadow-2xs flex flex-col gap-5">
            <div className="flex items-center gap-3 pb-3 border-b border-border/60">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <FileText className="size-4" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-foreground">Assignment Details</h3>
                <p className="text-xs text-muted-foreground">
                  Set the assignment code, title, and target curriculum module.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Assignment Code */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">
                  Assignment Code <span className="text-destructive">*</span>
                </label>
                <Input
                  value={assignmentCode}
                  onChange={(e) => setAssignmentCode(e.target.value.toUpperCase())}
                  placeholder="e.g. ASN-101"
                  className="h-10 rounded-xl text-sm font-mono font-semibold"
                />
                <span className="text-xs text-muted-foreground">Unique identifier</span>
              </div>

              {/* Assignment Title */}
              <div className="sm:col-span-2 flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">
                  Assignment Title <span className="text-destructive">*</span>
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Problem Set 1: Theoretical Analysis"
                  className="h-10 rounded-xl text-sm font-medium"
                />
              </div>
            </div>

            {/* Target Module Selector */}
            <div className="flex flex-col gap-1.5 pt-2">
              <label className="text-sm font-medium text-foreground">
                Target Curriculum Module <span className="text-destructive">*</span>
              </label>
              <Select
                value={selectedModuleId}
                onValueChange={(val) => {
                  setSelectedModuleId(val ?? "");
                  setSelectedLectureId("");
                }}
              >
                <SelectTrigger className="h-10 w-full rounded-xl text-sm font-medium justify-between">
                  <SelectValue placeholder="Select Module">
                    <span className={!selectedModuleId ? "text-muted-foreground font-normal" : "text-foreground font-medium truncate"}>
                      {selectedModuleTitle}
                    </span>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {modules.map((mod) => (
                    <SelectItem key={mod.moduleId} value={mod.moduleId}>
                      {mod.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Target Lecture Selector */}
            <div className="flex flex-col gap-1.5 pt-1">
              <label className="text-sm font-medium text-foreground">
                Target Lecture
              </label>
              <Select
                value={selectedLectureId}
                disabled={!selectedModuleId}
                onValueChange={(val) => setSelectedLectureId(val ?? "")}
              >
                <SelectTrigger className="h-10 w-full rounded-xl text-sm font-medium justify-between">
                  <SelectValue placeholder="Select Lecture">
                    <span className={!selectedLectureId ? "text-muted-foreground font-normal" : "text-foreground font-medium truncate"}>
                      {selectedLectureId
                        ? moduleLectures.find((l) => (l.lectureId || l.lessonId) === selectedLectureId)?.title || "Select Lecture"
                        : "Select Lecture"}
                    </span>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {moduleLectures.map((lec) => {
                    const lecId = lec.lectureId || lec.lessonId || "";
                    return (
                      <SelectItem key={lecId} value={lecId}>
                        {lec.lectureNumber || lec.lessonNumber ? `${lec.lectureNumber || lec.lessonNumber} · ` : ""}
                        {lec.title}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          </Card>

          {/* Card 2: Instructions & Description */}
          <Card className="rounded-2xl border border-border p-6 shadow-2xs flex flex-col gap-4">
            <div className="flex items-center gap-3 pb-3 border-b border-border/60">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <Sparkles className="size-4" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-foreground">Instructions &amp; Problem Statement</h3>
                <p className="text-xs text-muted-foreground">
                  Provide detailed guidelines, formulas, questions, or submission formats for learners.
                </p>
              </div>
            </div>

            <div className="mt-2 [&_.tiptap_h2]:text-brand [&_.tiptap_h3]:text-brand">
              <RichTextEditor
                value={description}
                onChange={setDescription}
                title={title || "Assignment Description"}
                profile="article"
                ariaLabel="Assignment Instructions"
                className="rounded-xl overflow-hidden border border-border shadow-2xs"
              />
            </div>
          </Card>
        </div>

        {/* Right Column (4 cols): Scoring & Deadline */}
        <div className="flex flex-col gap-6 lg:col-span-4">
          {/* Card 3: Scoring & Points */}
          <Card className="rounded-2xl border border-border p-5 shadow-2xs flex flex-col gap-4">
            <div className="flex items-center gap-3 pb-3 border-b border-border/60">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
                <Trophy className="size-4" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-foreground">Scoring &amp; Deadline</h3>
                <p className="text-xs text-muted-foreground">Define points and submission due date.</p>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">
                  Total Points <span className="text-destructive">*</span>
                </label>
                <div className="relative">
                  <Input
                    type="number"
                    min={1}
                    max={1000}
                    value={totalPoints}
                    placeholder="e.g. 100"
                    onChange={(e) => setTotalPoints(e.target.value)}
                    className="h-10 rounded-xl text-sm font-semibold pr-12"
                  />
                  <span className="absolute right-3 top-2.5 text-xs text-muted-foreground font-medium">
                    pts
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">
                  Submission Due Date
                </label>
                <DatePicker
                  date={dueDate}
                  onDateChange={setDueDate}
                  minDate={today}
                  placeholder="Select due date"
                  className="h-10 rounded-xl text-sm font-medium"
                  clearable
                />
              </div>
            </div>
          </Card>

          {/* Card 4: Visibility & Status */}
          <Card className="rounded-2xl border border-border p-5 shadow-2xs flex flex-col gap-4">
            <div className="flex items-center gap-3 pb-3 border-b border-border/60">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <GraduationCap className="size-4" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-foreground">Visibility &amp; Access</h3>
                <p className="text-xs text-muted-foreground">Control student access.</p>
              </div>
            </div>

            <div className="flex items-center justify-between py-1">
              <div>
                <p className="text-sm font-medium text-foreground">Visible to Students</p>
                <p className="text-xs text-muted-foreground">
                  {visibility === ContentVisibility.VisibleToStudents ? "Published immediately" : "Hidden in Draft mode"}
                </p>
              </div>
              <Switch
                checked={visibility === ContentVisibility.VisibleToStudents}
                onCheckedChange={(checked) =>
                  setVisibility(checked ? ContentVisibility.VisibleToStudents : ContentVisibility.Draft)
                }
              />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
