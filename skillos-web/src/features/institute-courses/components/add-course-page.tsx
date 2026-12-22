"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  GraduationCap,
  Image as ImageIcon,
  Layers,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { Field } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/api/client";
import { ImageDropZone } from "@/components/shared/image-drop-zone";
import { useCoursesBasePath } from "../hooks/use-courses-base-path";
import { SkillOsCourseForm } from "@/features/courses/components/admin/skillos-course-form";
import { useSession } from "@/lib/auth/use-session";
import { MenuType } from "@/services/types/enums";
import { CohortStatus } from "@/services/cohorts-api";
import { useCohorts } from "@/features/cohorts/data/queries";
import { useAdminLearnerBatches } from "@/features/admin-learners/data/queries";
import { useProgrammeLookups } from "@/features/programmes/hooks/use-programmes";
import {
  useCourseMetadata,
  useCreateInstituteCourse,
  useInstituteDepartments,
} from "../hooks/use-institute-courses";

const universityCourseSchema = z.object({
  title: z.string().trim().min(3, "Course title must be at least 3 characters").max(300, "Max 300 characters"),
  courseCode: z.string().trim().min(2, "Course code is required").max(50, "Max 50 characters"),
  durationWeeks: z
    .number()
    .int("Duration must be a whole number")
    .min(1, "Duration must be between 1 and 52 weeks")
    .max(52, "Duration must be between 1 and 52 weeks"),
  totalHours: z
    .number()
    .int("Total hours must be a whole number")
    .min(1, "Total hours must be between 1 and 500")
    .max(500, "Total hours must be between 1 and 500"),
  departmentId: z.number().int().positive("Please select a programme"),
  batchId: z.string().min(1, "Please select a batch / cohort"),
  semester: z.number().int().min(1, "Please select a semester").max(12, "Semester must be between 1 and 12"),
  credits: z.number().positive("Credits must be greater than 0"),
});

interface AddCoursePageProps {
  initialProgrammeId?: string;
  initialBatchId?: string;
}

