"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Check,
  GraduationCap,
  Image as ImageIcon,
  Loader2,
  Save,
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
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/api/client";
import { ImageDropZone } from "@/components/shared/image-drop-zone";
import { useCoursesBasePath } from "../hooks/use-courses-base-path";
import { SkillOsCourseForm } from "@/features/courses/components/admin/skillos-course-form";
import { useAdminCourseDetail } from "@/features/courses/hooks/use-courses";
import { ADMIN_COURSES_PATH } from "@/lib/routes";
import { getErrorMessage } from "@/services/errors";
import { CohortStatus } from "@/services/cohorts-api";
import { useCohorts } from "@/features/cohorts/data/queries";
import type {
  CourseMetadataDto,
  DepartmentOptionDto,
  InstituteCourseDetailDto,
} from "@/services/institute-courses-api";
import {
  useCourseContentManagerDetail,
  useCourseMetadata,
  useInstituteDepartments,
  useUpdateInstituteCourse,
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
  semester: z.number().int().min(1, "Please select a semester").max(12, "Semester must be between 1 and 12"),
  credits: z.number().positive("Credits must be greater than 0"),
});

interface EditCoursePageProps {
  slug: string;
}

export function EditCoursePage({ slug }: EditCoursePageProps) {
  const coursesBasePath = useCoursesBasePath();
  const { data: course, isLoading: isCourseLoading, isError: isCourseError } = useCourseContentManagerDetail(slug);
  const { data: departments = [], isLoading: isDepartmentsLoading } = useInstituteDepartments();
  const { data: metadata } = useCourseMetadata();

  const isSkillOsCourse =
    coursesBasePath === ADMIN_COURSES_PATH && Boolean(course) && !course?.departmentId;
  const {
    data: adminCourse,
    isLoading: isAdminCourseLoading,
    isError: isAdminCourseError,
  } = useAdminCourseDetail(slug, isSkillOsCourse);

  if (isCourseLoading || isDepartmentsLoading || (isSkillOsCourse && isAdminCourseLoading)) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <Skeleton className="h-8 w-48 rounded-xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (isCourseError || !course || (isSkillOsCourse && (isAdminCourseError || !adminCourse))) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <h3 className="text-base font-semibold text-foreground">Course not found</h3>
        <p className="mt-1 text-xs text-muted-foreground">The requested course could not be loaded for editing.</p>
        <Link href={coursesBasePath} className="mt-4">
          <Button variant="outline" size="sm">Back to Courses</Button>
        </Link>
      </div>
    );
  }

  if (isSkillOsCourse && adminCourse) {
    return (
      <SkillOsCourseForm
        key={adminCourse.courseId}
        mode="edit"
        slug={slug}
        initialCourse={adminCourse}
      />
    );
  }

  return (
    <EditCourseForm
      key={course.courseId || course.slug}
      slug={slug}
      course={course}
      departments={departments}
      isDepartmentsLoading={isDepartmentsLoading}
      metadata={metadata}
    />
  );
}

interface EditCourseFormProps {
  slug: string;
  course: InstituteCourseDetailDto;
  departments: DepartmentOptionDto[];
  isDepartmentsLoading: boolean;
  metadata?: CourseMetadataDto;
}

