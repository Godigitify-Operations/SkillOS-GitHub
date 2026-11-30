"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  FileVideo,
  Folder,
  Link as LinkIcon,
  Loader2,
  PlayCircle,
  Trash2,
  Upload,
  UploadCloud,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Skeleton } from "@/components/ui/skeleton";
import { publicEnv } from "@/env.public";
import { INSTITUTE_COURSES_PATH } from "@/lib/routes";
import { toEmbedUrl } from "@/lib/video-embed";
import { getErrorMessage } from "@/services/errors";
import type {
  InstituteCourseDetailDto,
  ModuleLectureOptionDto,
} from "@/services/institute-courses-api";
import {
  useCourseContentManagerDetail,
  useCreateCourseLecture,
  useUpdateCourseLecture,
  useUploadMedia,
} from "../hooks/use-institute-courses";

function resolveMediaUrl(url: string | null | undefined): string {
  if (!url) return "";
  if (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("blob:") ||
    url.startsWith("data:")
  ) {
    return url;
  }
  const base = publicEnv.apiBaseUrl;
  return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
}

const lectureSchema = z.object({
  moduleId: z.string().min(1, "Please select a target module"),
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(300, "Max 300 characters"),
});

interface Props {
  slug: string;
  lectureId?: string;
}

export function AddLecturePage({ slug, lectureId }: Props) {
  const isEditing = Boolean(lectureId);
  const searchParams = useSearchParams();
  const initialModuleId = searchParams.get("moduleId") ?? "";

  const { data: courseDetail, isLoading, isError } = useCourseContentManagerDetail(slug);

  let initialLectureData: {
    lecture: ModuleLectureOptionDto;
    moduleId: string;
  } | null = null;

  if (courseDetail && isEditing && lectureId) {
    for (const mod of courseDetail.modules) {
      const lectures = mod.lectures ?? mod.lessons ?? [];
      const found = lectures.find((l) => (l.lectureId || l.lessonId) === lectureId);
      if (found) {
        initialLectureData = {
          lecture: found,
          moduleId: mod.moduleId,
        };
        break;
      }
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 p-6 lg:p-8 max-w-6xl mx-auto pb-16">
        <Skeleton className="h-8 w-48 rounded-xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !courseDetail || (isEditing && !initialLectureData)) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <h3 className="text-base font-semibold text-foreground">
          {isEditing ? "Lecture not found" : "Course not found"}
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {isEditing
            ? "The requested lecture could not be loaded."
            : "The course could not be loaded."}
        </p>
        <Link href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}`} className="mt-4">
          <Button variant="outline" size="sm">Back to Course</Button>
        </Link>
      </div>
    );
  }

  return (
    <LectureForm
      key={lectureId ?? "new-lecture"}
      slug={slug}
      lectureId={lectureId}
      courseDetail={courseDetail}
      initialModuleId={initialModuleId}
      initialLectureData={initialLectureData}
    />
  );
}

interface LectureFormProps {
  slug: string;
  lectureId?: string;
  courseDetail: InstituteCourseDetailDto;
  initialModuleId: string;
  initialLectureData?: {
    lecture: ModuleLectureOptionDto;
    moduleId: string;
  } | null;
}

function LectureForm({
  slug,
  lectureId,
  courseDetail,
  initialModuleId,
  initialLectureData,
}: LectureFormProps) {
  const isEditing = Boolean(lectureId && initialLectureData);
  const router = useRouter();

  const createLectureMutation = useCreateCourseLecture(slug);
  const updateLectureMutation = useUpdateCourseLecture(slug, lectureId ?? "");
  const uploadMediaMutation = useUploadMedia();

  // Form states
  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    initialLectureData?.moduleId || initialModuleId
  );
  const [title, setTitle] = useState<string>(initialLectureData?.lecture.title || "");
  const [lectureNumber, setLectureNumber] = useState<string>(
    initialLectureData?.lecture.lectureNumber || initialLectureData?.lecture.lessonNumber || ""
  );
  const [durationMinutes, setDurationMinutes] = useState<number>(() => {
    if (initialLectureData?.lecture.durationFormatted) {
      const match = initialLectureData.lecture.durationFormatted.match(/\d+/);
      if (match) return parseInt(match[0], 10);
    }
    return 30;
  });
  const [videoBlob, setVideoBlob] = useState<string>(initialLectureData?.lecture.videoBlob || "");
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isFreePreview, setIsFreePreview] = useState<boolean>(
    Boolean(initialLectureData?.lecture.isFreePreview)
  );

  // Replace video modal states
  const [isReplaceModalOpen, setIsReplaceModalOpen] = useState(false);
  const [replaceMode, setReplaceMode] = useState<"url" | "file">("url");
  const [replaceUrlInput, setReplaceUrlInput] = useState("");
  const replaceFileInputRef = useRef<HTMLInputElement>(null);

  const modules = useMemo(() => courseDetail.modules ?? [], [courseDetail]);

  const selectedModule = useMemo(() => {
    if (selectedModuleId) {
      return modules.find((m) => m.moduleId === selectedModuleId);
    }
    return modules[0] ?? null;
  }, [modules, selectedModuleId]);

  // Video resolution and preview helpers
  const resolvedVideoUrl = useMemo(() => resolveMediaUrl(videoBlob), [videoBlob]);
  const youtubeUrl = useMemo(() => (videoBlob ? toEmbedUrl(videoBlob) : null), [videoBlob]);
  const isDirectVideo = useMemo(
    () =>
      Boolean(resolvedVideoUrl) &&
      (resolvedVideoUrl.endsWith(".mp4") ||
        resolvedVideoUrl.endsWith(".webm") ||
        resolvedVideoUrl.endsWith(".mov") ||
        resolvedVideoUrl.includes("/uploads/courses/media/") ||
        resolvedVideoUrl.includes("/courses/media/")),
    [resolvedVideoUrl]
  );

  // Set default selected module if none
  const activeModuleId = selectedModuleId || selectedModule?.moduleId || "";

  // Auto-suggest lecture number when module changes
  const suggestedLectureNumber = useMemo(() => {
    if (!selectedModule) return "1.1";
    const modIdx = selectedModule.orderIndex ?? (modules.indexOf(selectedModule) + 1);
    const lectures = selectedModule.lectures ?? selectedModule.lessons ?? [];
    return `${modIdx}.${lectures.length + 1}`;
  }, [selectedModule, modules]);

  const handleFileUpload = async (file: File) => {
    try {
      setIsUploading(true);
      const res = await uploadMediaMutation.mutateAsync(file);
      const data = res.data;
      if (data?.url) {
        setVideoBlob(data.url);
        toast.success(`Uploaded ${file.name}`);
      }
    } catch (err: unknown) {
      toast.error(getErrorMessage(err) || "Failed to upload video file");
    } finally {
      setIsUploading(false);
    }
  };

  const handleOpenReplaceModal = () => {
    setReplaceUrlInput(videoBlob);
    setReplaceMode("url");
    setIsReplaceModalOpen(true);
  };

  const handleSaveReplaceUrl = () => {
    if (!replaceUrlInput.trim()) {
      toast.error("Please enter a valid video link or streaming URL");
      return;
    }
    setVideoBlob(replaceUrlInput.trim());
    setIsReplaceModalOpen(false);
    toast.success("Video URL updated");
  };

  const handleReplaceFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await handleFileUpload(file);
    setIsReplaceModalOpen(false);
    if (replaceFileInputRef.current) replaceFileInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsed = lectureSchema.safeParse({
      moduleId: activeModuleId,
      title,
    });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please complete all required fields");
      return;
    }

    try {
      if (isEditing) {
        await updateLectureMutation.mutateAsync({
          title: title.trim(),
          lectureNumber: lectureNumber.trim() || undefined,
          durationFormatted: `${durationMinutes} mins`,
          videoBlob: videoBlob.trim(),
          isFreePreview,
        });

        toast.success("Lecture updated successfully!");
        router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/lectures/${encodeURIComponent(lectureId!)}`);
      } else {
        const res = await createLectureMutation.mutateAsync({
          moduleId: activeModuleId,
          title: title.trim(),
          lectureNumber: lectureNumber.trim() || suggestedLectureNumber,
          durationFormatted: `${durationMinutes} mins`,
          videoBlob: videoBlob.trim() || null,
          isFreePreview,
        });

        toast.success("Lecture created successfully!");
        const newLectureId = res.data?.lectureId;
        if (newLectureId) {
          router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/lectures/${encodeURIComponent(newLectureId)}`);
        } else {
          router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}`);
        }
      }
    } catch (err: unknown) {
      toast.error(getErrorMessage(err) || (isEditing ? "Failed to update lecture" : "Failed to create lecture"));
    }
  };

  const backLink = isEditing
    ? `${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/lectures/${encodeURIComponent(lectureId!)}`
    : `${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}`;

  return (
    <div className="flex flex-col gap-6 p-6 lg:p-8 max-w-6xl mx-auto pb-16">
      {/* Top Header & Breadcrumb */}
      <div className="flex flex-col gap-3">
        <Link
          href={backLink}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors w-fit"
        >
          <ArrowLeft className="size-3.5" />
          <span>{isEditing ? "Back to Lecture Details" : "Back to Manage Course"}</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-brand">
              <Video className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-foreground">
                  {isEditing ? "Edit Lecture" : "Add New Lecture"}
                </h1>
                <Badge variant="outline" className="text-[11px] font-semibold text-brand border-brand/20 bg-brand/5">
                  {courseDetail?.courseCode ?? "Course"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isEditing
                  ? `Update lecture recording, title, duration, and preview settings in ${courseDetail?.title ?? "your course"}.`
                  : `Add a lecture recording or lesson to an existing module in ${courseDetail?.title ?? "your course"}.`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => router.push(backLink)}
              className="rounded-xl text-xs font-semibold h-9"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={createLectureMutation.isPending || updateLectureMutation.isPending || isUploading}
              onClick={handleSubmit}
              className="rounded-xl text-xs font-semibold h-9 bg-brand text-white shadow-2xs hover:bg-brand/90 gap-1.5"
            >
              {createLectureMutation.isPending || updateLectureMutation.isPending ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  {isEditing ? "Saving Changes..." : "Creating Lecture..."}
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-3.5" />
                  {isEditing ? "Save Changes" : "Create Lecture"}
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Main Form Body */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols) */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Card 1: Lecture Identification */}
          <Card className="rounded-2xl border border-border p-5 shadow-2xs flex flex-col gap-4">
            <div className="flex items-center gap-3 pb-3 border-b border-border/60">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <Folder className="size-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">Lecture Details</h3>
                <p className="text-[11px] text-muted-foreground">
                  Select target module and define lecture name.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Module Selection */}
              <div className="sm:col-span-2 flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  Target Curriculum Module <span className="text-destructive">*</span>
                </Label>
                <Select
                  disabled={isEditing}
                  value={activeModuleId}
                  onValueChange={(val) => {
                    if (val) setSelectedModuleId(val);
                  }}
                >
                  <SelectTrigger className="h-10 rounded-xl text-xs">
                    <SelectValue placeholder="Select target module">
                      {selectedModule?.title || "Choose a module"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {modules.map((m, idx) => (
                      <SelectItem key={m.moduleId || idx} value={m.moduleId || String(idx)}>
                        {m.title || `Module ${idx + 1}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Lecture Title */}
              <div className="sm:col-span-2 flex flex-col gap-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  Lecture Title <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Asymptotic Analysis & Big-O Notation"
                  className="h-10 rounded-xl text-xs font-medium"
                />
              </div>

              {/* Lecture Number */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold text-foreground">
                    Lecture Number
                  </Label>
                  <span className="text-[11px] text-muted-foreground">
                    Auto-formatted
                  </span>
                </div>
                <Input
                  value={lectureNumber}
                  onChange={(e) => setLectureNumber(e.target.value)}
                  placeholder={suggestedLectureNumber}
                  className="h-10 rounded-xl text-xs font-mono font-medium"
                />
              </div>

              {/* Duration Minutes */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Clock className="size-3.5 text-muted-foreground" />
                    Duration (Minutes)
                  </Label>
                  <span className="text-[11px] text-muted-foreground">
                    Approximate
                  </span>
                </div>
                <Input
                  type="number"
                  min={1}
                  max={600}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="h-10 rounded-xl text-xs font-medium"
                />
              </div>
            </div>
          </Card>

          {/* Card 2: Video Media & Streaming Setup */}
          <Card className="rounded-2xl border border-border p-5 shadow-2xs flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-border/60">
              <div className="flex items-center gap-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600">
                  <FileVideo className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">Video Stream & Media</h3>
                  <p className="text-[11px] text-muted-foreground">
                    Provide an external video URL (YouTube, Vimeo, HLS) or upload a local MP4 recording.
                  </p>
                </div>
              </div>
              {videoBlob && (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleOpenReplaceModal}
                    className="h-7 px-2 text-xs text-brand hover:text-brand hover:bg-brand-tint gap-1 font-medium"
                  >
                    <Edit3 className="size-3" />
                    Replace Video
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setVideoBlob("");
                    }}
                    className="h-7 px-2 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 gap-1 font-medium"
                  >
                    <Trash2 className="size-3" />
                    Remove Video
                  </Button>
                </div>
              )}
            </div>

            {/* Video Player Preview (matches LectureDetailPage) */}
            {videoBlob ? (
              <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-black shadow-inner flex items-center justify-center">
                {youtubeUrl ? (
                  <iframe
                    src={youtubeUrl}
                    title={title || "Lecture video preview"}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="absolute inset-0 size-full border-0"
                  />
                ) : isDirectVideo ? (
                  <video
                    key={resolvedVideoUrl}
                    controls
                    playsInline
                    preload="metadata"
                    className="size-full object-contain"
                    src={resolvedVideoUrl}
                  >
                    <source src={resolvedVideoUrl} type="video/mp4" />
                    Your browser does not support HTML5 video streaming.
                  </video>
                ) : (
                  <div className="p-6 bg-card flex flex-col items-center justify-center text-center gap-2 size-full">
                    <PlayCircle className="size-8 text-brand" />
                    <h4 className="text-xs font-semibold text-foreground">External Media Source</h4>
                    <p className="text-[11px] text-muted-foreground max-w-md truncate">
                      {videoBlob}
                    </p>
                    <a
                      href={resolvedVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline mt-1"
                    >
                      Open Media Stream <ExternalLink className="size-3" />
                    </a>
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Video Link Input */}
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs font-semibold text-foreground">
                    Video Stream URL (YouTube or Direct Link)
                  </Label>
                  <Input
                    value={videoBlob}
                    onChange={(e) => {
                      setVideoBlob(e.target.value);
                    }}
                    placeholder="https://www.youtube.com/watch?v=... or https://cdn.example.com/lecture.mp4"
                    className="h-10 rounded-xl text-xs font-mono"
                  />
                  <span className="text-[11px] text-muted-foreground">
                    Paste a YouTube URL or direct link. Alternatively, upload an MP4/WebM video below.
                  </span>
                </div>

                {/* Upload Area */}
                <div className="flex flex-col gap-2">
                  <Label className="text-xs font-semibold text-foreground">
                    Or Upload Video File
                  </Label>
                  <div className="relative border-2 border-dashed border-border/80 hover:border-brand/40 rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-2 bg-muted/10 transition-colors">
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,video/x-matroska"
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      disabled={isUploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(file);
                      }}
                    />
                    <div className="flex size-10 items-center justify-center rounded-full bg-brand/10 text-brand">
                      {isUploading ? (
                        <Loader2 className="size-5 animate-spin" />
                      ) : (
                        <UploadCloud className="size-5" />
                      )}
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-semibold text-foreground">
                        {isUploading ? "Uploading video recording..." : "Click or drag video file here"}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        MP4, WebM, or MOV up to 500 MB
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </Card>
        </div>

        {/* Right Column (1 Col): Settings */}
        <div className="flex flex-col gap-6">
          <Card className="rounded-2xl border border-border p-5 shadow-2xs flex flex-col gap-4">
            <h3 className="text-sm font-bold text-foreground border-b border-border/60 pb-3">
              Access & Visibility
            </h3>

            {/* Free Preview Toggle */}
            <div className="flex items-start justify-between gap-3 p-3 rounded-xl border border-border bg-muted/10">
              <div className="flex flex-col gap-0.5">
                <Label htmlFor="free-preview" className="text-xs font-semibold text-foreground cursor-pointer">
                  Free Preview
                </Label>
                <span className="text-[11px] text-muted-foreground">
                  Allow potential students to watch this lecture without enrollment.
                </span>
              </div>
              <Switch
                id="free-preview"
                checked={isFreePreview}
                onCheckedChange={setIsFreePreview}
              />
            </div>
          </Card>

          {/* Hidden submit button to support form submit on Enter key */}
          <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
        </div>
      </form>

      {/* Replace Lecture Video Dialog */}
      <Dialog open={isReplaceModalOpen} onOpenChange={setIsReplaceModalOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground">
              Replace Lecture Video
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Provide a new streaming URL (YouTube, Vimeo, direct MP4) or upload a media file.
            </DialogDescription>
          </DialogHeader>

          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-muted/40 rounded-xl border border-border/80">
            <button
              type="button"
              onClick={() => setReplaceMode("url")}
              className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                replaceMode === "url"
                  ? "bg-card text-foreground shadow-2xs border border-border"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <LinkIcon className="size-3.5" />
              Video URL / Embed
            </button>
            <button
              type="button"
              onClick={() => setReplaceMode("file")}
              className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                replaceMode === "file"
                  ? "bg-card text-foreground shadow-2xs border border-border"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Upload className="size-3.5" />
              Upload Video File
            </button>
          </div>

          <div className="space-y-4 py-2">
            {replaceMode === "url" ? (
              <div className="space-y-2">
                <Label htmlFor="replace-video-url" className="text-xs font-semibold text-foreground">
                  Video URL / Stream Link
                </Label>
                <Input
                  id="replace-video-url"
                  placeholder="https://www.youtube.com/watch?v=... or https://.../video.mp4"
                  value={replaceUrlInput}
                  onChange={(e) => setReplaceUrlInput(e.target.value)}
                  className="h-9 text-xs"
                />
                <p className="text-[11px] text-muted-foreground">
                  Supports YouTube, Vimeo, or direct cloud MP4 streaming links.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-foreground">
                  Upload MP4 / WebM File
                </Label>
                <div
                  onClick={() => replaceFileInputRef.current?.click()}
                  className="border-2 border-dashed border-border hover:border-brand/50 rounded-xl p-6 text-center cursor-pointer bg-muted/10 transition-colors flex flex-col items-center justify-center gap-2"
                >
                  <input
                    ref={replaceFileInputRef}
                    type="file"
                    accept="video/mp4,video/webm,video/ogg,video/quicktime"
                    className="hidden"
                    onChange={handleReplaceFileUpload}
                  />
                  {isUploading ? (
                    <>
                      <Loader2 className="size-6 text-brand animate-spin" />
                      <span className="text-xs font-medium text-foreground">Uploading video file...</span>
                      <span className="text-[11px] text-muted-foreground">Please wait while the media is being uploaded</span>
                    </>
                  ) : (
                    <>
                      <Upload className="size-6 text-brand" />
                      <span className="text-xs font-medium text-foreground">Click to browse or drop video file</span>
                      <span className="text-[11px] text-muted-foreground">Supported: MP4, WebM, MOV</span>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsReplaceModalOpen(false)}
              disabled={isUploading}
              className="text-xs h-9 rounded-xl"
            >
              Cancel
            </Button>
            {replaceMode === "url" && (
              <Button
                type="button"
                size="sm"
                onClick={handleSaveReplaceUrl}
                disabled={isUploading}
                className="text-xs h-9 rounded-xl bg-brand text-white hover:bg-brand/90"
              >
                Apply Video URL
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
