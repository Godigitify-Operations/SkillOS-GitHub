"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  BookOpen,
  Check,
  GraduationCap,
  Image as ImageIcon,
  IndianRupee,
  Layers,
  Loader2,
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

const skillOsCourseSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Course title must be at least 3 characters")
      .max(300, "Max 300 characters"),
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
    newInstructorBio: z.string().trim(),
    newInstructorExp: z.string(),
    newInstructorVerified: z.boolean(),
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
    }
  });

type SkillOsCourseFormValues = z.infer<typeof skillOsCourseSchema>;

const API_ERROR_FIELDS = [
  "title",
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
  const instructors = metadata?.instructors ?? [];

  const form = useForm<SkillOsCourseFormValues>({
    resolver: zodResolver(skillOsCourseSchema),
    defaultValues: {
      title: initialCourse?.title ?? "",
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
      newInstructorBio: "",
      newInstructorExp: "",
      newInstructorVerified: true,
    },
  });

  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = form;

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
          }
          : null,
      whatYouWillLearn: initialCourse?.whatYouWillLearn ?? [],
      targetAudience: initialCourse?.targetAudience ?? [],
      careerOutcomes: initialCourse?.careerOutcomes ?? [],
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
    <div className="flex flex-col gap-6 pb-12">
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
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                {mode === "create" ? "Create SkillOS Course" : "Edit SkillOS Course"}
              </h1>
              <Badge variant="secondary" className="font-semibold text-brand">
                SkillOS Catalog
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Configure catalog identity, media, pricing, and instructor details shown on the public course detail page.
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
              form="skillos-course-form"
              size="sm"
              disabled={isSubmitting}
              className="rounded-xl text-xs font-semibold h-9 bg-brand text-white shadow-2xs hover:bg-brand/90 gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Check className="size-3.5" />
                  {mode === "create" ? "Create & Open Curriculum" : "Save Changes"}
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      <form id="skillos-course-form" onSubmit={handleSubmit} className="flex flex-col gap-6">
        {/* Course Type Switcher (Create mode only when coming from shared Super Admin page) */}
        {mode === "create" && onSwitchToUniversity && (
          <Card className="rounded-2xl border border-border p-5 shadow-2xs bg-card">
            <Label className="text-xs font-semibold text-foreground mb-2.5 block">
              Course Type <span className="text-rose-500">*</span>
            </Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onSwitchToUniversity}
                className="flex items-center gap-3 rounded-xl border border-border bg-background p-3.5 text-left transition-all hover:bg-muted/30 cursor-pointer"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <GraduationCap className="size-4" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-foreground">University Course</span>
                  <span className="text-[11px] text-muted-foreground">
                    Mapped to a programme, semester &amp; credits
                  </span>
                </div>
              </button>
              <button
                type="button"
                className="flex items-center gap-3 rounded-xl border border-brand bg-brand/5 ring-2 ring-brand/20 p-3.5 text-left cursor-pointer"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand text-white">
                  <BookOpen className="size-4" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-foreground">SkillOS Course</span>
                  <span className="text-[11px] text-muted-foreground">
                    Published directly to the All Courses catalog
                  </span>
                </div>
              </button>
            </div>
          </Card>
        )}

        {/* Section 1: Hero & Catalog Identity */}
        <Card className="rounded-2xl border border-border p-6 shadow-2xs bg-card">
          <div className="flex items-center justify-between pb-4 border-b border-border/80 mb-5">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <BookOpen className="size-4" />
              </div>
              <div className="flex flex-col">
                <h3 className="text-sm font-bold text-foreground">Hero &amp; Catalog Identity</h3>
                <p className="text-[11px] text-muted-foreground">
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
              className="md:col-span-8 gap-1.5"
              labelClassName="text-xs font-semibold"
              errorClassName="text-[11px]"
            >
              <Input
                id="sk-title"
                {...register("title")}
                {...fieldAria("sk-title", errors.title?.message)}
                placeholder="e.g. Full-Stack Generative AI Engineering"
                className="h-10 rounded-xl"
              />
            </Field>

            <Field
              label="Hero Badge Text"
              htmlFor="sk-badge"
              optional
              error={errors.badgeText?.message}
              className="md:col-span-4 gap-1.5"
              labelClassName="text-xs font-semibold"
              errorClassName="text-[11px]"
            >
              <Input
                id="sk-badge"
                {...register("badgeText")}
                {...fieldAria("sk-badge", errors.badgeText?.message)}
                placeholder="e.g. Bestseller, Job Ready"
                className="h-10 rounded-xl"
              />
            </Field>

            <Field
              label="Course Subtitle / Summary"
              htmlFor="sk-subtitle"
              required
              error={errors.subtitle?.message}
              className="md:col-span-12 gap-1.5"
              labelClassName="text-xs font-semibold"
              errorClassName="text-[11px]"
            >
              <Textarea
                id="sk-subtitle"
                rows={3}
                {...register("subtitle")}
                {...fieldAria("sk-subtitle", errors.subtitle?.message)}
                placeholder="Compelling overview shown below the title in the hero section..."
                className="rounded-xl"
              />
            </Field>

            <div className="md:col-span-4 flex flex-col gap-1.5">
              <Label htmlFor="sk-category" className="text-xs font-semibold">Category</Label>
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) => field.onChange(v || "1")}
                    disabled={isMetadataLoading}
                  >
                    <SelectTrigger id="sk-category" className="h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs">
                      <SelectValue>
                        {isMetadataLoading
                          ? "Loading..."
                          : categories.find((c) => String(c.id) === field.value)?.name ?? "Select Category"}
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
                )}
              />
            </div>

            <div className="md:col-span-4 flex flex-col gap-1.5">
              <Label htmlFor="sk-difficulty" className="text-xs font-semibold">Difficulty Level</Label>
              <Controller
                control={control}
                name="difficulty"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) => field.onChange(v || "2")}
                    disabled={isMetadataLoading}
                  >
                    <SelectTrigger id="sk-difficulty" className="h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs">
                      <SelectValue>
                        {isMetadataLoading
                          ? "Loading..."
                          : difficulties.find((d) => String(d.id) === field.value)?.name ?? "Select Difficulty"}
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
                )}
              />
            </div>

            <div className="md:col-span-4 flex flex-col gap-1.5">
              <Label htmlFor="sk-language" className="text-xs font-semibold">Language</Label>
              <Controller
                control={control}
                name="language"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) => field.onChange(v || "1")}
                    disabled={isMetadataLoading}
                  >
                    <SelectTrigger id="sk-language" className="h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs">
                      <SelectValue>
                        {isMetadataLoading
                          ? "Loading..."
                          : languages.find((l) => String(l.id) === field.value)?.name ?? "Select Language"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {languages.map((l) => (
                        <SelectItem key={l.id} value={String(l.id)}>
                          {l.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <Field
              label="Duration (Weeks)"
              htmlFor="sk-weeks"
              required
              error={errors.durationWeeks?.message}
              className="md:col-span-6 gap-1.5"
              labelClassName="text-xs font-semibold"
              errorClassName="text-[11px]"
            >
              <Input
                id="sk-weeks"
                type="number"
                min={1}
                max={104}
                {...register("durationWeeks")}
                {...fieldAria("sk-weeks", errors.durationWeeks?.message)}
                placeholder="e.g. 12"
                className="h-10 rounded-xl"
              />
            </Field>

            <Field
              label="Total Hours"
              htmlFor="sk-hours"
              required
              error={errors.totalHours?.message}
              className="md:col-span-6 gap-1.5"
              labelClassName="text-xs font-semibold"
              errorClassName="text-[11px]"
            >
              <Input
                id="sk-hours"
                type="number"
                min={1}
                max={1000}
                {...register("totalHours")}
                {...fieldAria("sk-hours", errors.totalHours?.message)}
                placeholder="e.g. 40"
                className="h-10 rounded-xl"
              />
            </Field>
          </div>
        </Card>

        {/* Section 2: Media & Preview */}
        <Card className="rounded-2xl border border-border p-6 shadow-2xs bg-card">
          <div className="flex items-center gap-2.5 pb-4 border-b border-border/80 mb-5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <ImageIcon className="size-4" />
            </div>
            <div className="flex flex-col">
              <h3 className="text-sm font-bold text-foreground">Course Media &amp; Preview</h3>
              <p className="text-[11px] text-muted-foreground">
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
        <Card className="rounded-2xl border border-border p-6 shadow-2xs bg-card">
          <div className="flex items-center justify-between pb-4 border-b border-border/80 mb-5">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <IndianRupee className="size-4" />
              </div>
              <div className="flex flex-col">
                <h3 className="text-sm font-bold text-foreground">Pricing &amp; Limited-Time Offer</h3>
                <p className="text-[11px] text-muted-foreground">
                  Shown in the sticky enrollment card on the right sidebar.
                </p>
              </div>
            </div>
            {discountPct > 0 && (
              <Badge className="bg-emerald-500/15 text-emerald-700 border-emerald-500/30">
                {discountPct}% OFF
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <Field
              label="Base Price (INR)"
              htmlFor="sk-base-price"
              error={errors.basePrice?.message}
              className="md:col-span-4 gap-1.5"
              labelClassName="text-xs font-semibold"
              errorClassName="text-[11px]"
            >
              <Input
                id="sk-base-price"
                type="number"
                min={0}
                {...register("basePrice")}
                {...fieldAria("sk-base-price", errors.basePrice?.message)}
                placeholder="e.g. 0"
                className="h-10 rounded-xl"
              />
            </Field>

            <Field
              label="Discounted / Selling Price (INR)"
              htmlFor="sk-disc-price"
              error={errors.discountedPrice?.message}
              className="md:col-span-4 gap-1.5"
              labelClassName="text-xs font-semibold"
              errorClassName="text-[11px]"
            >
              <Input
                id="sk-disc-price"
                type="number"
                min={0}
                {...register("discountedPrice")}
                {...fieldAria("sk-disc-price", errors.discountedPrice?.message)}
                placeholder="e.g. 0"
                className="h-10 rounded-xl"
              />
            </Field>

            <div className="md:col-span-4 flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">
                Offer Expires At (Optional)
              </Label>
              <DatePicker
                date={discountExpiresAt}
                onDateChange={setDiscountExpiresAt}
                placeholder="Select expiry date"
                className="h-10 rounded-xl"
                clearable
                aria-label="Offer Expires At"
              />
            </div>
          </div>
        </Card>

        {/* Section 4: Instructor */}
        <Card className="rounded-2xl border border-border p-6 shadow-2xs bg-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border/80 mb-5">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <UserCheck className="size-4" />
              </div>
              <div className="flex flex-col">
                <h3 className="text-sm font-bold text-foreground">Instructor</h3>
                <p className="text-[11px] text-muted-foreground">
                  Select an existing instructor or create a new instructor profile for the sidebar card.
                </p>
              </div>
            </div>
            <div className="flex self-start sm:self-auto items-center gap-1 rounded-xl border border-border bg-muted/40 p-1">
              <button
                type="button"
                onClick={() => setValue("instructorMode", "existing")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${instructorMode === "existing"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                  }`}
              >
                Existing
              </button>
              <button
                type="button"
                onClick={() => setValue("instructorMode", "new")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${instructorMode === "new"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                  }`}
              >
                New Instructor
              </button>
            </div>
          </div>

          {instructorMode === "existing" ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-6 flex flex-col gap-1.5">
                <Label htmlFor="sk-instructor" className="text-xs font-semibold">Select Instructor</Label>
                <Select value={instructorId} onValueChange={(v) => setValue("instructorId", v || "")}>
                  <SelectTrigger id="sk-instructor" className="h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs">
                    <SelectValue placeholder="Default (SkillOS Faculty)">
                      {instructors.find((i) => i.id === instructorId)?.name ??
                        "Default (SkillOS Faculty)"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {instructors.map((inst) => (
                      <SelectItem key={inst.id} value={inst.id}>
                        {inst.name} — {inst.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {(() => {
                const selectedInst = instructors.find((i) => i.id === instructorId);
                return (
                  <div className="md:col-span-6 flex items-center gap-3 h-10 rounded-xl border border-border/70 bg-muted/20 px-3.5">
                    <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand/15 text-[11px] font-bold text-brand">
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
              <div className="lg:col-span-5 flex flex-col gap-1.5">
                <Label className="text-xs font-semibold">Avatar Image (1:1)</Label>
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
                  className="sm:col-span-6 gap-1.5"
                  labelClassName="text-xs font-semibold"
                  errorClassName="text-[11px]"
                >
                  <Input
                    id="sk-inst-name"
                    {...register("newInstructorName")}
                    {...fieldAria("sk-inst-name", errors.newInstructorName?.message)}
                    placeholder="e.g. Dr. Aarav Sharma"
                    className="h-10 rounded-xl"
                  />
                </Field>
                <Field
                  label="Role / Title"
                  htmlFor="sk-inst-title"
                  required
                  error={errors.newInstructorTitle?.message}
                  className="sm:col-span-6 gap-1.5"
                  labelClassName="text-xs font-semibold"
                  errorClassName="text-[11px]"
                >
                  <Input
                    id="sk-inst-title"
                    {...register("newInstructorTitle")}
                    {...fieldAria("sk-inst-title", errors.newInstructorTitle?.message)}
                    placeholder="e.g. Principal AI Architect"
                    className="h-10 rounded-xl"
                  />
                </Field>
                <Field
                  label="Bio"
                  htmlFor="sk-inst-bio"
                  required
                  error={errors.newInstructorBio?.message}
                  className="sm:col-span-12 gap-1.5"
                  labelClassName="text-xs font-semibold"
                  errorClassName="text-[11px]"
                >
                  <Textarea
                    id="sk-inst-bio"
                    rows={3}
                    {...register("newInstructorBio")}
                    {...fieldAria("sk-inst-bio", errors.newInstructorBio?.message)}
                    placeholder="Instructor background and industry experience..."
                    className="rounded-xl resize-none"
                  />
                </Field>
                <div className="sm:col-span-5 flex flex-col gap-1.5">
                  <Label htmlFor="sk-inst-exp" className="text-xs font-semibold">Years Experience</Label>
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
                        className="h-10 rounded-xl"
                      />
                    )}
                  />
                </div>
                <div className="sm:col-span-7 flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold invisible hidden sm:block">
                    Verification
                  </Label>
                  <label
                    htmlFor="inst-verified"
                    className="flex h-10 items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/20 px-3.5 cursor-pointer hover:bg-muted/35 transition-colors"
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

        {/* Section 9: Curriculum Initialization (Create mode only) */}
        {mode === "create" && (
          <Card className="rounded-2xl border border-border p-6 shadow-2xs bg-card">
            <div className="flex items-center gap-2.5 pb-4 border-b border-border/80 mb-5">
              <div className="flex size-8 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <Layers className="size-4" />
              </div>
              <div className="flex flex-col">
                <h3 className="text-sm font-bold text-foreground">Curriculum Initialization</h3>
                <p className="text-[11px] text-muted-foreground">
                  Optionally create the first module now so you can immediately add lectures, labs, and assignments.
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sk-init-module" className="text-xs font-semibold">
                Initial Module Title{" "}
                <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="sk-init-module"
                {...register("initialModuleName")}
                placeholder="Module 1: Course Overview & Introduction"
                className="h-10 rounded-xl"
              />
            </div>
          </Card>
        )}

        {/* Bottom Submit */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Link href={coursesBasePath}>
            <Button variant="outline" size="sm" className="rounded-xl text-xs font-semibold h-9 px-4">
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            size="sm"
            disabled={isSubmitting}
            className="rounded-xl text-xs font-semibold h-9 px-5 bg-brand text-white shadow-2xs hover:bg-brand/90 gap-1.5"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Check className="size-3.5" />
                {mode === "create" ? "Create SkillOS Course" : "Save Changes"}
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
