"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  BookOpen,
  Briefcase,
  GraduationCap,
  Image as ImageIcon,
  IndianRupee,
  Layers,
  Lightbulb,
  Loader2,
  Plus,
  Trash2,
  UploadCloud,
  UserCheck,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { api } from "@/api/client";
import { applyApiFieldErrors } from "@/components/form/api-field-errors";
import { Field, fieldAria } from "@/components/form/field";
import { ImageDropZone } from "@/components/shared/image-drop-zone";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-picker";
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
import { Textarea } from "@/components/ui/textarea";
import { useCourseMetadata } from "@/features/institute-courses/hooks/use-institute-courses";
import { useCoursesBasePath } from "@/features/institute-courses/hooks/use-courses-base-path";
import { resolveMediaUrl } from "@/features/institute-courses/lib/media-url";
import { getErrorMessage, isApiError } from "@/services/errors";
import type { AdminCourseDetailDto } from "@/services/courses-api";
import {
  useCreateSkillOsCourse,
  useUpdateSkillOsCourse,
} from "../../hooks/use-courses";

const highlightItemSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(200, "Max 200 characters"),
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .max(1000, "Max 1000 characters"),
  iconBlob: z.string().nullable().optional(),
});

const careerOutcomeItemSchema = z.object({
  roleTitle: z
    .string()
    .trim()
    .min(1, "Role title is required")
    .max(200, "Max 200 characters"),
  description: z.string().trim().max(500, "Max 500 characters"),
  averageSalary: z.string().trim().max(100, "Max 100 characters"),
});

const skillOsCourseSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Course title must be at least 3 characters")
      .max(300, "Max 300 characters"),
    courseCode: z.string().trim().max(50, "Max 50 characters"),
    subtitle: z
      .string()
      .trim()
      .min(10, "Subtitle / summary must be at least 10 characters")
      .max(1000, "Max 1000 characters"),
    badgeText: z.string().trim().max(100, "Max 100 characters"),
    category: z.string(),
    difficulty: z.string(),
    language: z.string(),
    durationWeeks: z
      .string()
      .trim()
      .refine((v) => {
        const n = Number(v);
        return v !== "" && Number.isInteger(n) && n >= 1 && n <= 104;
      }, "Duration must be between 1 and 104 weeks"),
    totalHours: z
      .string()
      .trim()
      .refine((v) => {
        const n = Number(v);
        return v !== "" && Number.isInteger(n) && n >= 1 && n <= 1000;
      }, "Total hours must be between 1 and 1000"),
    isPublished: z.boolean(),
    initialModuleName: z.string(),
    basePrice: z
      .string()
      .trim()
      .refine((v) => (v === "" ? 0 : Number(v)) >= 0, "Base price cannot be negative"),
    discountedPrice: z
      .string()
      .trim()
      .refine((v) => (v === "" ? 0 : Number(v)) >= 0, "Discounted price cannot be negative"),
    instructorMode: z.enum(["existing", "new"]),
    instructorId: z.string(),
    newInstructorName: z.string().trim(),
    newInstructorTitle: z.string().trim(),
    newInstructorEmail: z.string().trim(),
    newInstructorBio: z.string().trim(),
    newInstructorExp: z.string(),
    newInstructorVerified: z.boolean(),
    whatYouWillLearn: z.array(highlightItemSchema),
    careerOutcomes: z.array(careerOutcomeItemSchema),
  })
  .superRefine((d, ctx) => {
    const base = Number(d.basePrice) || 0;
    const disc = Number(d.discountedPrice) || 0;
    if (disc > base) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["discountedPrice"],
        message: "Discounted price cannot exceed base price",
      });
    }
    if (d.instructorMode === "new") {
      if (!d.newInstructorName) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["newInstructorName"],
          message: "Instructor name is required",
        });
      } else if (d.newInstructorName.length > 200) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["newInstructorName"],
          message: "Max 200 characters",
        });
      }
      if (!d.newInstructorTitle) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["newInstructorTitle"],
          message: "Instructor title is required",
        });
      } else if (d.newInstructorTitle.length > 200) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["newInstructorTitle"],
          message: "Max 200 characters",
        });
      }
      if (!d.newInstructorBio) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["newInstructorBio"],
          message: "Instructor bio is required",
        });
      } else if (d.newInstructorBio.length > 2000) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["newInstructorBio"],
          message: "Max 2000 characters",
        });
      }
      if (d.newInstructorEmail) {
        const emailCheck = z.string().email().max(255).safeParse(d.newInstructorEmail);
        if (!emailCheck.success) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["newInstructorEmail"],
            message: "Enter a valid email address",
          });
        }
      }
    }
  });

type SkillOsCourseFormValues = z.infer<typeof skillOsCourseSchema>;

const API_ERROR_FIELDS = [
  "title",
  "courseCode",
  "subtitle",
  "badgeText",
  "durationWeeks",
  "totalHours",
  "basePrice",
  "discountedPrice",
] as const;

const NESTED_API_ERROR_MAP = [
  ["newInstructor.name", "newInstructorName"],
  ["newInstructor.title", "newInstructorTitle"],
  ["newInstructor.email", "newInstructorEmail"],
  ["newInstructor.bio", "newInstructorBio"],
] as const;

