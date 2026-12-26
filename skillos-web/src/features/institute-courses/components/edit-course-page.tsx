"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  GraduationCap,
  Image as ImageIcon,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { Field } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FluidArrowRight } from "@/components/ui/fluid-arrow";
import { Input } from "@/components/ui/input";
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
import { ADMIN_COURSES_PATH, MENTOR_COURSES_PATH } from "@/lib/routes";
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
    (coursesBasePath === ADMIN_COURSES_PATH || coursesBasePath === MENTOR_COURSES_PATH) &&
    Boolean(course) &&
    !course?.departmentId;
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
        <Button nativeButton={false} render={<Link href={coursesBasePath} />} variant="outline" className="mt-4 h-10 rounded-full px-5 text-[15px] font-semibold">Back to Courses</Button>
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
    course.thumbnailUrl ?? "",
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
    const base = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    if (selectedBatch?.semesters && selectedBatch.semesters.length > 0) {
      return [...new Set([...selectedBatch.semesters, ...base])].sort((a, b) => a - b);
    }
    return base;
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

  const clearError = (field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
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
    const nextBatchId = val || "";
    setBatchId(nextBatchId);
    if (nextBatchId && !semester) {
      const batch = availableBatches.find((b) => b.id === nextBatchId);
      const defaultSem = batch?.currentSemester ?? batch?.semesters?.[0];
      if (defaultSem) {
        setSemester(String(defaultSem));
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
        thumbnailBlob: thumbnailBlob.trim(),
        isSkillOsCourse,
      });

      toast.success("Course updated successfully!");
      router.push(coursesBasePath);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to update course"));
    }
  };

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
                Edit Course: {course.title}
              </h1>
              <span className="mb-0.5 rounded-full border border-brand/20 bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
                {isSkillOsCourse ? "SkillOS Course" : "Academic Curriculum"}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Modify course details, code, department mapping, academic rigor, and learning objectives.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              nativeButton={false}
              render={<Link href={coursesBasePath} />}
              className="h-10 rounded-full px-5 text-[15px] font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={updateMutation.isPending}
              className="group h-10 gap-2 rounded-full bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover"
            >
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  Save Changes
                  <FluidArrowRight size={17} className="transition-transform duration-200 group-hover:translate-x-1" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        {/* Section 1: Academic Identity & Programme Mapping */}
        <Card className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="mb-5 flex items-center gap-3 border-b border-border/80 pb-4">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
              <GraduationCap className="size-4.5" />
            </div>
            <div className="flex flex-col">
              <h3 className="text-sm font-bold text-foreground">Academic Identity &amp; Programme Mapping</h3>
              <p className="text-xs text-muted-foreground">Fundamental academic properties, course code, and credit allocation.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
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

            {!isSkillOsCourse && (
              <>
                {/* Programme */}
                <Field
                  label="Programme"
                  htmlFor="course-programme"
                  required
                  error={errors.departmentId}
                  className="md:col-span-6"
                >
                  <Select value={departmentId} onValueChange={handleProgrammeChange} modal={false}>
                    <SelectTrigger
                      id="course-programme"
                      aria-invalid={Boolean(errors.departmentId)}
                      className="h-8 data-[size=default]:h-8 w-full rounded-md border-input bg-background px-2.5 py-1 text-base font-normal shadow-none md:text-sm"
                    >
                      <SelectValue placeholder="Select Programme">{selectedDepartmentLabel}</SelectValue>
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

                {/* Batch / Cohort */}
                <Field
                  label="Batch / Cohort"
                  htmlFor="course-batch"
                  optional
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
                      className="h-8 data-[size=default]:h-8 w-full rounded-md border-input bg-background px-2.5 py-1 text-base font-normal shadow-none md:text-sm"
                    >
                      <SelectValue placeholder="All / Keep current semester">{selectedBatchLabel}</SelectValue>
                    </SelectTrigger>
                    <SelectContent className="max-h-[200px]">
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
                </Field>

                {/* Semester */}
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
                    modal={false}
                  >
                    <SelectTrigger
                      id="course-semester"
                      aria-invalid={Boolean(errors.semester)}
                      className="h-8 data-[size=default]:h-8 w-full rounded-md border-input bg-background px-2.5 py-1 text-base font-normal shadow-none md:text-sm"
                    >
                      <SelectValue placeholder="Select Semester">
                        {semester ? `Semester ${semester}` : "Select Semester"}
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

                {/* Credits */}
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
              </>
            )}

            {isSkillOsCourse && (
              <Field
                label="Discipline Category"
                htmlFor="course-category"
                labelAction={<span className="text-xs leading-5 text-muted-foreground">Subject domain</span>}
                className="md:col-span-6"
              >
                <Select value={category} onValueChange={(val) => setCategory(val || "1")} modal={false}>
                  <SelectTrigger
                    id="course-category"
                    className="h-8 data-[size=default]:h-8 w-full rounded-md border-input bg-background px-2.5 py-1 text-base font-normal shadow-none md:text-sm"
                  >
                    <SelectValue placeholder="Select Category">
                      {categories.find((c) => String(c.id) === category)?.name ?? "Select Category"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="max-h-[200px]">
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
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
            <Field
              label={
                <span className="inline-flex items-center gap-1.5">
                  <ImageIcon className="size-3.5 text-muted-foreground" />
                  Course Banner Image
                </span>
              }
              htmlFor="course-banner"
              optional
              labelAction={
                <span className="text-xs leading-5 text-muted-foreground">
                  Displayed on course cards &amp; overview
                </span>
              }
              className="md:col-span-12"
            >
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
            </Field>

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

        {/* Bottom Actions */}
        <div className="flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            nativeButton={false}
            render={<Link href={coursesBasePath} />}
            className="h-10 rounded-full px-5 text-[15px] font-semibold"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={updateMutation.isPending}
            className="group h-10 gap-2 rounded-full bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover"
          >
            {updateMutation.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                Save Changes
                <FluidArrowRight size={17} className="transition-transform duration-200 group-hover:translate-x-1" />
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