function EditCourseForm({
  slug,
  course,
  departments,
  isDepartmentsLoading,
  metadata,
}: EditCourseFormProps) {
  const coursesBasePath = useCoursesBasePath();
  const router = useRouter();
  const updateMutation = useUpdateInstituteCourse(slug);
  const isSkillOsCourse = !course.departmentId;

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

  // Form states directly initialized from course
  const [title, setTitle] = useState(course.title || "");
  const [courseCode, setCourseCode] = useState(course.courseCode || "");
  const [departmentId, setDepartmentId] = useState<string>(() => {
    if (course.departmentId) return String(course.departmentId);
    if (course.departmentName && departments.length > 0) {
      const found = departments.find(
        (d) => d.name.toLowerCase() === course.departmentName?.toLowerCase(),
      );
      if (found) return String(found.id);
    }
    return "";
  });
  const [batchId, setBatchId] = useState<string>(course.cohortId || "");
  const [semester, setSemester] = useState<string>(course.semester > 0 ? String(course.semester) : "");
  const [credits, setCredits] = useState<string>((course.credits ?? 0) > 0 ? String(course.credits) : "");
  const [subtitle, setSubtitle] = useState(course.subtitle || "");
  const [category, setCategory] = useState<string>(String(course.category ?? 1));
  const [difficulty, setDifficulty] = useState<string>(String(course.difficultyLevel ?? 2));
  const [durationWeeks, setDurationWeeks] = useState<string>((course.durationWeeks ?? 0) > 0 ? String(course.durationWeeks) : "");
  const [totalHours, setTotalHours] = useState<string>((course.totalHours ?? 0) > 0 ? String(course.totalHours) : "");
  const [thumbnailBlob, setThumbnailBlob] = useState<string>(course.thumbnailBlob ?? "");
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string>(
    course.thumbnailUrl ?? course.thumbnailBlob ?? "",
  );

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
    if (selectedBatch) {
      if (selectedBatch.semesters && selectedBatch.semesters.length > 0) {
        return [...new Set(selectedBatch.semesters)].sort((a, b) => a - b);
      }
      return selectedBatch.currentSemester ? [selectedBatch.currentSemester] : [];
    }
    return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  }, [selectedBatch]);

  const selectedDepartmentLabel = useMemo(() => {
    if (!departmentId) return "Select Programme";
    const found = departments.find((d) => String(d.id) === departmentId);
    return found ? found.name : "Select Programme";
  }, [departmentId, departments]);

  const selectedBatchLabel = useMemo(() => {
    if (!departmentId) return "Select a programme first";
    if (!batchId) return "All / Keep current semester";
    return selectedBatch ? `${selectedBatch.name} (${selectedBatch.code})` : "All / Keep current semester";
  }, [departmentId, batchId, selectedBatch]);

  const handleProgrammeChange = (val: string | null) => {
    setDepartmentId(val || "");
    setBatchId("");
    setSemester("");
  };

  const handleBatchChange = (val: string | null) => {
    const nextBatchId = val || "";
    setBatchId(nextBatchId);
    if (nextBatchId) {
      const batch = availableBatches.find((b) => b.id === nextBatchId);
      const batchSemesters =
        batch?.semesters && batch.semesters.length > 0
          ? [...new Set(batch.semesters)].sort((a, b) => a - b)
          : batch?.currentSemester
            ? [batch.currentSemester]
            : [];
      if (batchSemesters.length > 0 && !batchSemesters.includes(Number(semester))) {
        setSemester(String(batchSemesters[0]));
      } else if (batchSemesters.length === 0) {
        setSemester("");
      }
    }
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
      await updateMutation.mutateAsync({
        title: parsed.data.title,
        courseCode: parsed.data.courseCode.toUpperCase(),
        departmentId: isSkillOsCourse ? 0 : Number(departmentId),
        cohortId: isSkillOsCourse ? undefined : batchId || null,
        semester: isSkillOsCourse ? 0 : Number(semester),
        credits: isSkillOsCourse ? 0 : Number(credits),
        subtitle: subtitle.trim(),
        category: Number(category),
        difficultyLevel: Number(difficulty),
        durationWeeks: parsed.data.durationWeeks,
        totalHours: parsed.data.totalHours,
        thumbnailBlob: thumbnailBlob.trim() || thumbnailPreviewUrl.trim() || "",
        isSkillOsCourse,
      });

      toast.success("Course updated successfully!");
      router.push(coursesBasePath);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to update course"));
    }
  };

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
                Edit Course: {course.title}
              </h1>
              <Badge variant="secondary" className="font-semibold text-brand">
                {isSkillOsCourse ? "SkillOS Course" : "Academic Curriculum"}
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Modify course details, code, department mapping, academic rigor, and learning objectives.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link href={coursesBasePath}>
              <Button type="button" variant="outline" className="rounded-xl text-xs h-9.5 px-4">
                Cancel
              </Button>
            </Link>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={updateMutation.isPending}
              className="rounded-xl text-xs font-semibold bg-brand text-white hover:bg-brand/90 h-9.5 px-4 shadow-2xs gap-2"
            >
              {updateMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Save Changes
            </Button>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        {/* Section 1: Academic Identity & Programme Mapping */}
        <Card className="rounded-2xl border border-border p-6 shadow-2xs bg-card">
          <div className="flex items-center gap-2.5 pb-4 border-b border-border/80 mb-5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <GraduationCap className="size-4" />
            </div>
            <div className="flex flex-col">
              <h3 className="text-sm font-bold text-foreground">Academic Identity & Programme Mapping</h3>
              <p className="text-[11px] text-muted-foreground">Fundamental academic properties, course code, and credit allocation.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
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
                className={`h-10 w-full rounded-xl text-sm font-medium bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs ${errors.title ? "border-destructive focus-visible:ring-destructive/30" : ""}`}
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

            {!isSkillOsCourse && (
              <>
                {/* Programme */}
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

                {/* Batch / Cohort */}
                <div className="md:col-span-6 flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold text-foreground">
                    Batch / Cohort
                  </Label>
                  <Select
                    value={batchId}
                    onValueChange={handleBatchChange}
                    disabled={!departmentId}
                  >
                    <SelectTrigger className="h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs">
                      <SelectValue placeholder="All / Keep current semester">{selectedBatchLabel}</SelectValue>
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
                </div>

                {/* Semester */}
                <div className="md:col-span-6 flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold text-foreground">
                    Semester <span className="text-rose-500">*</span>
                  </Label>
                  <Select
                    value={semester}
                    onValueChange={(val) => setSemester(val || "")}
                  >
                    <SelectTrigger className={`h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs ${errors.semester ? "border-destructive" : ""}`}>
                      <SelectValue placeholder="Select Semester">
                        {semester ? `Semester ${semester}` : "Select Semester"}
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

                {/* Credits */}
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

            {isSkillOsCourse && (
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
            )}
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
                    const res = await api.instituteCourses.uploadMedia(file, { isPublic: true });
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

        {/* Bottom Actions */}
        <div className="flex items-center justify-end gap-3 pt-3">
          <Link href={coursesBasePath}>
            <Button type="button" variant="outline" className="rounded-xl text-xs h-10 px-5">
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            disabled={updateMutation.isPending}
            className="rounded-xl text-xs font-semibold bg-brand text-white hover:bg-brand/90 h-10 px-6 shadow-2xs gap-2"
          >
            {updateMutation.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Check className="size-4" />
            )}
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  );
}
