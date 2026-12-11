"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Check,
  GraduationCap,
  Layers,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import { useCoursesBasePath } from "../hooks/use-courses-base-path";
import { SkillOsCourseForm } from "@/features/courses/components/admin/skillos-course-form";
import { useSession } from "@/lib/auth/use-session";
import { MenuType } from "@/services/types/enums";
import { CohortStatus } from "@/services/cohorts-api";
import { useCohorts } from "@/features/cohorts/data/queries";
import {
  useCourseMetadata,
  useCreateInstituteCourse,
  useInstituteDepartments,
} from "../hooks/use-institute-courses";

const baseCourseSchema = z.object({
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
});

const universityCourseSchema = baseCourseSchema.extend({
  departmentId: z.number().int().positive("Please select a programme"),
  batchId: z.string().min(1, "Please select a batch / cohort"),
  semester: z.number().int().min(1, "Please select a semester").max(12, "Semester must be between 1 and 12"),
  credits: z.number().positive("Credits must be greater than 0"),
});

export function AddCoursePage() {
  const coursesBasePath = useCoursesBasePath();
  const router = useRouter();
  const { canSeeMenu } = useSession();
  const isSuperAdmin = canSeeMenu(MenuType.AdminDashboard);

  const { data: departments = [], isLoading: isDepartmentsLoading } = useInstituteDepartments();
  const { data: metadata } = useCourseMetadata();
  const createMutation = useCreateInstituteCourse();

  const categories = useMemo(() => {
    if (metadata?.categories && metadata.categories.length > 0) {
      return metadata.categories;
    }
    return [
      { id: 1, name: "Artificial Intelligence" },
      { id: 2, name: "Data Science" },
      { id: 3, name: "Full Stack Development" },
      { id: 4, name: "Cloud & DevOps" },
      { id: 5, name: "Cyber Security" },
      { id: 6, name: "System Design & Architecture" },
    ];
  }, [metadata]);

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

  // Form states
  const [courseType, setCourseType] = useState<"university" | "skillos">("university");
  const isSkillOsCourse = isSuperAdmin && courseType === "skillos";
  const [title, setTitle] = useState("");
  const [courseCode, setCourseCode] = useState("");
  const [departmentId, setDepartmentId] = useState<string>("");
  const [batchId, setBatchId] = useState<string>("");
  const [semester, setSemester] = useState<string>("");
  const [credits, setCredits] = useState<string>("");
  const [subtitle, setSubtitle] = useState("");
  const [category, setCategory] = useState<string>("1");
  const [difficulty, setDifficulty] = useState<string>("2");
  const [durationWeeks, setDurationWeeks] = useState<string>("");
  const [totalHours, setTotalHours] = useState<string>("");
  const [initialModule, setInitialModule] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: cohortsData, isLoading: isBatchesLoading } = useCohorts(
    {
      programmeId: departmentId ? Number(departmentId) : undefined,
      pageSize: 100,
    },
    { enabled: !isSkillOsCourse && Boolean(departmentId) },
  );

  const availableBatches = useMemo(
    () => (cohortsData?.items ?? []).filter((b) => b.status !== CohortStatus.Cancelled),
    [cohortsData],
  );

  const selectedBatch = useMemo(
    () => availableBatches.find((b) => b.id === batchId),
    [availableBatches, batchId],
  );

  const availableSemesters = useMemo(() => {
    if (!selectedBatch) return [];
    if (selectedBatch.semesters && selectedBatch.semesters.length > 0) {
      return [...new Set(selectedBatch.semesters)].sort((a, b) => a - b);
    }
    return selectedBatch.currentSemester ? [selectedBatch.currentSemester] : [];
  }, [selectedBatch]);

  const selectedDepartmentLabel = useMemo(() => {
    if (!departmentId) return "Select Programme";
    const found = departments.find((d) => String(d.id) === departmentId);
    return found ? found.name : "Select Programme";
  }, [departmentId, departments]);

  const selectedBatchLabel = useMemo(() => {
    if (!departmentId) return "Select a programme first";
    if (!batchId) return "Select Batch / Cohort";
    return selectedBatch ? selectedBatch.name : "Select Batch / Cohort";
  }, [departmentId, batchId, selectedBatch]);

  const handleProgrammeChange = (val: string | null) => {
    setDepartmentId(val || "");
    setBatchId("");
    setSemester("");
  };

  const handleBatchChange = (val: string | null) => {
    setBatchId(val || "");
    setSemester("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsed = isSkillOsCourse
      ? baseCourseSchema.safeParse({
          title,
          courseCode,
          durationWeeks: Number(durationWeeks) || 0,
          totalHours: Number(totalHours) || 0,
        })
      : universityCourseSchema.safeParse({
          title,
          courseCode,
          departmentId: Number(departmentId) || 0,
          batchId,
          semester: Number(semester) || 0,
          credits: Number(credits) || 0,
          durationWeeks: Number(durationWeeks) || 0,
          totalHours: Number(totalHours) || 0,
        });

    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const path = issue.path[0] as string;
        if (!fieldErrors[path]) {
          fieldErrors[path] = issue.message;
        }
      });
      setErrors(fieldErrors);
      toast.error("Please resolve the highlighted form errors");
      return;
    }

    setErrors({});

    try {
      const res = await createMutation.mutateAsync({
        title: parsed.data.title,
        courseCode: parsed.data.courseCode.toUpperCase(),
        departmentId: isSkillOsCourse ? 0 : Number(departmentId),
        cohortId: isSkillOsCourse ? undefined : batchId,
        semester: isSkillOsCourse ? 0 : Number(semester),
        credits: isSkillOsCourse ? 0 : Number(credits),
        subtitle: subtitle.trim() || undefined,
        category: Number(category),
        difficultyLevel: Number(difficulty),
        durationWeeks: parsed.data.durationWeeks,
        totalHours: parsed.data.totalHours,
        initialModuleName: initialModule.trim() || undefined,
        isSkillOsCourse,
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

  if (isSkillOsCourse) {
    return (
      <SkillOsCourseForm
        mode="create"
        onSwitchToUniversity={() => setCourseType("university")}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-12">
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
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                Register New Course
              </h1>
              <Badge variant="secondary" className="font-semibold text-brand">
                Academic Curriculum
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Add a new course to your college catalogue, map it to a programme and semester, and prepare its learning units.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link href={coursesBasePath}>
              <Button variant="outline" size="sm" className="rounded-xl text-xs font-semibold h-9">
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              form="add-course-form"
              size="sm"
              disabled={createMutation.isPending}
              className="rounded-xl text-xs font-semibold h-9 bg-brand text-white shadow-2xs hover:bg-brand/90 gap-1.5"
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Creating Course...
                </>
              ) : (
                <>
                  <Check className="size-3.5" />
                  Create Course
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      <form id="add-course-form" onSubmit={handleSubmit} className="flex flex-col gap-6">
        {/* Section 1: Course Identity & Academic Placement */}
        <Card className="rounded-2xl border border-border p-6 shadow-2xs bg-card">
          <div className="flex items-center gap-2.5 pb-4 border-b border-border/80 mb-5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <GraduationCap className="size-4" />
            </div>
            <div className="flex flex-col">
              <h3 className="text-sm font-bold text-foreground">Course Identification & Mapping</h3>
              <p className="text-[11px] text-muted-foreground">Primary course metadata, department association, and credit weighting.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {isSuperAdmin && (
              <div className="md:col-span-12 flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  Course Type <span className="text-rose-500">*</span>
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setCourseType("university")}
                    className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                      courseType === "university"
                        ? "border-brand bg-brand/5 ring-2 ring-brand/20"
                        : "border-border bg-background hover:bg-muted/30"
                    }`}
                  >
                    <div className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${courseType === "university" ? "bg-brand text-white" : "bg-muted text-muted-foreground"}`}>
                      <GraduationCap className="size-4" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-foreground">University Course</span>
                      <span className="text-[11px] text-muted-foreground">Mapped to a programme, semester &amp; credits</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCourseType("skillos")}
                    className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                      courseType === "skillos"
                        ? "border-brand bg-brand/5 ring-2 ring-brand/20"
                        : "border-border bg-background hover:bg-muted/30"
                    }`}
                  >
                    <div className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${courseType === "skillos" ? "bg-brand text-white" : "bg-muted text-muted-foreground"}`}>
                      <BookOpen className="size-4" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-foreground">SkillOS Course</span>
                      <span className="text-[11px] text-muted-foreground">Published directly to the All Courses catalog</span>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* Title */}
            <div className="md:col-span-8 flex flex-col gap-1.5">
              <Label htmlFor="course-title" className="text-xs font-semibold text-foreground">
                Course Title <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="course-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Design & Analysis of Algorithms"
                className={`h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs ${errors.title ? "border-destructive focus-visible:ring-destructive/30" : ""}`}
              />
              {errors.title && <span className="text-[11px] text-destructive">{errors.title}</span>}
            </div>

            {/* Course Code */}
            <div className="md:col-span-4 flex flex-col gap-1.5">
              <Label htmlFor="course-code" className="text-xs font-semibold text-foreground">
                Course Code <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="course-code"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value.toUpperCase())}
                placeholder="e.g. CS401"
                className={`h-10 w-full rounded-xl text-sm font-medium uppercase placeholder:normal-case placeholder:font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs ${errors.courseCode ? "border-destructive focus-visible:ring-destructive/30" : ""}`}
              />
              {errors.courseCode && <span className="text-[11px] text-destructive">{errors.courseCode}</span>}
            </div>

            {/* Programme, Batch / Cohort, Semester & Credits (University Course only) */}
            {!isSkillOsCourse && (
              <>
                <div className="md:col-span-6 flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold text-foreground">
                    Programme <span className="text-rose-500">*</span>
                  </Label>
                  <Select value={departmentId} onValueChange={handleProgrammeChange}>
                    <SelectTrigger className={`h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs ${errors.departmentId ? "border-destructive" : ""}`}>
                      <SelectValue placeholder="Select Programme">{selectedDepartmentLabel}</SelectValue>
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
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
                  {errors.departmentId && <span className="text-[11px] text-destructive">{errors.departmentId}</span>}
                </div>

                <div className="md:col-span-6 flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold text-foreground">
                    Batch / Cohort <span className="text-rose-500">*</span>
                  </Label>
                  <Select
                    value={batchId}
                    onValueChange={handleBatchChange}
                    disabled={!departmentId}
                  >
                    <SelectTrigger className={`h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs ${errors.batchId ? "border-destructive" : ""}`}>
                      <SelectValue placeholder="Select Batch / Cohort">{selectedBatchLabel}</SelectValue>
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      {isBatchesLoading ? (
                        <SelectItem value="loading" disabled>Loading batches...</SelectItem>
                      ) : availableBatches.length === 0 ? (
                        <SelectItem value="empty" disabled>No batches available for this programme</SelectItem>
                      ) : (
                        availableBatches.map((batch) => (
                          <SelectItem key={batch.id} value={batch.id}>
                            {batch.name} ({batch.code})
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  {errors.batchId && <span className="text-[11px] text-destructive">{errors.batchId}</span>}
                </div>

                <div className="md:col-span-6 flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold text-foreground">
                    Semester <span className="text-rose-500">*</span>
                  </Label>
                  <Select
                    value={semester}
                    onValueChange={(val) => setSemester(val || "")}
                    disabled={!batchId}
                  >
                    <SelectTrigger className={`h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs ${errors.semester ? "border-destructive" : ""}`}>
                      <SelectValue placeholder={!batchId ? "Select a batch first" : "Select Semester"}>
                        {semester ? `Semester ${semester}` : !batchId ? "Select a batch first" : "Select Semester"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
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
                  {errors.semester && <span className="text-[11px] text-destructive">{errors.semester}</span>}
                </div>

                <div className="md:col-span-6 flex flex-col gap-1.5">
                  <Label htmlFor="course-credits" className="text-xs font-semibold text-foreground">
                    Credits <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="course-credits"
                    type="number"
                    step="0.5"
                    min="1"
                    max="10"
                    value={credits}
                    placeholder="e.g. 4"
                    onChange={(e) => setCredits(e.target.value)}
                    className={`h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs ${errors.credits ? "border-destructive focus-visible:ring-destructive/30" : ""}`}
                  />
                  {errors.credits && <span className="text-[11px] text-destructive">{errors.credits}</span>}
                </div>
              </>
            )}

            {/* Discipline Category */}
            <div className="md:col-span-6 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-foreground">
                  Discipline Category
                </Label>
                <span className="text-[11px] text-muted-foreground font-normal">
                  Subject domain
                </span>
              </div>
              <Select value={category} onValueChange={(val) => setCategory(val || "1")}>
                <SelectTrigger className="h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs">
                  <SelectValue placeholder="Select Category">
                    {categories.find((c) => String(c.id) === category)?.name ?? "Select Category"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        {/* Section 2: Syllabus Overview & Specifications */}
        <Card className="rounded-2xl border border-border p-6 shadow-2xs bg-card">
          <div className="flex items-center gap-2.5 pb-4 border-b border-border/80 mb-5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <BookOpen className="size-4" />
            </div>
            <div className="flex flex-col">
              <h3 className="text-sm font-bold text-foreground">Syllabus Overview & Specifications</h3>
              <p className="text-[11px] text-muted-foreground">Course description, target academic difficulty, and duration parameters.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Overview / Subtitle */}
            <div className="md:col-span-12 flex flex-col gap-1.5">
              <Label htmlFor="course-subtitle" className="text-xs font-semibold text-foreground">
                Course Description & Learning Objectives
              </Label>
              <Textarea
                id="course-subtitle"
                rows={3}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Provide a comprehensive summary of what students will master in this course, key competencies, and prerequisites..."
                className="text-sm rounded-xl bg-background border border-border/80 p-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs min-h-[96px]"
              />
            </div>

            {/* Difficulty */}
            <div className="md:col-span-4 flex flex-col gap-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Academic Rigor / Level
              </Label>
              <Select value={difficulty} onValueChange={(val) => setDifficulty(val || "2")}>
                <SelectTrigger className="h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs">
                  <SelectValue placeholder="Difficulty">
                    {difficulties.find((d) => String(d.id) === difficulty)?.name ?? "Intermediate"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {difficulties.map((d) => (
                    <SelectItem key={d.id} value={String(d.id)}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Duration Weeks */}
            <div className="md:col-span-4 flex flex-col gap-1.5">
              <Label htmlFor="course-duration" className="text-xs font-semibold text-foreground">
                Duration (Weeks) <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="course-duration"
                type="number"
                min="1"
                max="52"
                value={durationWeeks}
                placeholder="e.g. 16"
                onChange={(e) => setDurationWeeks(e.target.value)}
                className={`h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs ${errors.durationWeeks ? "border-destructive focus-visible:ring-destructive/30" : ""}`}
              />
              {errors.durationWeeks && <span className="text-[11px] text-destructive">{errors.durationWeeks}</span>}
            </div>

            {/* Total Hours */}
            <div className="md:col-span-4 flex flex-col gap-1.5">
              <Label htmlFor="course-hours" className="text-xs font-semibold text-foreground">
                Total Teaching Hours <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="course-hours"
                type="number"
                min="1"
                max="500"
                value={totalHours}
                placeholder="e.g. 60"
                onChange={(e) => setTotalHours(e.target.value)}
                className={`h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs ${errors.totalHours ? "border-destructive focus-visible:ring-destructive/30" : ""}`}
              />
              {errors.totalHours && <span className="text-[11px] text-destructive">{errors.totalHours}</span>}
            </div>
          </div>
        </Card>

        {/* Section 3: Initial Curriculum Unit */}
        <Card className="rounded-2xl border border-border p-6 shadow-2xs bg-card">
          <div className="flex items-center gap-2.5 pb-4 border-b border-border/80 mb-5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <Layers className="size-4" />
            </div>
            <div className="flex flex-col">
              <h3 className="text-sm font-bold text-foreground">Curriculum Initialization</h3>
              <p className="text-[11px] text-muted-foreground">Sets up the initial module structure so you can immediately begin adding lessons and coding labs.</p>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="initial-module" className="text-xs font-semibold text-foreground">
                Initial Module Title
              </Label>
              <Input
                id="initial-module"
                value={initialModule}
                onChange={(e) => setInitialModule(e.target.value)}
                placeholder="Unit 1: Introduction & Fundamentals"
                className="h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs"
              />
            </div>

            <div className="rounded-xl border border-dashed border-border bg-muted/20 p-4 text-xs text-muted-foreground">
              <span>
                Once created, the course workspace opens automatically, allowing you to add interactive coding labs, lecture video recordings, slide decks, and assignments unit by unit.
              </span>
            </div>
          </div>
        </Card>

        {/* Bottom Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Link href={coursesBasePath}>
            <Button variant="outline" size="sm" className="rounded-xl text-xs font-semibold h-9 px-4">
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            size="sm"
            disabled={createMutation.isPending}
            className="rounded-xl text-xs font-semibold h-9 px-5 bg-brand text-white shadow-2xs hover:bg-brand/90 gap-1.5"
          >
            {createMutation.isPending ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Creating Course...
              </>
            ) : (
              <>
                <Check className="size-3.5" />
                Create Course & Open Curriculum
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