const ALLOWED_VIDEO_EXTENSIONS = [".mp4", ".webm", ".mov"];
const ALLOWED_VIDEO_MIME_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);
// Matches CourseMediaHelper.MaxApiUploadBytes (100 MB)
const MAX_PREVIEW_VIDEO_BYTES = 100 * 1024 * 1024;

interface SkillOsCourseFormProps {
  mode: "create" | "edit";
  slug?: string;
  initialCourse?: AdminCourseDetailDto;
  onSwitchToUniversity?: () => void;
}

export function SkillOsCourseForm({
  mode,
  slug = "",
  initialCourse,
  onSwitchToUniversity,
}: SkillOsCourseFormProps) {
  const coursesBasePath = useCoursesBasePath();
  const router = useRouter();
  const { data: metadata, isLoading: isMetadataLoading } = useCourseMetadata();

  const createMutation = useCreateSkillOsCourse();
  const updateMutation = useUpdateSkillOsCourse(slug);
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const categories = metadata?.categories ?? [];
  const difficulties = metadata?.difficulties ?? [];
  const languages = metadata?.languages ?? [];
  const instructors = (() => {
    const base = metadata?.instructors ?? [];
    if (initialCourse?.instructor && !base.some((i) => i.id === initialCourse.instructor!.id)) {
      return [
        {
          id: initialCourse.instructor.id,
          name: initialCourse.instructor.name,
          title: initialCourse.instructor.title,
        },
        ...base,
      ];
    }
    return base;
  })();

  const form = useForm<SkillOsCourseFormValues>({
    resolver: zodResolver(skillOsCourseSchema),
    defaultValues: {
      title: initialCourse?.title ?? "",
      courseCode: initialCourse?.courseCode ?? "",
      subtitle: initialCourse?.subtitle ?? "",
      badgeText: initialCourse?.badgeText ?? "",
      category: String(initialCourse?.category ?? 1),
      difficulty: String(initialCourse?.difficultyLevel ?? 2),
      language: String(initialCourse?.language ?? 1),
      durationWeeks: initialCourse ? String(initialCourse.durationWeeks) : "",
      totalHours: initialCourse ? String(initialCourse.totalHours) : "",
      isPublished: initialCourse?.isPublished ?? true,
      initialModuleName: "",
      basePrice: initialCourse ? String(initialCourse.basePrice) : "",
      discountedPrice: initialCourse ? String(initialCourse.discountedPrice) : "",
      instructorMode: "existing",
      instructorId: initialCourse?.instructorId ?? "",
      newInstructorName: "",
      newInstructorTitle: "",
      newInstructorEmail: "",
      newInstructorBio: "",
      newInstructorExp: "",
      newInstructorVerified: true,
      whatYouWillLearn: (initialCourse?.whatYouWillLearn ?? []).map((h) => ({
        title: h.title ?? "",
        description: h.description ?? "",
        iconBlob: h.iconBlob ?? null,
      })),
      careerOutcomes: (initialCourse?.careerOutcomes ?? []).map((o) => ({
        roleTitle: o.roleTitle ?? "",
        description: o.description ?? "",
        averageSalary: o.averageSalary ?? "",
      })),
    },
  });

  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = form;

  const {
    fields: whatYouWillLearnFields,
    append: appendWhatYouWillLearn,
    remove: removeWhatYouWillLearn,
  } = useFieldArray({
    control,
    name: "whatYouWillLearn",
  });

  const {
    fields: careerOutcomeFields,
    append: appendCareerOutcome,
    remove: removeCareerOutcome,
  } = useFieldArray({
    control,
    name: "careerOutcomes",
  });

  const isPublished = useWatch({ control, name: "isPublished" });
  const basePrice = useWatch({ control, name: "basePrice" });
  const discountedPrice = useWatch({ control, name: "discountedPrice" });
  const instructorMode = useWatch({ control, name: "instructorMode" });
  const instructorId = useWatch({ control, name: "instructorId" });

  // Media & date picker (not part of text validation schema)
  const [thumbnailBlob, setThumbnailBlob] = useState(initialCourse?.thumbnailBlob ?? "");
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState(
    initialCourse?.thumbnailUrl ?? initialCourse?.thumbnailBlob ?? "",
  );
  const [previewVideoBlob, setPreviewVideoBlob] = useState(initialCourse?.previewVideoBlob ?? "");
  const [previewVideoUrl, setPreviewVideoUrl] = useState(
    initialCourse?.previewVideoUrl ??
    (initialCourse?.previewVideoBlob?.startsWith("http") ? initialCourse.previewVideoBlob : ""),
  );
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [isDraggingVideo, setIsDraggingVideo] = useState(false);
  const [discountExpiresAt, setDiscountExpiresAt] = useState<Date | undefined>(() => {
    if (!initialCourse?.discountExpiresAt) return undefined;
    const d = new Date(initialCourse.discountExpiresAt);
    return Number.isNaN(d.getTime()) ? undefined : d;
  });
  const [newInstructorAvatarBlob, setNewInstructorAvatarBlob] = useState("");
  const [newInstructorAvatarPreview, setNewInstructorAvatarPreview] = useState("");

  const discountPct = (() => {
    const base = Number(basePrice) || 0;
    const disc = Number(discountedPrice) || 0;
    if (base <= 0 || disc >= base) return 0;
    return Math.round(((base - disc) / base) * 100);
  })();

  const uploadVideoFile = async (file: File) => {
    const lowerName = file.name.toLowerCase();
    const hasAllowedExt = ALLOWED_VIDEO_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    const hasAllowedMime = !file.type || ALLOWED_VIDEO_MIME_TYPES.has(file.type);
    if (!hasAllowedExt || !hasAllowedMime) {
      toast.error("Please select an MP4, WebM, or MOV video file");
      return;
    }
    if (file.size > MAX_PREVIEW_VIDEO_BYTES) {
      toast.error("Preview video must be 100 MB or smaller");
      return;
    }

    setIsUploadingVideo(true);
    try {
      const res = await api.instituteCourses.uploadMedia(file, { isPublic: true });
      if (res.data?.blobKey) {
        setPreviewVideoBlob(res.data.blobKey);
        setPreviewVideoUrl(res.data.url ?? URL.createObjectURL(file));
        toast.success("Preview video uploaded");
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to upload preview video"));
    } finally {
      setIsUploadingVideo(false);
    }
  };

  const handleVideoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadVideoFile(file);
    e.target.value = "";
  };

  const onSubmit = async (values: SkillOsCourseFormValues) => {
    const commonPayload = {
      title: values.title,
      courseCode: values.courseCode.trim() ? values.courseCode.trim().toUpperCase() : null,
      subtitle: values.subtitle,
      category: Number(values.category),
      difficultyLevel: Number(values.difficulty),
      language: Number(values.language),
      badgeText: values.badgeText || null,
      durationWeeks: Number(values.durationWeeks),
      totalHours: Number(values.totalHours),
      basePrice: Number(values.basePrice) || 0,
      discountedPrice: Number(values.discountedPrice) || 0,
      discountExpiresAt: discountExpiresAt ? discountExpiresAt.toISOString() : null,
      thumbnailBlob: thumbnailBlob.trim() || thumbnailPreviewUrl.trim() || null,
      previewVideoBlob: previewVideoBlob.trim() || null,
      previewVideoDuration: initialCourse?.previewVideoDuration ?? null,
      isPublished: values.isPublished,
      relatedTopics: initialCourse?.relatedTopics ?? [],
      instructorId: values.instructorMode === "existing" && values.instructorId ? values.instructorId : null,
      newInstructor:
        values.instructorMode === "new"
          ? {
            name: values.newInstructorName,
            title: values.newInstructorTitle,
            bio: values.newInstructorBio,
            avatarBlob: newInstructorAvatarBlob.trim() || newInstructorAvatarPreview.trim() || null,
            isVerified: values.newInstructorVerified,
            experienceYears: values.newInstructorExp.trim(),
            totalCourses: "",
            totalLearners: "",
            email: values.newInstructorEmail.trim() || null,
          }
          : null,
      whatYouWillLearn: values.whatYouWillLearn.map((h) => ({
        title: h.title.trim(),
        description: h.description.trim(),
        iconBlob: h.iconBlob ?? null,
      })),
      targetAudience: initialCourse?.targetAudience ?? [],
      careerOutcomes: values.careerOutcomes.map((o) => ({
        roleTitle: o.roleTitle.trim(),
        description: o.description.trim() || null,
        averageSalary: o.averageSalary.trim() || null,
      })),
      projects: initialCourse?.projects ?? [],
    };

    try {
      if (mode === "create") {
        const res = await createMutation.mutateAsync({
          ...commonPayload,
          initialModuleName: values.initialModuleName.trim() || null,
        });
        toast.success("SkillOS course created successfully!");
        if (res.data?.slug) {
          router.push(`${coursesBasePath}/${encodeURIComponent(res.data.slug)}`);
        } else {
          router.push(coursesBasePath);
        }
      } else {
        await updateMutation.mutateAsync(commonPayload);
        toast.success("SkillOS course updated successfully!");
        router.push(`${coursesBasePath}/${encodeURIComponent(slug)}`);
      }
    } catch (err) {
      applyApiFieldErrors(err, form.setError, API_ERROR_FIELDS);
      if (isApiError(err)) {
        for (const [apiKey, formKey] of NESTED_API_ERROR_MAP) {
          const [first] = err.fieldErrors[apiKey] ?? [];
          if (first) form.setError(formKey, { message: first });
        }
      }
      toast.error(getErrorMessage(err, "Failed to save SkillOS course"));
    }
  };

  const handleSubmit = form.handleSubmit(onSubmit, () => {
    toast.error("Please resolve the highlighted form errors");
  });

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <Link
          href={mode === "edit" ? `${coursesBasePath}/${encodeURIComponent(slug)}` : coursesBasePath}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors w-fit"
        >
          <ArrowLeft className="size-3.5" />
          {mode === "edit" ? "Back to Course Workspace" : "Back to Courses"}
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/80 pb-5">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-end gap-2.5">
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                {mode === "create" ? "Create SkillOS Course" : "Edit SkillOS Course"}
              </h1>
              <span className="mb-0.5 rounded-full border border-brand/20 bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
                SkillOS Catalog
              </span>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Configure catalog identity, media, pricing, and instructor details shown on the public course detail page.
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
              form="skillos-course-form"
              disabled={isSubmitting}
              className="group h-10 gap-2 rounded-full bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  {mode === "create" ? "Create & Open Curriculum" : "Save Changes"}
                  <FluidArrowRight size={17} className="transition-transform duration-200 group-hover:translate-x-1" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      <form id="skillos-course-form" onSubmit={handleSubmit} className="flex flex-col gap-6">
        {/* Course Type Switcher (Create mode only when coming from shared Super Admin page) */}
        {mode === "create" && onSwitchToUniversity && (
          <Card className="rounded-2xl border border-border bg-card p-5 shadow-xs">
            <div className="mb-2.5 flex min-h-5 items-center">
              <Label className="leading-5">
                Course Type<span aria-hidden="true">*</span>
              </Label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onSwitchToUniversity}
                className="flex items-center gap-3 rounded-xl border border-border/70 bg-muted/25 p-3.5 text-left transition-all hover:bg-muted/40 cursor-pointer"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <GraduationCap className="size-4" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-foreground">University Course</span>
                  <span className="text-xs text-muted-foreground">
                    Mapped to a programme, semester &amp; credits
                  </span>
                </div>
              </button>
              <button
                type="button"
                className="flex items-center gap-3 rounded-xl border border-brand bg-brand-soft/40 ring-2 ring-brand/20 p-3.5 text-left cursor-pointer"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand text-white">
                  <BookOpen className="size-4" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-foreground">SkillOS Course</span>
                  <span className="text-xs text-muted-foreground">
                    Published directly to the All Courses catalog
                  </span>
                </div>
              </button>
            </div>
          </Card>
        )}

        {/* Section 1: Hero & Catalog Identity */}
        <Card className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="mb-5 flex items-center justify-between border-b border-border/80 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <BookOpen className="size-4.5" />
              </div>
              <div className="flex flex-col">
                <h3 className="text-sm font-bold text-foreground">Hero &amp; Catalog Identity</h3>
                <p className="text-xs text-muted-foreground">
                  Displayed in the course hero banner and catalog cards.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="publish-toggle"
                checked={isPublished}
                onCheckedChange={(checked) => setValue("isPublished", checked)}
              />
              <Label htmlFor="publish-toggle" className="text-xs font-semibold cursor-pointer">
                {isPublished ? "Published" : "Draft"}
              </Label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <Field
              label="Course Title"
              htmlFor="sk-title"
              required
              error={errors.title?.message}
              className="md:col-span-6"
            >
              <Input
                id="sk-title"
                {...register("title")}
                {...fieldAria("sk-title", errors.title?.message)}
                placeholder="e.g. Full-Stack Generative AI Engineering"
              />
            </Field>

            <Field
              label="Course Code"
              htmlFor="sk-course-code"
              optional
              error={errors.courseCode?.message}
              className="md:col-span-3"
            >
              <Input
                id="sk-course-code"
                {...register("courseCode")}
                {...fieldAria("sk-course-code", errors.courseCode?.message)}
                placeholder="e.g. SK-AI-101"
                className="uppercase"
              />
            </Field>

            <Field
              label="Hero Badge Text"
              htmlFor="sk-badge"
              optional
              error={errors.badgeText?.message}
              className="md:col-span-3"
            >
              <Input
                id="sk-badge"
                {...register("badgeText")}
                {...fieldAria("sk-badge", errors.badgeText?.message)}
                placeholder="e.g. Bestseller, Job Ready"
              />
            </Field>

            <Field
              label="Course Subtitle / Summary"
              htmlFor="sk-subtitle"
              required
              error={errors.subtitle?.message}
              className="md:col-span-12"
            >
              <Textarea
                id="sk-subtitle"
                rows={3}
                {...register("subtitle")}
                {...fieldAria("sk-subtitle", errors.subtitle?.message)}
                placeholder="Compelling overview shown below the title in the hero section..."
                className="rounded-md text-base md:text-sm"
              />
            </Field>

            <Field
              label="Category"
              htmlFor="sk-category"
              className="md:col-span-4"
            >
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) => field.onChange(v || "1")}
                    disabled={isMetadataLoading}
                    modal={false}
                  >
                    <SelectTrigger id="sk-category" className="h-8 data-[size=default]:h-8 w-full rounded-md border-input bg-background px-2.5 py-1 text-base font-normal shadow-none md:text-sm">
                      <SelectValue>
                        {isMetadataLoading
                          ? "Loading..."
                          : categories.find((c) => String(c.id) === field.value)?.name ?? "Select Category"}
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
                )}
              />
            </Field>

            <Field
              label="Difficulty Level"
              htmlFor="sk-difficulty"
              className="md:col-span-4"
            >
              <Controller
                control={control}
                name="difficulty"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) => field.onChange(v || "2")}
                    disabled={isMetadataLoading}
                    modal={false}
                  >
                    <SelectTrigger id="sk-difficulty" className="h-8 data-[size=default]:h-8 w-full rounded-md border-input bg-background px-2.5 py-1 text-base font-normal shadow-none md:text-sm">
                      <SelectValue>
                        {isMetadataLoading
                          ? "Loading..."
                          : difficulties.find((d) => String(d.id) === field.value)?.name ?? "Select Difficulty"}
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
                )}
              />
            </Field>

            <Field
              label="Language"
              htmlFor="sk-language"
              className="md:col-span-4"
            >
              <Controller
                control={control}
                name="language"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) => field.onChange(v || "1")}
                    disabled={isMetadataLoading}
                    modal={false}
                  >
                    <SelectTrigger id="sk-language" className="h-8 data-[size=default]:h-8 w-full rounded-md border-input bg-background px-2.5 py-1 text-base font-normal shadow-none md:text-sm">
                      <SelectValue>
                        {isMetadataLoading
                          ? "Loading..."
                          : languages.find((l) => String(l.id) === field.value)?.name ?? "Select Language"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="max-h-[200px]">
                      {languages.map((l) => (
                        <SelectItem key={l.id} value={String(l.id)}>
                          {l.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>

            <Field
              label="Duration (Weeks)"
              htmlFor="sk-weeks"
              required
              error={errors.durationWeeks?.message}
              className="md:col-span-6"
            >
              <Input
                id="sk-weeks"
                type="number"
                min={1}
                max={104}
                {...register("durationWeeks")}
                {...fieldAria("sk-weeks", errors.durationWeeks?.message)}
                placeholder="e.g. 12"
              />
            </Field>

            <Field
              label="Total Hours"
              htmlFor="sk-hours"
              required
              error={errors.totalHours?.message}
              className="md:col-span-6"
            >
              <Input
                id="sk-hours"
                type="number"
                min={1}
                max={1000}
                {...register("totalHours")}
                {...fieldAria("sk-hours", errors.totalHours?.message)}
                placeholder="e.g. 40"
              />
            </Field>
          </div>
        </Card>

        {/* Section 2: Media & Preview */}
        <Card className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="mb-5 flex items-center gap-3 border-b border-border/80 pb-4">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
              <ImageIcon className="size-4.5" />
            </div>
            <div className="flex flex-col">
              <h3 className="text-sm font-bold text-foreground">Course Media &amp; Preview</h3>
              <p className="text-xs text-muted-foreground">
                Hero thumbnail image and optional preview video shown on the course detail page.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-6 flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">Course Thumbnail (16:9)</Label>
              <ImageDropZone
                value={thumbnailPreviewUrl}
                ariaLabel="Course Thumbnail"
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

            <div className="md:col-span-6 flex flex-col gap-1.5">
              <Label htmlFor="sk-video-upload" className="text-xs font-semibold">
                Preview Video
              </Label>
              {previewVideoUrl ? (
                <div className="space-y-2">
                  <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-black">
                    <video
                      key={previewVideoUrl}
                      controls
                      playsInline
                      preload="metadata"
                      className="size-full object-contain"
                      src={resolveMediaUrl(previewVideoUrl)}
                    >
                      Your browser does not support HTML5 video playback.
                    </video>
                    <button
                      type="button"
                      aria-label="Remove preview video"
                      onClick={() => {
                        setPreviewVideoBlob("");
                        setPreviewVideoUrl("");
                      }}
                      className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors cursor-pointer"
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <label
                      htmlFor="sk-video-upload"
                      className={`inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-input bg-background px-3 text-sm font-medium text-primary shadow-2xs transition-colors hover:bg-accent ${isUploadingVideo ? "pointer-events-none opacity-50" : ""
                        }`}
                    >
                      {isUploadingVideo ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Video className="size-4" aria-hidden="true" />
                      )}
                      <span>{isUploadingVideo ? "Uploading…" : "Change Video"}</span>
                    </label>
                    <Button
                      type="button"
                      variant="destructive"
                      className="flex-1"
                      disabled={isUploadingVideo}
                      onClick={() => {
                        setPreviewVideoBlob("");
                        setPreviewVideoUrl("");
                      }}
                    >
                      <Trash2 aria-hidden="true" />
                      Remove
                    </Button>
                  </div>
                </div>
              ) : (
                <label
                  htmlFor="sk-video-upload"
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDraggingVideo(true);
                  }}
                  onDragLeave={() => setIsDraggingVideo(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setIsDraggingVideo(false);
                    const file = event.dataTransfer.files?.[0];
                    if (file) void uploadVideoFile(file);
                  }}
                  className={`flex min-h-36 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${isDraggingVideo
                    ? "border-primary bg-primary/5"
                    : "border-primary/40 bg-primary/[0.02] hover:bg-primary/5"
                    } ${isUploadingVideo ? "pointer-events-none opacity-60" : ""}`}
                >
                  <UploadCloud className="size-7 text-primary" aria-hidden="true" />
                  <span className="text-sm">
                    <span className="font-medium text-primary">
                      {isUploadingVideo ? "Uploading…" : "Click to upload"}
                    </span>
                    {!isUploadingVideo && " or drag and drop"}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    MP4, WebM, or MOV
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Recommended aspect ratio: 16:9
                  </span>
                </label>
              )}
              <input
                id="sk-video-upload"
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                className="sr-only"
                onChange={handleVideoFileChange}
                disabled={isUploadingVideo}
              />
            </div>
          </div>
        </Card>

        {/* Section 3: Pricing & Offer */}
        <Card className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="mb-5 flex items-center justify-between border-b border-border/80 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <IndianRupee className="size-4.5" />
              </div>
              <div className="flex flex-col">
                <h3 className="text-sm font-bold text-foreground">Pricing &amp; Limited-Time Offer</h3>
                <p className="text-xs text-muted-foreground">
                  Shown in the sticky enrollment card on the right sidebar.
                </p>
              </div>
            </div>
            {discountPct > 0 && (
              <Badge className="bg-status-success/15 text-status-success border-status-success/30">
                {discountPct}% OFF
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <Field
              label="Base Price (INR)"
              htmlFor="sk-base-price"
              error={errors.basePrice?.message}
              className="md:col-span-4"
            >
              <Input
                id="sk-base-price"
                type="number"
                min={0}
                {...register("basePrice")}
                {...fieldAria("sk-base-price", errors.basePrice?.message)}
                placeholder="e.g. 0"
              />
            </Field>

            <Field
              label="Discounted / Selling Price (INR)"
              htmlFor="sk-disc-price"
              error={errors.discountedPrice?.message}
              className="md:col-span-4"
            >
              <Input
                id="sk-disc-price"
                type="number"
                min={0}
                {...register("discountedPrice")}
                {...fieldAria("sk-disc-price", errors.discountedPrice?.message)}
                placeholder="e.g. 0"
              />
            </Field>

            <Field
              label="Offer Expires At"
              htmlFor="sk-discount-expires"
              optional
              className="md:col-span-4"
            >
              <DatePicker
                id="sk-discount-expires"
                date={discountExpiresAt}
                onDateChange={setDiscountExpiresAt}
                placeholder="Select expiry date"
                className="h-8 rounded-md"
                clearable
                aria-label="Offer Expires At"
              />
            </Field>
          </div>
        </Card>

        {/* Section 4: Instructor */}
        <Card className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/80 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <UserCheck className="size-4.5" />
              </div>
              <div className="flex flex-col">
                <h3 className="text-sm font-bold text-foreground">Instructor</h3>
                <p className="text-xs text-muted-foreground">
                  Select an existing instructor or create a new instructor profile for the sidebar card.
                </p>
              </div>
            </div>
            <div className="flex self-start sm:self-auto items-center gap-1 rounded-full border border-border bg-muted/40 p-1">
              <button
                type="button"
                onClick={() => setValue("instructorMode", "existing")}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${instructorMode === "existing"
                  ? "bg-brand text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
                  }`}
              >
                Existing
              </button>
              <button
                type="button"
                onClick={() => setValue("instructorMode", "new")}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${instructorMode === "new"
                  ? "bg-brand text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
                  }`}
              >
                New Instructor
              </button>
            </div>
          </div>

          {instructorMode === "existing" ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <Field
                label="Select Instructor"
                htmlFor="sk-instructor"
                className="md:col-span-6"
              >
                <Select value={instructorId} onValueChange={(v) => setValue("instructorId", v || "")} modal={false}>
                  <SelectTrigger id="sk-instructor" className="h-8 data-[size=default]:h-8 w-full rounded-md border-input bg-background px-2.5 py-1 text-base font-normal shadow-none md:text-sm">
                    <SelectValue placeholder="Default (SkillOS Faculty)">
                      {instructors.find((i) => i.id === instructorId)?.name ??
                        "Default (SkillOS Faculty)"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="max-h-[200px]">
                    {instructors.map((inst) => (
                      <SelectItem key={inst.id} value={inst.id}>
                        {inst.name} — {inst.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              {(() => {
                const selectedInst = instructors.find((i) => i.id === instructorId);
                return (
                  <div className="md:col-span-6 flex items-center gap-3 h-8 rounded-md border border-border/70 bg-muted/25 px-3">
                    <div className="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[10px] font-bold text-brand">
                      {(selectedInst?.name ?? "SF")
                        .split(" ")
                        .slice(0, 2)
                        .map((w) => w[0])
                        .join("")
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1 flex items-center gap-1.5 text-xs">
                      <span className="font-semibold text-foreground truncate">
                        {selectedInst?.name ?? "SkillOS Faculty"}
                      </span>
                      <span className="text-muted-foreground">·</span>
                      <span className="text-muted-foreground truncate">
                        {selectedInst?.title ?? "Default course instructor"}
                      </span>
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Avatar Upload */}
              <div className="lg:col-span-5 flex flex-col gap-2">
                <div className="flex min-h-5 items-center">
                  <Label className="leading-5">Avatar Image (1:1)</Label>
                </div>
                <ImageDropZone
                  value={newInstructorAvatarPreview}
                  ariaLabel="Instructor Avatar"
                  cropAspect={1}
                  previewSize="sm"
                  hint="Recommended size: 400 × 400 px (1:1)"
                  upload={async (file) => {
                    const res = await api.instituteCourses.uploadMedia(file, { isPublic: true });
                    if (!res.data?.url) throw new Error("Upload failed");
                    setNewInstructorAvatarBlob(res.data.blobKey);
                    setNewInstructorAvatarPreview(res.data.url);
                    return res.data.url;
                  }}
                  onChange={(url) => {
                    setNewInstructorAvatarPreview(url);
                    if (!url) setNewInstructorAvatarBlob("");
                  }}
                />
              </div>

              {/* Right: Profile Details */}
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-12 gap-4">
                <Field
                  label="Name"
                  htmlFor="sk-inst-name"
                  required
                  error={errors.newInstructorName?.message}
                  className="sm:col-span-6"
                >
                  <Input
                    id="sk-inst-name"
                    {...register("newInstructorName")}
                    {...fieldAria("sk-inst-name", errors.newInstructorName?.message)}
                    placeholder="e.g. Dr. Aarav Sharma"
                  />
                </Field>
                <Field
                  label="Role / Title"
                  htmlFor="sk-inst-title"
                  required
                  error={errors.newInstructorTitle?.message}
                  className="sm:col-span-6"
                >
                  <Input
                    id="sk-inst-title"
                    {...register("newInstructorTitle")}
                    {...fieldAria("sk-inst-title", errors.newInstructorTitle?.message)}
                    placeholder="e.g. Principal AI Architect"
                  />
                </Field>
                <Field
                  label="Mentor Email (Optional — sends SkillOS Mentor invite)"
                  htmlFor="sk-inst-email"
                  error={errors.newInstructorEmail?.message}
                  className="sm:col-span-12"
                >
                  <Input
                    id="sk-inst-email"
                    type="email"
                    {...register("newInstructorEmail")}
                    {...fieldAria("sk-inst-email", errors.newInstructorEmail?.message)}
                    placeholder="e.g. mentor@domain.com"
                  />
                </Field>
                <Field
                  label="Bio"
                  htmlFor="sk-inst-bio"
                  required
                  error={errors.newInstructorBio?.message}
                  className="sm:col-span-12"
                >
                  <Textarea
                    id="sk-inst-bio"
                    rows={3}
                    {...register("newInstructorBio")}
                    {...fieldAria("sk-inst-bio", errors.newInstructorBio?.message)}
                    placeholder="Instructor background and industry experience..."
                    className="rounded-md resize-none text-base md:text-sm"
                  />
                </Field>
                <Field
                  label="Years Experience"
                  htmlFor="sk-inst-exp"
                  className="sm:col-span-5"
                >
                  <Controller
                    control={control}
                    name="newInstructorExp"
                    render={({ field }) => (
                      <Input
                        id="sk-inst-exp"
                        type="number"
                        min={0}
                        step={1}
                        inputMode="numeric"
                        value={field.value}
                        onChange={(e) => field.onChange(e.target.value.replace(/\D/g, ""))}
                        placeholder="e.g. 12"
                      />
                    )}
                  />
                </Field>
                <div className="sm:col-span-7 flex flex-col gap-2">
                  <div className="hidden min-h-5 items-center sm:flex">
                    <Label className="leading-5 invisible">Verification</Label>
                  </div>
                  <label
                    htmlFor="inst-verified"
                    className="flex h-8 items-center justify-between gap-3 rounded-md border border-border/80 bg-muted/25 px-3 cursor-pointer hover:bg-muted/40 transition-colors"
                  >
                    <span className="text-xs font-semibold text-foreground">
                      Verified Instructor Badge
                    </span>
                    <Controller
                      control={control}
                      name="newInstructorVerified"
                      render={({ field }) => (
                        <Switch
                          id="inst-verified"
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      )}
                    />
                  </label>
                </div>
              </div>
            </div>
          )}
        </Card>

        {/* What You Will Learn (Overview Tab) */}
        <Card className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <Lightbulb className="size-4.5" />
              </div>
              <div className="flex flex-col">
                <h3 className="text-sm font-bold text-foreground">What You Will Learn</h3>
                <p className="text-xs text-muted-foreground">
                  Key learning takeaways displayed in the Overview tab on the public course page.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                appendWhatYouWillLearn({ title: "", description: "", iconBlob: null })
              }
              className="h-8 gap-1.5 rounded-full px-3.5 text-xs font-semibold"
            >
              <Plus className="size-3.5" />
              Add Highlight
            </Button>
          </div>

          {whatYouWillLearnFields.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/80 bg-muted/20 px-4 py-8 text-center">
              <p className="text-xs text-muted-foreground">
                No learning highlights added yet.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  appendWhatYouWillLearn({ title: "", description: "", iconBlob: null })
                }
                className="h-8 gap-1.5 rounded-full px-3.5 text-xs font-semibold"
              >
                <Plus className="size-3.5" />
                Add Highlight
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {whatYouWillLearnFields.map((fieldItem, idx) => (
                <div
                  key={fieldItem.id}
                  className="rounded-xl border border-border/80 bg-muted/15 p-4"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Highlight #{idx + 1}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeWhatYouWillLearn(idx)}
                      aria-label={`Remove learning highlight ${idx + 1}`}
                      className="size-7 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    <Field
                      label="Title"
                      htmlFor={`sk-wywl-title-${idx}`}
                      required
                      error={errors.whatYouWillLearn?.[idx]?.title?.message}
                    >
                      <Input
                        id={`sk-wywl-title-${idx}`}
                        {...register(`whatYouWillLearn.${idx}.title`)}
                        {...fieldAria(
                          `sk-wywl-title-${idx}`,
                          errors.whatYouWillLearn?.[idx]?.title?.message,
                        )}
                        placeholder="e.g. Build production REST APIs"
                      />
                    </Field>

                    <Field
                      label="Description"
                      htmlFor={`sk-wywl-desc-${idx}`}
                      required
                      error={errors.whatYouWillLearn?.[idx]?.description?.message}
                    >
                      <Textarea
                        id={`sk-wywl-desc-${idx}`}
                        rows={2}
                        {...register(`whatYouWillLearn.${idx}.description`)}
                        {...fieldAria(
                          `sk-wywl-desc-${idx}`,
                          errors.whatYouWillLearn?.[idx]?.description?.message,
                        )}
                        placeholder="Explain what learners will master..."
                        className="rounded-md resize-none text-base md:text-sm"
                      />
                    </Field>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Career Outcomes */}
        <Card className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <Briefcase className="size-4.5" />
              </div>
              <div className="flex flex-col">
                <h3 className="text-sm font-bold text-foreground">Career Outcomes</h3>
                <p className="text-xs text-muted-foreground">
                  Add target job roles, salary ranges, and career paths shown on the public course page.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                appendCareerOutcome({ roleTitle: "", description: "", averageSalary: "" })
              }
              className="h-8 gap-1.5 rounded-full px-3.5 text-xs font-semibold"
            >
              <Plus className="size-3.5" />
              Add Outcome
            </Button>
          </div>

          {careerOutcomeFields.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/80 bg-muted/20 px-4 py-8 text-center">
              <p className="text-xs text-muted-foreground">
                No career outcomes added yet.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  appendCareerOutcome({ roleTitle: "", description: "", averageSalary: "" })
                }
                className="h-8 gap-1.5 rounded-full px-3.5 text-xs font-semibold"
              >
                <Plus className="size-3.5" />
                Add Career Outcome
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {careerOutcomeFields.map((fieldItem, idx) => (
                <div
                  key={fieldItem.id}
                  className="rounded-xl border border-border/80 bg-muted/15 p-4"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Outcome #{idx + 1}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeCareerOutcome(idx)}
                      aria-label={`Remove career outcome ${idx + 1}`}
                      className="size-7 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                    <Field
                      label="Role Title"
                      htmlFor={`sk-co-role-${idx}`}
                      required
                      error={errors.careerOutcomes?.[idx]?.roleTitle?.message}
                      className="sm:col-span-7"
                    >
                      <Input
                        id={`sk-co-role-${idx}`}
                        {...register(`careerOutcomes.${idx}.roleTitle`)}
                        {...fieldAria(
                          `sk-co-role-${idx}`,
                          errors.careerOutcomes?.[idx]?.roleTitle?.message,
                        )}
                        placeholder="e.g. Full-Stack Software Engineer"
                      />
                    </Field>

                    <Field
                      label="Average Salary"
                      htmlFor={`sk-co-salary-${idx}`}
                      optional
                      error={errors.careerOutcomes?.[idx]?.averageSalary?.message}
                      className="sm:col-span-5"
                    >
                      <Input
                        id={`sk-co-salary-${idx}`}
                        {...register(`careerOutcomes.${idx}.averageSalary`)}
                        {...fieldAria(
                          `sk-co-salary-${idx}`,
                          errors.careerOutcomes?.[idx]?.averageSalary?.message,
                        )}
                        placeholder="e.g. ₹12–18 LPA"
                      />
                    </Field>

                    <Field
                      label="Description"
                      htmlFor={`sk-co-desc-${idx}`}
                      optional
                      error={errors.careerOutcomes?.[idx]?.description?.message}
                      className="sm:col-span-12"
                    >
                      <Textarea
                        id={`sk-co-desc-${idx}`}
                        rows={2}
                        {...register(`careerOutcomes.${idx}.description`)}
                        {...fieldAria(
                          `sk-co-desc-${idx}`,
                          errors.careerOutcomes?.[idx]?.description?.message,
                        )}
                        placeholder="Describe typical responsibilities or growth path for this role..."
                        className="rounded-md resize-none text-base md:text-sm"
                      />
                    </Field>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Section 9: Curriculum Initialization (Create mode only) */}
        {mode === "create" && (
          <Card className="rounded-2xl border border-border bg-card p-6 shadow-xs">
            <div className="mb-5 flex items-center gap-3 border-b border-border/80 pb-4">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <Layers className="size-4.5" />
              </div>
              <div className="flex flex-col">
                <h3 className="text-sm font-bold text-foreground">Curriculum Initialization</h3>
                <p className="text-xs text-muted-foreground">
                  Optionally create the first module now so you can immediately add lectures, labs, and assignments.
                </p>
              </div>
            </div>
            <Field
              label="Initial Module Title"
              htmlFor="sk-init-module"
              optional
            >
              <Input
                id="sk-init-module"
                {...register("initialModuleName")}
                placeholder="Module 1: Course Overview & Introduction"
              />
            </Field>
          </Card>
        )}

        {/* Bottom Submit */}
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
            disabled={isSubmitting}
            className="group h-10 gap-2 rounded-full bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                {mode === "create" ? "Create SkillOS Course" : "Save Changes"}
                <FluidArrowRight size={17} className="transition-transform duration-200 group-hover:translate-x-1" />
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
