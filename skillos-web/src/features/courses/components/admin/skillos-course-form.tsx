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
import { getErrorMessage } from "@/services/errors";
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
    durationWeeks: z
      .number()
      .int("Duration must be a whole number")
      .min(1, "Duration must be between 1 and 104 weeks")
      .max(104, "Duration must be between 1 and 104 weeks"),
    totalHours: z
      .number()
      .int("Total hours must be a whole number")
      .min(1, "Total hours must be between 1 and 1000")
      .max(1000, "Total hours must be between 1 and 1000"),
    basePrice: z.number().min(0, "Base price cannot be negative"),
    discountedPrice: z.number().min(0, "Discounted price cannot be negative"),
  })
  .refine((d) => d.discountedPrice <= d.basePrice, {
    path: ["discountedPrice"],
    message: "Discounted price cannot exceed base price",
  });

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
  const { data: metadata } = useCourseMetadata();

  const createMutation = useCreateSkillOsCourse();
  const updateMutation = useUpdateSkillOsCourse(slug);
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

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
      { id: 6, name: "System Design" },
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

  const languages = useMemo(() => {
    if (metadata?.languages && metadata.languages.length > 0) {
      return metadata.languages;
    }
    return [
      { id: 1, name: "English" },
      { id: 2, name: "Hinglish" },
      { id: 3, name: "Hindi" },
    ];
  }, [metadata]);

  const instructors = useMemo(() => metadata?.instructors ?? [], [metadata]);

  // Basic & Catalog
  const [title, setTitle] = useState(initialCourse?.title ?? "");
  const [subtitle, setSubtitle] = useState(initialCourse?.subtitle ?? "");
  const [category, setCategory] = useState(String(initialCourse?.category ?? 1));
  const [difficulty, setDifficulty] = useState(String(initialCourse?.difficultyLevel ?? 2));
  const [language, setLanguage] = useState(String(initialCourse?.language ?? 1));
  const [badgeText, setBadgeText] = useState(initialCourse?.badgeText ?? "");
  const [durationWeeks, setDurationWeeks] = useState(
    initialCourse ? String(initialCourse.durationWeeks) : "",
  );
  const [totalHours, setTotalHours] = useState(
    initialCourse ? String(initialCourse.totalHours) : "",
  );
  const [isPublished, setIsPublished] = useState(initialCourse?.isPublished ?? true);
  const [initialModuleName, setInitialModuleName] = useState("");

  // Media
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

  // Pricing
  const [basePrice, setBasePrice] = useState(
    initialCourse ? String(initialCourse.basePrice) : "",
  );
  const [discountedPrice, setDiscountedPrice] = useState(
    initialCourse ? String(initialCourse.discountedPrice) : "",
  );
  const [discountExpiresAt, setDiscountExpiresAt] = useState<Date | undefined>(() => {
    if (!initialCourse?.discountExpiresAt) return undefined;
    const d = new Date(initialCourse.discountExpiresAt);
    return Number.isNaN(d.getTime()) ? undefined : d;
  });

  // Instructor
  const [instructorMode, setInstructorMode] = useState<"existing" | "new">("existing");
  const [instructorId, setInstructorId] = useState(initialCourse?.instructorId ?? "");
  const [newInstructorName, setNewInstructorName] = useState("");
  const [newInstructorTitle, setNewInstructorTitle] = useState("");
  const [newInstructorBio, setNewInstructorBio] = useState("");
  const [newInstructorAvatarBlob, setNewInstructorAvatarBlob] = useState("");
  const [newInstructorAvatarPreview, setNewInstructorAvatarPreview] = useState("");
  const [newInstructorExp, setNewInstructorExp] = useState("");
  const [newInstructorVerified, setNewInstructorVerified] = useState(true);

  const [errors, setErrors] = useState<Record<string, string>>({});

  const discountPct = useMemo(() => {
    const base = Number(basePrice) || 0;
    const disc = Number(discountedPrice) || 0;
    if (base <= 0 || disc >= base) return 0;
    return Math.round(((base - disc) / base) * 100);
  }, [basePrice, discountedPrice]);

  const uploadVideoFile = async (file: File) => {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsed = skillOsCourseSchema.safeParse({
      title,
      subtitle,
      durationWeeks: Number(durationWeeks) || 0,
      totalHours: Number(totalHours) || 0,
      basePrice: Number(basePrice) || 0,
      discountedPrice: Number(discountedPrice) || 0,
    });

    const nextErrors: Record<string, string> = {};
    if (!parsed.success) {
      parsed.error.issues.forEach((issue) => {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      });
    }

    if (instructorMode === "new") {
      if (!newInstructorName.trim()) nextErrors.newInstructorName = "Instructor name is required";
      if (!newInstructorTitle.trim()) nextErrors.newInstructorTitle = "Instructor title is required";
      if (!newInstructorBio.trim()) nextErrors.newInstructorBio = "Instructor bio is required";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error("Please resolve the highlighted form errors");
      return;
    }

    setErrors({});

    const commonPayload = {
      title: parsed.data!.title,
      subtitle: parsed.data!.subtitle,
      category: Number(category),
      difficultyLevel: Number(difficulty),
      language: Number(language),
      badgeText: badgeText.trim() || null,
      durationWeeks: parsed.data!.durationWeeks,
      totalHours: parsed.data!.totalHours,
      basePrice: parsed.data!.basePrice,
      discountedPrice: parsed.data!.discountedPrice,
      discountExpiresAt: discountExpiresAt ? discountExpiresAt.toISOString() : null,
      thumbnailBlob: thumbnailBlob.trim() || thumbnailPreviewUrl.trim() || null,
      previewVideoBlob: previewVideoBlob.trim() || null,
      previewVideoDuration: initialCourse?.previewVideoDuration ?? null,
      isPublished,
      relatedTopics: initialCourse?.relatedTopics ?? [],
      instructorId: instructorMode === "existing" && instructorId ? instructorId : null,
      newInstructor:
        instructorMode === "new"
          ? {
            name: newInstructorName.trim(),
            title: newInstructorTitle.trim(),
            bio: newInstructorBio.trim(),
            avatarBlob: newInstructorAvatarBlob.trim() || newInstructorAvatarPreview.trim() || null,
            isVerified: newInstructorVerified,
            experienceYears: newInstructorExp.trim(),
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
          initialModuleName: initialModuleName.trim() || null,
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
      toast.error(getErrorMessage(err, "Failed to save SkillOS course"));
    }
  };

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
              Configure all catalog, pricing, media, learning outcomes, projects, and instructor details shown on the public course detail page.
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
              <Switch id="publish-toggle" checked={isPublished} onCheckedChange={setIsPublished} />
              <Label htmlFor="publish-toggle" className="text-xs font-semibold cursor-pointer">
                {isPublished ? "Published" : "Draft"}
              </Label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-8 flex flex-col gap-1.5">
              <Label htmlFor="sk-title" className="text-xs font-semibold">
                Course Title <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="sk-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Full-Stack Generative AI Engineering"
                className="h-10 rounded-xl"
              />
              {errors.title && <span className="text-[11px] text-destructive">{errors.title}</span>}
            </div>

            <div className="md:col-span-4 flex flex-col gap-1.5">
              <Label htmlFor="sk-badge" className="text-xs font-semibold">
                Hero Badge Text (Optional)
              </Label>
              <Input
                id="sk-badge"
                value={badgeText}
                onChange={(e) => setBadgeText(e.target.value)}
                placeholder="e.g. Bestseller, Job Ready"
                className="h-10 rounded-xl"
              />
            </div>

            <div className="md:col-span-12 flex flex-col gap-1.5">
              <Label htmlFor="sk-subtitle" className="text-xs font-semibold">
                Course Subtitle / Summary <span className="text-rose-500">*</span>
              </Label>
              <Textarea
                id="sk-subtitle"
                rows={3}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Compelling overview shown below the title in the hero section..."
                className="rounded-xl"
              />
              {errors.subtitle && <span className="text-[11px] text-destructive">{errors.subtitle}</span>}
            </div>

            <div className="md:col-span-4 flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v || "1")}>
                <SelectTrigger className="h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs">
                  <SelectValue>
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

            <div className="md:col-span-4 flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">Difficulty Level</Label>
              <Select value={difficulty} onValueChange={(v) => setDifficulty(v || "2")}>
                <SelectTrigger className="h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs">
                  <SelectValue>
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

            <div className="md:col-span-4 flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">Language</Label>
              <Select value={language} onValueChange={(v) => setLanguage(v || "1")}>
                <SelectTrigger className="h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs">
                  <SelectValue>
                    {languages.find((l) => String(l.id) === language)?.name ?? "English"}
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
            </div>

            <div className="md:col-span-6 flex flex-col gap-1.5">
              <Label htmlFor="sk-weeks" className="text-xs font-semibold">
                Duration (Weeks) <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="sk-weeks"
                type="number"
                min={1}
                max={104}
                value={durationWeeks}
                onChange={(e) => setDurationWeeks(e.target.value)}
                placeholder="e.g. 12"
                className="h-10 rounded-xl"
              />
              {errors.durationWeeks && (
                <span className="text-[11px] text-destructive">{errors.durationWeeks}</span>
              )}
            </div>

            <div className="md:col-span-6 flex flex-col gap-1.5">
              <Label htmlFor="sk-hours" className="text-xs font-semibold">
                Total Hours <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="sk-hours"
                type="number"
                min={1}
                max={1000}
                value={totalHours}
                onChange={(e) => setTotalHours(e.target.value)}
                placeholder="e.g. 40"
                className="h-10 rounded-xl"
              />
              {errors.totalHours && (
                <span className="text-[11px] text-destructive">{errors.totalHours}</span>
              )}
            </div>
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
                className="hidden"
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
            <div className="md:col-span-4 flex flex-col gap-1.5">
              <Label htmlFor="sk-base-price" className="text-xs font-semibold">
                Base Price (INR)
              </Label>
              <Input
                id="sk-base-price"
                type="number"
                min={0}
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                placeholder="e.g. 0"
                className="h-10 rounded-xl"
              />
              {errors.basePrice && (
                <span className="text-[11px] text-destructive">{errors.basePrice}</span>
              )}
            </div>

            <div className="md:col-span-4 flex flex-col gap-1.5">
              <Label htmlFor="sk-disc-price" className="text-xs font-semibold">
                Discounted / Selling Price (INR)
              </Label>
              <Input
                id="sk-disc-price"
                type="number"
                min={0}
                value={discountedPrice}
                onChange={(e) => setDiscountedPrice(e.target.value)}
                placeholder="e.g. 0"
                className="h-10 rounded-xl"
              />
              {errors.discountedPrice && (
                <span className="text-[11px] text-destructive">{errors.discountedPrice}</span>
              )}
            </div>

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
                onClick={() => setInstructorMode("existing")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${instructorMode === "existing"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                  }`}
              >
                Existing
              </button>
              <button
                type="button"
                onClick={() => setInstructorMode("new")}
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
                <Label className="text-xs font-semibold">Select Instructor</Label>
                <Select value={instructorId} onValueChange={(v) => setInstructorId(v || "")}>
                  <SelectTrigger className="h-10 w-full rounded-xl text-sm font-normal bg-background border border-border/80 px-3 hover:bg-muted/10 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 transition-all shadow-2xs">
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
                <div className="sm:col-span-6 flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold">
                    Name <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    value={newInstructorName}
                    onChange={(e) => setNewInstructorName(e.target.value)}
                    placeholder="e.g. Dr. Aarav Sharma"
                    className="h-10 rounded-xl"
                  />
                  {errors.newInstructorName && (
                    <span className="text-[11px] text-destructive">{errors.newInstructorName}</span>
                  )}
                </div>
                <div className="sm:col-span-6 flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold">
                    Role / Title <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    value={newInstructorTitle}
                    onChange={(e) => setNewInstructorTitle(e.target.value)}
                    placeholder="e.g. Principal AI Architect"
                    className="h-10 rounded-xl"
                  />
                  {errors.newInstructorTitle && (
                    <span className="text-[11px] text-destructive">{errors.newInstructorTitle}</span>
                  )}
                </div>
                <div className="sm:col-span-12 flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold">
                    Bio <span className="text-rose-500">*</span>
                  </Label>
                  <Textarea
                    rows={3}
                    value={newInstructorBio}
                    onChange={(e) => setNewInstructorBio(e.target.value)}
                    placeholder="Instructor background and industry experience..."
                    className="rounded-xl resize-none"
                  />
                  {errors.newInstructorBio && (
                    <span className="text-[11px] text-destructive">{errors.newInstructorBio}</span>
                  )}
                </div>
                <div className="sm:col-span-5 flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold">Years Experience</Label>
                  <Input
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    value={newInstructorExp}
                    onChange={(e) => setNewInstructorExp(e.target.value.replace(/\D/g, ""))}
                    placeholder="e.g. 12"
                    className="h-10 rounded-xl"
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
                    <Switch
                      id="inst-verified"
                      checked={newInstructorVerified}
                      onCheckedChange={setNewInstructorVerified}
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
                  Creates the first module so you can immediately add lectures, labs, and assignments.
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sk-init-module" className="text-xs font-semibold">
                Initial Module Title
              </Label>
              <Input
                id="sk-init-module"
                value={initialModuleName}
                onChange={(e) => setInitialModuleName(e.target.value)}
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