export function AddCoursePage({
  initialProgrammeId = "",
  initialBatchId = "",
}: AddCoursePageProps = {}) {
  const coursesBasePath = useCoursesBasePath();
  const router = useRouter();
  const { canSeeMenu, isSkillOsMentor } = useSession();
  const isSuperAdmin = canSeeMenu(MenuType.AdminDashboard);

  const { data: programmeLookups, isLoading: isUniversitiesLoading } = useProgrammeLookups({
    enabled: isSuperAdmin,
  });
  const universities = programmeLookups?.universities ?? [];

  // Form states
  const [courseType, setCourseType] = useState<"university" | "skillos">("university");
  const isSkillOsCourse = isSkillOsMentor || (isSuperAdmin && courseType === "skillos");
  const [universityId, setUniversityId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [courseCode, setCourseCode] = useState("");
  const [departmentId, setDepartmentId] = useState<string>(initialProgrammeId);
  const [batchId, setBatchId] = useState<string>(initialBatchId);
  const [semester, setSemester] = useState<string>("");
  const [credits, setCredits] = useState<string>("");
  const [subtitle, setSubtitle] = useState("");
  const [difficulty, setDifficulty] = useState<string>("2");
  const [durationWeeks, setDurationWeeks] = useState<string>("");
  const [totalHours, setTotalHours] = useState<string>("");
  const [thumbnailBlob, setThumbnailBlob] = useState<string>("");
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string>("");
  const [initialModule, setInitialModule] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: departments = [], isLoading: isDepartmentsLoading } = useInstituteDepartments(
    isSuperAdmin ? universityId || undefined : undefined,
    { enabled: !isSkillOsCourse && (!isSuperAdmin || Boolean(universityId)) },
  );
  const { data: metadata } = useCourseMetadata();
  const createMutation = useCreateInstituteCourse();

  const difficulties = useMemo(() => {
    if (metadata?.difficulties && metadata.difficulties.length > 0) {
      return metadata.difficulties;
    }
    return [
      { id: 0, name: "All Levels" },
      { id: 1, name: "Beginner" },
      { id: 2, name: "Intermediate" },
      { id: 3, name: "Advanced" },
    ];
  }, [metadata]);

  const { data: cohortsData, isLoading: isCohortsLoading } = useCohorts(
    {
      programmeId: departmentId ? Number(departmentId) : undefined,
      pageSize: 100,
    },
    { enabled: !isSuperAdmin && !isSkillOsCourse && Boolean(departmentId) },
  );

  const { data: adminBatchesData, isLoading: isAdminBatchesLoading } = useAdminLearnerBatches(
    universityId || undefined,
    { enabled: isSuperAdmin && !isSkillOsCourse && Boolean(universityId) },
  );

  const isBatchesLoading = isSuperAdmin ? isAdminBatchesLoading : isCohortsLoading;

  const availableBatches = useMemo(() => {
    if (isSuperAdmin) {
      if (!departmentId) return [];
      const progId = Number(departmentId);
      return (adminBatchesData?.batches ?? []).filter(
        (b): b is typeof b & { id: string } => Boolean(b.id) && b.programmeId === progId,
      );
    }
    return (cohortsData?.items ?? []).filter((b) => b.status !== CohortStatus.Cancelled);
  }, [isSuperAdmin, departmentId, adminBatchesData, cohortsData]);

  const selectedBatch = useMemo(
    () => availableBatches.find((b) => b.id === batchId),
    [availableBatches, batchId],
  );

  const availableSemesters = useMemo(() => {
    const base = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    if (selectedBatch?.semesters && selectedBatch.semesters.length > 0) {
      return [...new Set([...selectedBatch.semesters, ...base])].sort((a, b) => a - b);
    }
    return base;
  }, [selectedBatch]);

  const selectedUniversityLabel = useMemo(() => {
    if (!universityId) return "Select University";
    const found = universities.find((u) => u.id === universityId);
    return found ? found.name : "Select University";
  }, [universityId, universities]);

  const selectedDepartmentLabel = useMemo(() => {
    if (isSuperAdmin && !universityId) return "Select a university first";
    if (!departmentId) return "Select Programme";
    const found = departments.find((d) => String(d.id) === departmentId);
    return found ? found.name : "Select Programme";
  }, [isSuperAdmin, universityId, departmentId, departments]);

  const selectedBatchLabel = useMemo(() => {
    if (!departmentId) return "Select a programme first";
    if (!batchId) return "Select Batch / Cohort";
    return selectedBatch ? selectedBatch.name : "Select Batch / Cohort";
  }, [departmentId, batchId, selectedBatch]);

  const clearError = (field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleUniversityChange = (val: string | null) => {
    setUniversityId(val || "");
    setDepartmentId("");
    setBatchId("");
    setSemester("");
    clearError("universityId");
    clearError("departmentId");
    clearError("batchId");
    clearError("semester");
  };

  const handleProgrammeChange = (val: string | null) => {
    setDepartmentId(val || "");
    setBatchId("");
    setSemester("");
    clearError("departmentId");
    clearError("batchId");
    clearError("semester");
  };

  const handleBatchChange = (val: string | null) => {
    setBatchId(val || "");
    setSemester("");
    clearError("batchId");
    clearError("semester");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsed = universityCourseSchema.safeParse({
      title,
      courseCode,
      departmentId: Number(departmentId) || 0,
      batchId,
      semester: Number(semester) || 0,
      credits: Number(credits) || 0,
      durationWeeks: Number(durationWeeks) || 0,
      totalHours: Number(totalHours) || 0,
    });

    if ((isSuperAdmin && !universityId) || !parsed.success) {
      const fieldErrors: Record<string, string> = {};
      if (isSuperAdmin && !universityId) {
        fieldErrors.universityId = "Please select a university";
      }
      if (!parsed.success) {
        parsed.error.issues.forEach((issue) => {
          const path = issue.path[0] as string;
          if (!fieldErrors[path]) {
            fieldErrors[path] = issue.message;
          }
        });
      }
      setErrors(fieldErrors);
      toast.error("Please resolve the highlighted form errors");
      return;
    }

    setErrors({});

    try {
      const res = await createMutation.mutateAsync({
        title: parsed.data.title,
        courseCode: parsed.data.courseCode.toUpperCase(),
        departmentId: Number(departmentId),
        cohortId: batchId,
        semester: Number(semester),
        credits: Number(credits),
        subtitle: subtitle.trim() || undefined,
        difficultyLevel: Number(difficulty),
        durationWeeks: parsed.data.durationWeeks,
        totalHours: parsed.data.totalHours,
        thumbnailBlob: thumbnailBlob.trim() || null,
        initialModuleName: initialModule.trim() || undefined,
      });

      toast.success("Course registered successfully!");
      if (res.data?.slug) {
        router.push(`${coursesBasePath}/${encodeURIComponent(res.data.slug)}`);
      } else {
        router.push(coursesBasePath);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to register course";
      toast.error(msg);
    }
  };

  if (isSkillOsMentor) {
    return <SkillOsCourseForm mode="create" />;
  }

  if (isSkillOsCourse) {
    return (
      <SkillOsCourseForm
        mode="create"
        onSwitchToUniversity={() => setCourseType("university")}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Top Breadcrumb & Header */}
      <div className="flex flex-col gap-4">
        <Link
          href={coursesBasePath}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors w-fit"
        >
          <ArrowLeft className="size-3.5" />
          Back to Courses
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/80 pb-5">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-end gap-2.5">
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                Register New Course
              </h1>
              <span className="mb-0.5 rounded-full border border-brand/20 bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
                Academic Curriculum
              </span>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Add a new course to your college catalogue, map it to a programme and semester, and prepare its learning units.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href={coursesBasePath} />}
              className="h-10 rounded-full px-5 text-[15px] font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="add-course-form"
              disabled={createMutation.isPending}
              className="group h-10 gap-2 rounded-full bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover"
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Creating Course...
                </>
              ) : (
                <>
                  Create Course
                  <FluidArrowRight size={17} className="transition-transform duration-200 group-hover:translate-x-1" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      <form id="add-course-form" onSubmit={handleSubmit} className="flex flex-col gap-6">
        {/* Section 1: Course Identity & Academic Placement */}
        <Card className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="mb-5 flex items-center gap-3 border-b border-border/80 pb-4">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
              <GraduationCap className="size-4.5" />
            </div>
            <div className="flex flex-col">
              <h3 className="text-sm font-bold text-foreground">Course Identification &amp; Mapping</h3>
              <p className="text-xs text-muted-foreground">Primary course metadata, department association, and credit weighting.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {isSuperAdmin && (
              <div className="md:col-span-12 flex flex-col gap-2">
                <div className="flex min-h-5 items-center">
                  <Label className="leading-5">
                    Course Type<span aria-hidden="true">*</span>
                  </Label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setCourseType("university")}
                    className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${courseType === "university"
                        ? "border-brand bg-brand-soft/40 ring-2 ring-brand/20"
                        : "border-border/70 bg-muted/25 hover:bg-muted/40"
                      }`}
                  >
                    <div className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${courseType === "university" ? "bg-brand text-white" : "bg-brand-soft text-brand"}`}>
                      <GraduationCap className="size-4" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-foreground">University Course</span>
                      <span className="text-xs text-muted-foreground">Mapped to a programme, semester &amp; credits</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCourseType("skillos")}
                    className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${courseType === "skillos"
                        ? "border-brand bg-brand-soft/40 ring-2 ring-brand/20"
                        : "border-border/70 bg-muted/25 hover:bg-muted/40"
                      }`}
                  >
                    <div className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${courseType === "skillos" ? "bg-brand text-white" : "bg-brand-soft text-brand"}`}>
                      <BookOpen className="size-4" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-foreground">SkillOS Course</span>
                      <span className="text-xs text-muted-foreground">Published directly to the All Courses catalog</span>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* Title */}
            <Field
              label="Course Title"
              htmlFor="course-title"
              required
              error={errors.title}
              className="md:col-span-8"
            >
              <Input
                id="course-title"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  clearError("title");
                }}
                placeholder="e.g. Design & Analysis of Algorithms"
                aria-invalid={Boolean(errors.title)}
              />
            </Field>

            {/* Course Code */}
            <Field
              label="Course Code"
              htmlFor="course-code"
              required
              error={errors.courseCode}
              className="md:col-span-4"
            >
              <Input
                id="course-code"
                value={courseCode}
                onChange={(e) => {
                  setCourseCode(e.target.value.toUpperCase());
                  clearError("courseCode");
                }}
                placeholder="e.g. CS401"
                className="font-mono uppercase placeholder:normal-case placeholder:font-sans"
                aria-invalid={Boolean(errors.courseCode)}
              />
            </Field>

            {/* University (SuperAdmin only) */}
            {isSuperAdmin && (
              <div className="md:col-span-12 flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  University / Institute <span className="text-danger">*</span>
                </Label>
                <Select value={universityId} onValueChange={handleUniversityChange}>
                  <SelectTrigger className={`h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs ${errors.universityId ? "border-destructive" : ""}`}>
                    <SelectValue placeholder="Select University">{selectedUniversityLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {isUniversitiesLoading ? (
                      <SelectItem value="loading" disabled>Loading universities...</SelectItem>
                    ) : universities.length === 0 ? (
                      <SelectItem value="empty" disabled>No universities available</SelectItem>
                    ) : (
                      universities.map((u) => (
                        <SelectItem key={u.id} value={u.id}>
                          {u.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                {errors.universityId && <span className="text-[11px] text-destructive">{errors.universityId}</span>}
              </div>
            )}

            {/* Programme, Batch / Cohort, Semester & Credits */}
            <Field
              label="Programme"
              htmlFor="course-programme"
              required
              error={errors.departmentId}
              className="md:col-span-6"
            >
              <Select
                value={departmentId}
                onValueChange={handleProgrammeChange}
                disabled={isSuperAdmin && !universityId}
                modal={false}
              >
                <SelectTrigger
                  id="course-programme"
                  aria-invalid={Boolean(errors.departmentId)}
                  className="h-8 data-[size=default]:h-8 w-full rounded-md border-input bg-background px-2.5 py-1 text-base font-normal shadow-none md:text-sm"
                >
                  <SelectValue placeholder={isSuperAdmin && !universityId ? "Select a university first" : "Select Programme"}>
                    {selectedDepartmentLabel}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="max-h-[200px]">
                  {isDepartmentsLoading ? (
                    <SelectItem value="loading" disabled>Loading programmes...</SelectItem>
                  ) : departments.length === 0 ? (
                    <SelectItem value="empty" disabled>No programmes available</SelectItem>
                  ) : (
                    departments.map((dept) => (
                      <SelectItem key={dept.id} value={String(dept.id)}>
                        {dept.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </Field>

            <Field
              label="Batch / Cohort"
              htmlFor="course-batch"
              required
              error={errors.batchId}
              className="md:col-span-6"
            >
              <Select
                value={batchId}
                onValueChange={handleBatchChange}
                disabled={!departmentId}
                modal={false}
              >
                <SelectTrigger
                  id="course-batch"
                  aria-invalid={Boolean(errors.batchId)}
                  className="h-8 data-[size=default]:h-8 w-full rounded-md border-input bg-background px-2.5 py-1 text-base font-normal shadow-none md:text-sm"
                >
                  <SelectValue placeholder="Select Batch / Cohort">{selectedBatchLabel}</SelectValue>
                </SelectTrigger>
                <SelectContent className="max-h-[200px]">
                  {isBatchesLoading ? (
                    <SelectItem value="loading" disabled>Loading batches...</SelectItem>
                  ) : availableBatches.length === 0 ? (
                    <SelectItem value="empty" disabled>No batches available for this programme</SelectItem>
                  ) : (
                    availableBatches.map((batch) => (
                      <SelectItem key={batch.id} value={batch.id}>
                        {batch.code ? `${batch.name} (${batch.code})` : batch.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </Field>

            <Field
              label="Semester"
              htmlFor="course-semester"
              required
              error={errors.semester}
              className="md:col-span-6"
            >
              <Select
                value={semester}
                onValueChange={(val) => {
                  setSemester(val || "");
                  clearError("semester");
                }}
                disabled={!batchId}
                modal={false}
              >
                <SelectTrigger
                  id="course-semester"
                  aria-invalid={Boolean(errors.semester)}
                  className="h-8 data-[size=default]:h-8 w-full rounded-md border-input bg-background px-2.5 py-1 text-base font-normal shadow-none md:text-sm"
                >
                  <SelectValue placeholder={!batchId ? "Select a batch first" : "Select Semester"}>
                    {semester ? `Semester ${semester}` : !batchId ? "Select a batch first" : "Select Semester"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="max-h-[200px]">
                  {availableSemesters.length === 0 ? (
                    <SelectItem value="empty" disabled>No semesters configured for this batch</SelectItem>
                  ) : (
                    availableSemesters.map((s) => (
                      <SelectItem key={s} value={String(s)}>
                        Semester {s}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </Field>

            <Field
              label="Credits"
              htmlFor="course-credits"
              required
              error={errors.credits}
              className="md:col-span-6"
            >
              <Input
                id="course-credits"
                type="number"
                step="0.5"
                min="1"
                max="10"
                value={credits}
                placeholder="e.g. 4"
                onChange={(e) => {
                  setCredits(e.target.value);
                  clearError("credits");
                }}
                aria-invalid={Boolean(errors.credits)}
              />
            </Field>
          </div>
        </Card>

        {/* Section 2: Syllabus Overview & Specifications */}
        <Card className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="mb-5 flex items-center gap-3 border-b border-border/80 pb-4">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
              <BookOpen className="size-4.5" />
            </div>
            <div className="flex flex-col">
              <h3 className="text-sm font-bold text-foreground">Syllabus Overview &amp; Specifications</h3>
              <p className="text-xs text-muted-foreground">Course description, target academic difficulty, and duration parameters.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Overview / Subtitle */}
            <Field
              label="Course Description & Learning Objectives"
              htmlFor="course-subtitle"
              optional
              className="md:col-span-12"
            >
              <Textarea
                id="course-subtitle"
                rows={3}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Provide a comprehensive summary of what students will master in this course, key competencies, and prerequisites..."
                className="min-h-[96px] rounded-md border-input bg-background p-2.5 text-base md:text-sm"
              />
            </Field>

            {/* Banner Image */}
            <div className="md:col-span-12 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <ImageIcon className="size-3.5 text-muted-foreground" />
                  Course Banner Image <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <span className="text-[11px] text-muted-foreground font-normal">
                  Displayed on course cards &amp; overview
                </span>
              </div>
              <div className="max-w-md">
                <ImageDropZone
                  value={thumbnailPreviewUrl}
                  ariaLabel="Course Banner Image"
                  cropAspect={16 / 9}
                  hint="Recommended size: 1280 × 720 px (16:9)"
                  upload={async (file) => {
                    const res = await api.instituteCourses.uploadMedia(file);
                    if (!res.data?.url) throw new Error("Upload failed");
                    setThumbnailBlob(res.data.blobKey);
                    setThumbnailPreviewUrl(res.data.url);
                    return res.data.url;
                  }}
                  onChange={(url) => {
                    setThumbnailPreviewUrl(url);
                    if (!url) setThumbnailBlob("");
                  }}
                />
              </div>
            </div>

            {/* Difficulty */}
            <Field
              label="Academic Rigor / Level"
              htmlFor="course-difficulty"
              className="md:col-span-4"
            >
              <Select value={difficulty} onValueChange={(val) => setDifficulty(val || "2")} modal={false}>
                <SelectTrigger
                  id="course-difficulty"
                  className="h-8 data-[size=default]:h-8 w-full rounded-md border-input bg-background px-2.5 py-1 text-base font-normal shadow-none md:text-sm"
                >
                  <SelectValue placeholder="Difficulty">
                    {difficulties.find((d) => String(d.id) === difficulty)?.name ?? "Intermediate"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="max-h-[200px]">
                  {difficulties.map((d) => (
                    <SelectItem key={d.id} value={String(d.id)}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            {/* Duration Weeks */}
            <Field
              label="Duration (Weeks)"
              htmlFor="course-duration"
              required
              error={errors.durationWeeks}
              className="md:col-span-4"
            >
              <Input
                id="course-duration"
                type="number"
                min="1"
                max="52"
                value={durationWeeks}
                placeholder="e.g. 16"
                onChange={(e) => {
                  setDurationWeeks(e.target.value);
                  clearError("durationWeeks");
                }}
                aria-invalid={Boolean(errors.durationWeeks)}
              />
            </Field>

            {/* Total Hours */}
            <Field
              label="Total Teaching Hours"
              htmlFor="course-hours"
              required
              error={errors.totalHours}
              className="md:col-span-4"
            >
              <Input
                id="course-hours"
                type="number"
                min="1"
                max="500"
                value={totalHours}
                placeholder="e.g. 60"
                onChange={(e) => {
                  setTotalHours(e.target.value);
                  clearError("totalHours");
                }}
                aria-invalid={Boolean(errors.totalHours)}
              />
            </Field>
          </div>
        </Card>

        {/* Section 3: Initial Curriculum Unit */}
        <Card className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="mb-5 flex items-center gap-3 border-b border-border/80 pb-4">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
              <Layers className="size-4.5" />
            </div>
            <div className="flex flex-col">
              <h3 className="text-sm font-bold text-foreground">Curriculum Initialization</h3>
              <p className="text-xs text-muted-foreground">Sets up the initial module structure so you can immediately begin adding lessons and coding labs.</p>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <Field
              label="Initial Module Title"
              htmlFor="initial-module"
              optional
            >
              <Input
                id="initial-module"
                value={initialModule}
                onChange={(e) => setInitialModule(e.target.value)}
                placeholder="Unit 1: Introduction & Fundamentals"
              />
            </Field>

            <div className="rounded-xl border border-border/70 bg-muted/25 p-4 text-xs text-muted-foreground">
              <span>
                Once created, the course workspace opens automatically, allowing you to add interactive coding labs, lecture video recordings, slide decks, and assignments unit by unit.
              </span>
            </div>
          </div>
        </Card>

        {/* Bottom Action Buttons */}
        <div className="flex items-center justify-end gap-3">
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href={coursesBasePath} />}
            className="h-10 rounded-full px-5 text-[15px] font-semibold"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={createMutation.isPending}
            className="group h-10 gap-2 rounded-full bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover"
          >
            {createMutation.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Creating Course...
              </>
            ) : (
              <>
                Create Course &amp; Open Curriculum
                <FluidArrowRight size={17} className="transition-transform duration-200 group-hover:translate-x-1" />
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
