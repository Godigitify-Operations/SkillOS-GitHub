"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Folder,
  Globe,
  Link as LinkIcon,
  Loader2,
  Pencil,
  PlayCircle,
  Plus,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import { toast } from "sonner";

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
import { Skeleton } from "@/components/ui/skeleton";
import { DeleteConfirmDialog } from "@/components/ui/confirm-dialog";
import { isValidVideoSource, resolveMediaUrl } from "../lib/media-url";
import {
  formatVideoDurationLabel,
  getVideoDurationSeconds,
  getVideoUrlDurationSeconds,
} from "../lib/video-duration";
import { useCoursesBasePath } from "../hooks/use-courses-base-path";
import { toEmbedUrl } from "@/lib/video-embed";
import {
  ALLOWED_LECTURE_VIDEO_EXTENSIONS,
  MAX_COURSE_MEDIA_SIZE_BYTES,
} from "@/services/institute-courses-api";
import {
  useCourseContentManagerDetail,
  useDeleteCourseAssignment,
  useDeleteCourseLab,
  useDeleteCourseLecture,
  useDeleteCourseResource,
  useUpdateCourseLecture,
  useUploadMedia,
} from "../hooks/use-institute-courses";
import { getErrorMessage } from "@/services/errors";

interface Props {
  slug: string;
  lectureId: string;
}

export function LectureDetailPage({ slug, lectureId }: Props) {
  const coursesBasePath = useCoursesBasePath();
  const { data: course, isLoading, isError } = useCourseContentManagerDetail(slug);

  // Find module, lecture, and sibling lectures
  const {
    currentModule,
    currentLecture,
    allLecturesInModule,
    nextLecture,
    prevLecture,
    lectureResources,
    lectureLabs,
    lectureAssignments,
  } = useMemo(() => {
    if (!course?.modules) {
      return {
        currentModule: null,
        currentLecture: null,
        allLecturesInModule: [],
        nextLecture: null,
        prevLecture: null,
        lectureResources: [],
        lectureLabs: [],
        lectureAssignments: [],
      };
    }

    let foundModule = null;
    let foundLecture = null;
    let foundIndex = -1;

    for (const mod of course.modules) {
      const lecs = mod.lectures?.length ? mod.lectures : mod.lessons ?? [];
      const idx = lecs.findIndex(
        (l) => String(l.lectureId) === lectureId || String(l.lessonId) === lectureId
      );
      if (idx !== -1) {
        foundModule = mod;
        foundLecture = lecs[idx];
        foundIndex = idx;
        break;
      }
    }

    const lecs = foundModule ? (foundModule.lectures?.length ? foundModule.lectures : foundModule.lessons ?? []) : [];
    const prev = foundIndex > 0 ? lecs[foundIndex - 1] : null;
    const next = foundIndex >= 0 && foundIndex < lecs.length - 1 ? lecs[foundIndex + 1] : null;
    const resolvedLectureId = foundLecture ? String(foundLecture.lectureId || foundLecture.lessonId) : lectureId;

    // Filter resources, labs, and assignments belonging to this lecture
    const res = foundModule?.resources?.filter(
      (r) => String(r.lectureId) === lectureId || String(r.lectureId) === resolvedLectureId
    ) ?? [];

    const labs = foundModule?.labs?.filter(
      (l) => Boolean(l.labId) && (String(l.lessonId) === lectureId || String(l.lessonId) === resolvedLectureId)
    ) ?? [];

    const assignments = foundModule?.assignments?.filter(
      (a) => String(a.lessonId) === lectureId || String(a.lessonId) === resolvedLectureId
    ) ?? [];

    return {
      currentModule: foundModule,
      currentLecture: foundLecture,
      allLecturesInModule: lecs,
      nextLecture: next,
      prevLecture: prev,
      lectureResources: res,
      lectureLabs: labs,
      lectureAssignments: assignments,
    };
  }, [course, lectureId]);

  const rawVideoBlob = currentLecture?.videoBlob;
  const resolvedVideoUrl = useMemo(() => resolveMediaUrl(rawVideoBlob), [rawVideoBlob]);
  const youtubeUrl = useMemo(() => (rawVideoBlob ? toEmbedUrl(rawVideoBlob) : null), [rawVideoBlob]);
  const isDirectVideo = useMemo(() => {
    if (!resolvedVideoUrl || youtubeUrl) return false;
    const cleanPath = resolvedVideoUrl.split("?")[0].split("#")[0].toLowerCase();
    return (
      cleanPath.endsWith(".mp4") ||
      cleanPath.endsWith(".webm") ||
      cleanPath.endsWith(".ogg") ||
      cleanPath.endsWith(".mov") ||
      cleanPath.endsWith(".mkv") ||
      resolvedVideoUrl.includes("/uploads/") ||
      resolvedVideoUrl.includes("blob.core.windows.net") ||
      resolvedVideoUrl.includes("commondatastorage.googleapis.com")
    );
  }, [resolvedVideoUrl, youtubeUrl]);

  const [isAttachModalOpen, setIsAttachModalOpen] = useState(false);
  const [attachMode, setAttachMode] = useState<"url" | "file">("url");
  const [videoUrlInput, setVideoUrlInput] = useState("");
  const debouncedVideoUrlInput = useDebouncedValue(videoUrlInput.trim(), 500);
  const [durationInput, setDurationInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    if (!isAttachModalOpen || attachMode !== "url" || !debouncedVideoUrlInput) return;
    let cancelled = false;

    void getVideoUrlDurationSeconds(debouncedVideoUrlInput).then((sec) => {
      if (!cancelled && sec !== null) {
        setDurationInput(formatVideoDurationLabel(sec));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isAttachModalOpen, attachMode, debouncedVideoUrlInput]);
  const [failedVideoUrl, setFailedVideoUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasVideoError = Boolean(resolvedVideoUrl) && failedVideoUrl === resolvedVideoUrl;

  const targetLectureId = currentLecture
    ? String(currentLecture.lectureId || currentLecture.lessonId || lectureId)
    : lectureId;

  const router = useRouter();
  const updateLectureMutation = useUpdateCourseLecture(slug, targetLectureId);
  const uploadMediaMutation = useUploadMedia();
  const deleteResourceMutation = useDeleteCourseResource(slug);
  const deleteLabMutation = useDeleteCourseLab(slug);
  const deleteAssignmentMutation = useDeleteCourseAssignment(slug);
  const deleteLectureMutation = useDeleteCourseLecture(slug);
  const [isRemoveVideoDialogOpen, setIsRemoveVideoDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "resource" | "lab" | "assignment" | "lecture";
    id: string;
    title: string;
  } | null>(null);

  const isDeletingItem =
    deleteResourceMutation.isPending ||
    deleteLabMutation.isPending ||
    deleteAssignmentMutation.isPending ||
    deleteLectureMutation.isPending;

  const handleConfirmDeleteItem = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === "resource") {
        await deleteResourceMutation.mutateAsync(deleteTarget.id);
        toast.success("Resource deleted successfully");
      } else if (deleteTarget.type === "lab") {
        await deleteLabMutation.mutateAsync(deleteTarget.id);
        toast.success("Lab deleted successfully");
      } else if (deleteTarget.type === "assignment") {
        await deleteAssignmentMutation.mutateAsync(deleteTarget.id);
        toast.success("Assignment deleted successfully");
      } else if (deleteTarget.type === "lecture") {
        await deleteLectureMutation.mutateAsync(deleteTarget.id);
        toast.success("Lecture deleted successfully");
        setDeleteTarget(null);
        router.push(`${coursesBasePath}/${encodeURIComponent(slug)}`);
        return;
      }
      setDeleteTarget(null);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, `Failed to delete ${deleteTarget.type}`));
    }
  };

  const handleOpenAttachModal = () => {
    setVideoUrlInput("");
    setDurationInput("");
    setAttachMode("url");
    setIsAttachModalOpen(true);
  };

  const handleSaveVideoUrl = async () => {
    const trimmedUrl = videoUrlInput.trim();
    if (!trimmedUrl || !isValidVideoSource(trimmedUrl)) {
      toast.error("Please enter a valid http(s) video link or streaming URL");
      return;
    }
    try {
      let resolvedDuration = durationInput.trim();
      if (!resolvedDuration) {
        const sec = await getVideoUrlDurationSeconds(trimmedUrl);
        if (sec !== null) {
          resolvedDuration = formatVideoDurationLabel(sec);
          setDurationInput(resolvedDuration);
        }
      }
      await updateLectureMutation.mutateAsync({
        videoBlob: trimmedUrl,
        durationFormatted: resolvedDuration || undefined,
      });
      toast.success("Lecture video saved to curriculum");
      setIsAttachModalOpen(false);
    } catch {
      toast.error("Failed to update lecture video");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_COURSE_MEDIA_SIZE_BYTES) {
      toast.error("Video file size exceeds the 100 MB limit.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    const ext = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;
    if (!ALLOWED_LECTURE_VIDEO_EXTENSIONS.includes(ext)) {
      toast.error(`Video format "${ext}" is not permitted. Please upload MP4, WebM, MOV, or MKV.`);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    try {
      setIsUploading(true);
      setUploadProgress(0);
      const [durationSec, res] = await Promise.all([
        getVideoDurationSeconds(file),
        uploadMediaMutation.mutateAsync({ file, onProgress: setUploadProgress }),
      ]);
      const uploadedUrl = res.data?.url;
      if (!uploadedUrl) {
        throw new Error("No URL returned from media upload");
      }
      const autoDuration = durationSec !== null ? formatVideoDurationLabel(durationSec) : null;
      if (autoDuration) {
        setDurationInput(autoDuration);
      }
      setVideoUrlInput(uploadedUrl);
      await updateLectureMutation.mutateAsync({
        videoBlob: uploadedUrl,
        durationFormatted: autoDuration ?? (durationInput.trim() || undefined),
      });
      toast.success("Video uploaded and saved to curriculum");
      setIsAttachModalOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to upload video file";
      toast.error(msg);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleConfirmRemoveVideo = async () => {
    try {
      await updateLectureMutation.mutateAsync({
        videoBlob: "",
        durationFormatted: "",
      });
      toast.success("Lecture video removed");
      setIsRemoveVideoDialogOpen(false);
    } catch {
      toast.error("Failed to remove lecture video");
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 pb-12">
        <Skeleton className="h-6 w-48 rounded-lg" />
        <Skeleton className="h-28 w-full rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Skeleton className="lg:col-span-8 h-96 rounded-2xl" />
          <Skeleton className="lg:col-span-4 h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError || !course || !currentLecture) {
    return (
      <div className="flex flex-col gap-6 pb-12">
        <Link
          href={`${coursesBasePath}/${encodeURIComponent(slug)}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors w-fit"
        >
          <ArrowLeft className="size-3.5" />
          Back to Curriculum
        </Link>
        <Card className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border-dashed">
          <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive mb-3">
            <Video className="size-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground">Lecture Not Found</h3>
          <p className="text-sm text-muted-foreground max-w-sm mt-1 mb-5">
            The requested lecture could not be found in this course curriculum. It may have been relocated or removed.
          </p>
          <Button nativeButton={false} render={<Link href={`${coursesBasePath}/${encodeURIComponent(slug)}`} />} variant="outline" className="h-9 rounded-xl px-4 text-sm font-medium">
            Return to Course
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* Top Breadcrumb & Quick Navigation */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link
            href={`${coursesBasePath}/${encodeURIComponent(slug)}`}
            className="inline-flex items-center gap-1.5 font-semibold hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            Curriculum
          </Link>
          <span>/</span>
          <Link
            href={`${coursesBasePath}/${encodeURIComponent(slug)}`}
            className="truncate max-w-[180px] sm:max-w-xs hover:text-foreground transition-colors"
          >
            {course.title}
          </Link>
          <span>/</span>
          <span className="text-foreground font-medium truncate max-w-[200px]">
            {currentModule?.title || "Module"}
          </span>
        </div>

        {/* Prev / Next controls */}
        <div className="flex flex-wrap items-center gap-2">
          {prevLecture ? (
            <Button
              nativeButton={false}
              render={<Link href={`${coursesBasePath}/${encodeURIComponent(slug)}/lectures/${encodeURIComponent(String(prevLecture.lectureId || prevLecture.lessonId || ""))}`} />}
              variant="outline" size="sm" className="h-8 gap-1 rounded-full px-3.5 text-xs font-semibold"
            >
                <ChevronLeft className="size-3.5" />
                Previous
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled className="h-8 gap-1 rounded-full px-3.5 text-xs font-semibold opacity-50">
              <ChevronLeft className="size-3.5" />
              Previous
            </Button>
          )}

          {nextLecture ? (
            <Button
              nativeButton={false}
              render={<Link href={`${coursesBasePath}/${encodeURIComponent(slug)}/lectures/${encodeURIComponent(String(nextLecture.lectureId || nextLecture.lessonId || ""))}`} />}
              variant="outline" size="sm" className="h-8 gap-1 rounded-full px-3.5 text-xs font-semibold"
            >
                Next
                <ChevronRight className="size-3.5" />
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled className="h-8 gap-1 rounded-full px-3.5 text-xs font-semibold opacity-50">
              Next
              <ChevronRight className="size-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Hero Header Card */}
      <Card className="rounded-2xl border border-border bg-card p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="mt-0.5 flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <Video className="size-6 text-brand" />
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="rounded-full border border-brand/20 bg-brand/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-brand">
                  Lecture {currentLecture.lectureNumber || currentLecture.lessonNumber || "1.1"}
                </span>
                {currentLecture.isFreePreview && (
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    Free Preview Available
                  </span>
                )}
                {currentModule && (
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Folder className="size-3 text-muted-foreground/70" />
                    {currentModule.title}
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                {currentLecture.title}
              </h1>
              {currentLecture.durationFormatted && (
                <div className="flex items-center gap-4 text-xs text-muted-foreground pt-0.5">
                  <span className="flex items-center gap-1.5">
                    <Clock className="size-3.5 text-brand" />
                    Duration: <strong className="font-medium text-foreground">{currentLecture.durationFormatted}</strong>
                  </span>
                  <span>•</span>
                  <span>Course: <strong className="font-medium text-foreground">{course.title}</strong></span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start md:self-center">
            <Button
              nativeButton={false}
              render={<Link href={`${coursesBasePath}/${encodeURIComponent(slug)}/lectures/${encodeURIComponent(targetLectureId)}/edit`} />}
                variant="outline"
                className="h-10 gap-2 rounded-full border-border px-5 text-[15px] font-semibold hover:border-brand/40 hover:bg-brand-soft hover:text-brand cursor-pointer"
            >
                <Pencil className="size-4" />
                Edit Lecture
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setDeleteTarget({
                  type: "lecture",
                  id: targetLectureId,
                  title: currentLecture.title,
                })
              }
              className="h-10 gap-2 rounded-full border-border px-5 text-[15px] font-semibold text-rose-600 hover:border-rose-300 hover:bg-rose-50 cursor-pointer"
            >
              <Trash2 className="size-4" />
              Delete Lecture
            </Button>
          </div>
        </div>
      </Card>

      {/* Main 2-Column Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Media Player & Attached Materials */}
        <div className="flex flex-col gap-6 lg:col-span-8">
          {/* Video Player Card */}
          <Card className="gap-0 overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
            <div className="border-b border-border/80 px-5 py-3.5 flex items-center justify-between bg-muted/20">
              <span className="text-base font-semibold text-foreground flex items-center gap-2">
                <PlayCircle className="size-4 text-brand" />
                Lecture Media Recording
              </span>
              {currentLecture.videoBlob && (
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleOpenAttachModal}
                    className="h-8 px-3 rounded-lg text-xs text-brand hover:text-brand hover:bg-brand-tint gap-1.5 font-medium"
                  >
                    <Edit3 className="size-3.5" />
                    Replace Video
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsRemoveVideoDialogOpen(true)}
                    disabled={updateLectureMutation.isPending}
                    className="h-8 px-3 rounded-lg text-xs text-destructive hover:text-destructive hover:bg-destructive/10 gap-1.5 font-medium"
                  >
                    <Trash2 className="size-3.5" />
                    Remove
                  </Button>
                </div>
              )}
            </div>

            <div className="p-5">
              {youtubeUrl ? (
                <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-black shadow-inner">
                  <iframe
                    src={youtubeUrl}
                    title={currentLecture.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="absolute inset-0 size-full border-0"
                  />
                </div>
              ) : isDirectVideo && !hasVideoError ? (
                <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-black shadow-inner flex items-center justify-center">
                  <video
                    key={resolvedVideoUrl}
                    controls
                    playsInline
                    preload="metadata"
                    className="size-full object-contain"
                    src={resolvedVideoUrl}
                    onError={() => setFailedVideoUrl(resolvedVideoUrl)}
                  >
                    Your browser does not support HTML5 video streaming.
                  </video>
                </div>
              ) : isDirectVideo && hasVideoError ? (
                <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 flex flex-col items-center justify-center text-center gap-2 py-10">
                  <Video className="size-9 text-destructive" />
                  <h4 className="text-base font-semibold text-foreground">Unable to load video</h4>
                  <p className="text-sm text-muted-foreground max-w-md">
                    The video could not be streamed. The media link may have expired, lack read permissions, or use an unsupported codec.
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setFailedVideoUrl(null)}
                      className="h-8 rounded-lg px-3 text-xs font-semibold"
                    >
                      Retry
                    </Button>
                    <a
                      href={resolvedVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline px-2"
                    >
                      Open Media URL <ExternalLink className="size-3.5" />
                    </a>
                  </div>
                </div>
              ) : currentLecture.videoBlob ? (
                <div className="rounded-xl border border-border p-5 bg-muted/10 flex flex-col items-center justify-center text-center gap-2 py-10">
                  <PlayCircle className="size-10 text-brand" />
                  <h4 className="text-base font-semibold text-foreground">External Media Source</h4>
                  <p className="text-sm text-muted-foreground max-w-md">
                    This lecture is linked to an external streaming link or hosted asset.
                  </p>
                  <a
                    href={resolvedVideoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline mt-2"
                  >
                    Open Media Stream <ExternalLink className="size-3.5" />
                  </a>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-muted/25 p-8 text-center">
                  <div className="flex size-12 items-center justify-center rounded-full bg-brand-soft text-brand">
                    <Video className="size-5" />
                  </div>
                  <h4 className="text-base font-semibold text-foreground">No Video Uploaded Yet</h4>
                  <p className="text-sm text-muted-foreground max-w-sm">
                    No instructional video recording has been attached to this lecture yet. You can attach a video link or upload an instructional video file.
                  </p>
                  <Button
                    onClick={handleOpenAttachModal}
                    className="mt-1 h-10 gap-2 rounded-full bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand-hover cursor-pointer"
                  >
                    <Plus className="size-4" />
                    Attach Video to Lecture
                  </Button>
                </div>
              )}
            </div>
          </Card>

          {/* Lecture Resources & Study Materials */}
          <Card className="gap-0 rounded-2xl border border-border bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-border/80">
              <div className="flex items-center gap-2">
                <FileText className="size-4 text-brand" />
                <h3 className="text-base font-semibold text-foreground">Lecture Resources &amp; Downloads</h3>
                <Badge variant="secondary" className="text-xs px-2 py-0 font-medium">
                  {lectureResources.length}
                </Badge>
              </div>
            </div>

            {lectureResources.length === 0 ? (
              <div className="py-8 text-center flex flex-col items-center justify-center gap-3">
                <p className="text-sm text-muted-foreground max-w-md">
                  No learning resources, slide decks, or reference documents have been uploaded for this lecture yet.
                </p>
                <Link
                  href={`${coursesBasePath}/${encodeURIComponent(slug)}/resources/new?moduleId=${encodeURIComponent(currentModule?.moduleId || "")}&lectureId=${encodeURIComponent(String(currentLecture.lectureId || currentLecture.lessonId || ""))}`}
                >
                  <Button variant="outline" className="h-9 rounded-xl px-4 text-sm font-semibold">
                    Upload Lecture Slides or Notes
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="mt-2">
                <div className="divide-y divide-border/60">
                  {lectureResources.map((res, rIdx) => {
                    const typeLower = (res.type || "").toLowerCase();
                    const isLink = typeLower.includes("link") || typeLower.includes("external");
                    const isPdf = res.title.toLowerCase().endsWith(".pdf") || res.url.toLowerCase().endsWith(".pdf");

                    return (
                      <div
                        key={res.id || rIdx}
                        className="flex items-center justify-between py-3 hover:bg-muted/20 px-2 rounded-xl transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${isLink ? "bg-emerald-50 text-emerald-600" : "bg-brand/10 text-brand"}`}>
                            {isLink ? <Globe className="size-4" /> : <FileText className="size-4" />}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-sm font-semibold text-foreground truncate">{res.title}</span>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <span>{res.type || (isPdf ? "PDF Document" : "Attachment")}</span>
                              {res.fileSizeBytes && (
                                <>
                                  <span>•</span>
                                  <span>{(res.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={resolveMediaUrl(isLink ? res.url : (res.downloadUrl || res.url))}
                            target={isLink ? "_blank" : undefined}
                            rel={isLink ? "noopener noreferrer" : undefined}
                            download={!isLink ? (res.title || true) : undefined}
                            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:border-brand/40 hover:bg-brand-soft hover:text-brand"
                          >
                            {isLink ? <ExternalLink className="size-3.5" /> : <Download className="size-3.5" />}
                            {isLink ? "Open Link" : "Download"}
                          </a>
                          {res.id && (
                            <>
                              <Link
                                href={`${coursesBasePath}/${encodeURIComponent(slug)}/resources/${encodeURIComponent(res.id)}/edit`}
                                aria-label={`Replace ${res.title}`}
                                className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-brand hover:text-brand"
                                title="Edit / Replace Resource"
                              >
                                <Pencil className="size-3.5" />
                              </Link>
                              <button
                                type="button"
                                disabled={isDeletingItem}
                                onClick={() => setDeleteTarget({ type: "resource", id: res.id, title: res.title })}
                                aria-label={`Delete ${res.title}`}
                                className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive cursor-pointer disabled:opacity-50"
                                title="Delete Resource"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-3 mt-2 border-t border-border/60 flex justify-end">
                  <Link
                    href={`${coursesBasePath}/${encodeURIComponent(slug)}/resources/new?moduleId=${encodeURIComponent(currentModule?.moduleId || "")}&lectureId=${encodeURIComponent(String(currentLecture.lectureId || currentLecture.lessonId || ""))}`}
                  >
                    <Button variant="outline" className="h-9 gap-1.5 rounded-full border-brand/25 bg-brand-soft px-4 text-xs font-semibold text-brand hover:bg-brand/15">
                      <Plus className="size-3.5" />
                      Add Another Resource
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </Card>

          {/* Lecture Labs */}
          <Card className="gap-0 rounded-2xl border border-border bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-border/80">
              <div className="flex items-center gap-2">
                <Code2 className="size-4 text-brand" />
                <h3 className="text-base font-semibold text-foreground">Lecture Labs</h3>
                <Badge variant="secondary" className="text-xs px-2 py-0 font-medium">
                  {lectureLabs.length}
                </Badge>
              </div>
              <Link
                href={`${coursesBasePath}/${encodeURIComponent(slug)}/labs/new?moduleId=${encodeURIComponent(currentModule?.moduleId || "")}&lectureId=${encodeURIComponent(String(currentLecture.lectureId || currentLecture.lessonId || ""))}`}
              >
                <Button variant="outline" size="sm" className="h-8 gap-1.5 rounded-full border-brand/25 bg-brand-soft px-3 text-xs font-semibold text-brand hover:bg-brand/15">
                  <Plus className="size-3.5" />
                  Add Lab
                </Button>
              </Link>
            </div>

            {lectureLabs.length === 0 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">
                No labs attached to this lecture yet.
              </div>
            ) : (
              <div className="mt-3 flex flex-col gap-2">
                {lectureLabs.map((lab, idx) => {
                  const targetLabId = lab.labId || "";
                  const labUrl = `${coursesBasePath}/${encodeURIComponent(slug)}/labs/${encodeURIComponent(targetLabId)}`;

                  return (
                    <div
                      key={targetLabId || idx}
                      className="flex items-center justify-between rounded-xl border border-border/70 p-3 hover:border-brand/50 hover:bg-brand-tint/15 transition-colors"
                    >
                      <Link href={labUrl} className="flex flex-1 items-center gap-3 min-w-0 pr-2">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                          <Code2 className="size-4" />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-brand">{lab.labNumber}</span>
                            <span className="text-sm font-semibold text-foreground truncate">{lab.title}</span>
                          </div>
                          <span className="text-xs text-muted-foreground mt-0.5">
                            {lab.points} Points • {lab.type}
                          </span>
                        </div>
                      </Link>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Link
                          href={`${labUrl}/edit`}
                          aria-label={`Edit or replace ${lab.title}`}
                          className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-brand hover:text-brand"
                          title="Edit / Replace Lab"
                        >
                          <Pencil className="size-3.5" />
                        </Link>
                        {targetLabId && (
                          <button
                            type="button"
                            disabled={isDeletingItem}
                            onClick={() => setDeleteTarget({ type: "lab", id: targetLabId, title: lab.title })}
                            aria-label={`Delete ${lab.title}`}
                            className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive cursor-pointer disabled:opacity-50"
                            title="Delete Lab"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                        <Link
                          href={labUrl}
                          className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:text-brand"
                          title="View Lab"
                        >
                          <ChevronRight className="size-4" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Lecture Assignments */}
          <Card className="gap-0 rounded-2xl border border-border bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-border/80">
              <div className="flex items-center gap-2">
                <BookOpen className="size-4 text-amber-600" />
                <h3 className="text-base font-semibold text-foreground">Lecture Assignments</h3>
                <Badge variant="secondary" className="text-xs px-2 py-0 font-medium">
                  {lectureAssignments.length}
                </Badge>
              </div>
              <Link
                href={`${coursesBasePath}/${encodeURIComponent(slug)}/assignments/new?moduleId=${encodeURIComponent(currentModule?.moduleId || "")}&lectureId=${encodeURIComponent(String(currentLecture.lectureId || currentLecture.lessonId || ""))}`}
              >
                <Button variant="outline" size="sm" className="h-8 gap-1.5 rounded-full border-brand/25 bg-brand-soft px-3 text-xs font-semibold text-brand hover:bg-brand/15">
                  <Plus className="size-3.5" />
                  Add Assignment
                </Button>
              </Link>
            </div>

            {lectureAssignments.length === 0 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">
                No assignments attached to this lecture yet.
              </div>
            ) : (
              <div className="mt-3 flex flex-col gap-2">
                {lectureAssignments.map((assign, idx) => {
                  const assignmentUrl = `${coursesBasePath}/${encodeURIComponent(slug)}/assignments/${encodeURIComponent(assign.id)}`;

                  return (
                    <div
                      key={assign.id || idx}
                      className="flex items-center justify-between rounded-xl border border-border/70 p-3 hover:border-amber-400/60 hover:bg-amber-500/5 transition-colors"
                    >
                      <Link href={assignmentUrl} className="flex flex-1 items-center gap-3 min-w-0 pr-2">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
                          <FileText className="size-4" />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-amber-600">{assign.assignmentCode}</span>
                            <span className="text-sm font-semibold text-foreground truncate">{assign.title}</span>
                          </div>
                          <span className="text-xs text-muted-foreground mt-0.5">
                            {assign.totalPoints} Points {assign.dueDate ? `• Due ${assign.dueDate}` : ""}
                          </span>
                        </div>
                      </Link>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Link
                          href={`${assignmentUrl}/edit`}
                          aria-label={`Edit or replace ${assign.title}`}
                          className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-brand hover:text-brand"
                          title="Edit / Replace Assignment"
                        >
                          <Pencil className="size-3.5" />
                        </Link>
                        {assign.id && (
                          <button
                            type="button"
                            disabled={isDeletingItem}
                            onClick={() => setDeleteTarget({ type: "assignment", id: assign.id, title: assign.title })}
                            aria-label={`Delete ${assign.title}`}
                            className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive cursor-pointer disabled:opacity-50"
                            title="Delete Assignment"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                        <Link
                          href={assignmentUrl}
                          className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:text-brand"
                          title="View Assignment"
                        >
                          <ChevronRight className="size-4" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column (4 cols): Unit Curriculum Navigation & Unit Labs */}
        <div className="flex flex-col gap-6 lg:col-span-4">
          {/* Unit Lectures Checklist / Navigation Card */}
          <Card className="gap-0 rounded-2xl border border-border bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-border/80">
              <div className="flex flex-col">
                <span className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">
                  Curriculum Sequence
                </span>
                <h4 className="text-base font-semibold text-foreground">
                  {currentModule?.title || "Lectures in Unit"}
                </h4>
              </div>
              <Badge variant="outline" className="rounded-full text-xs font-mono font-semibold">
                {allLecturesInModule.length} {allLecturesInModule.length === 1 ? "Lecture" : "Lectures"}
              </Badge>
            </div>

            <div className="divide-y divide-border/60 mt-2">
              {allLecturesInModule.map((lec, lIdx) => {
                const isCurrent = String(lec.lectureId) === lectureId || String(lec.lessonId) === lectureId;
                const targetId = lec.lectureId || lec.lessonId;

                return (
                  <Link
                    key={targetId || lIdx}
                    href={`${coursesBasePath}/${encodeURIComponent(slug)}/lectures/${encodeURIComponent(String(targetId || ""))}`}
                    className={`flex items-center justify-between py-2.5 px-2.5 rounded-xl transition-all ${isCurrent
                        ? "bg-brand text-white font-semibold shadow-xs"
                        : "hover:bg-muted/40 text-muted-foreground hover:text-foreground"
                      }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`flex size-6 shrink-0 items-center justify-center rounded-md ${isCurrent ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"
                        }`}>
                        <Video className="size-3.5" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm truncate">
                          {lec.lectureNumber || `${lIdx + 1}`}. {lec.title}
                        </span>
                        {lec.durationFormatted && (
                          <span className={`text-xs ${isCurrent ? "text-white/80" : "text-muted-foreground"}`}>
                            {lec.durationFormatted}
                          </span>
                        )}
                      </div>
                    </div>

                    {isCurrent ? (
                      <CheckCircle2 className="size-4 text-white shrink-0" />
                    ) : (
                      <ChevronRight className="size-3.5 opacity-40 shrink-0" />
                    )}
                  </Link>
                );
              })}
            </div>
          </Card>

          {/* Unit Associated Labs */}
          {currentModule?.labs && currentModule.labs.length > 0 && (
            <Card className="gap-0 rounded-2xl border border-border bg-card p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-border/80">
                <div className="flex items-center gap-2">
                  <Code2 className="size-4 text-brand" />
                  <h4 className="text-base font-semibold text-foreground">Unit Practice Labs</h4>
                </div>
                <Badge variant="secondary" className="rounded-full text-xs font-mono font-semibold">
                  {currentModule.labs.length}
                </Badge>
              </div>

              <div className="flex flex-col gap-2.5 mt-3">
                {currentModule.labs.map((lab) => (
                  <Link
                    key={lab.labId}
                    href={`${coursesBasePath}/${encodeURIComponent(slug)}/labs/${encodeURIComponent(lab.labId || "")}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/25 p-3 transition-colors hover:border-brand/40 hover:bg-brand-soft/30"
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <span className="w-fit rounded-md bg-brand-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-brand">
                        {lab.labNumber}
                      </span>
                      <span className="text-sm font-semibold text-foreground truncate">{lab.title}</span>
                      <span className="text-xs text-muted-foreground">
                        {lab.points} Points • {lab.type}
                      </span>
                    </div>
                    <ChevronRight className="size-4 text-muted-foreground shrink-0" />
                  </Link>
                ))}
              </div>
            </Card>
          )}

          {/* Unit Associated Problem Sets / Assignments */}
          {currentModule?.assignments && currentModule.assignments.length > 0 && (
            <Card className="gap-0 rounded-2xl border border-border bg-card p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-border/80">
                <div className="flex items-center gap-2">
                  <BookOpen className="size-4 text-brand" />
                  <h4 className="text-base font-semibold text-foreground">Unit Assignments</h4>
                </div>
                <Badge variant="secondary" className="rounded-full text-xs font-mono font-semibold">
                  {currentModule.assignments.length}
                </Badge>
              </div>

              <div className="flex flex-col gap-2.5 mt-3">
                {currentModule.assignments.map((assign) => (
                  <Link
                    key={assign.id}
                    href={`${coursesBasePath}/${encodeURIComponent(slug)}/assignments/${encodeURIComponent(assign.id)}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/25 p-3 transition-colors hover:border-brand/40 hover:bg-brand-soft/30"
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <span className="w-fit rounded-md bg-brand-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-brand">
                        {assign.assignmentCode}
                      </span>
                      <span className="text-sm font-semibold text-foreground truncate">{assign.title}</span>
                      <span className="text-xs text-muted-foreground">
                        {assign.totalPoints} Points {assign.dueDate ? `• Due ${assign.dueDate}` : ""}
                      </span>
                    </div>
                    <ChevronRight className="size-4 text-muted-foreground shrink-0" />
                  </Link>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Attach / Update Lecture Video Dialog */}
      <Dialog open={isAttachModalOpen} onOpenChange={setIsAttachModalOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground">
              {currentLecture.videoBlob ? "Update Lecture Video" : "Attach Video to Lecture"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Provide a streaming URL (YouTube, Vimeo, direct MP4) or upload a media file directly to update this lecture in the curriculum.
            </DialogDescription>
          </DialogHeader>

          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-muted/40 rounded-xl border border-border/80">
            <button
              type="button"
              onClick={() => setAttachMode("url")}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-all ${attachMode === "url"
                  ? "bg-card text-foreground shadow-2xs border border-border"
                  : "text-muted-foreground hover:text-foreground"
                }`}
            >
              <LinkIcon className="size-3.5" />
              Video URL / Embed
            </button>
            <button
              type="button"
              onClick={() => setAttachMode("file")}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-all ${attachMode === "file"
                  ? "bg-card text-foreground shadow-2xs border border-border"
                  : "text-muted-foreground hover:text-foreground"
                }`}
            >
              <Upload className="size-3.5" />
              Upload Video File
            </button>
          </div>

          <div className="space-y-4 py-2">
            {attachMode === "url" ? (
              <div className="space-y-2">
                <Label htmlFor="video-url" className="text-sm font-medium text-foreground">
                  Video URL / Stream Link
                </Label>
                <Input
                  id="video-url"
                  placeholder="https://www.youtube.com/watch?v=... or https://.../video.mp4"
                  value={videoUrlInput}
                  onChange={(e) => setVideoUrlInput(e.target.value)}
                  className="h-10 rounded-xl text-sm"
                />
                <p className="text-xs text-muted-foreground">
                  Supports YouTube, Vimeo, or direct cloud MP4 streaming links.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground">
                  Upload MP4 / WebM File
                </Label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-border hover:border-brand/50 rounded-xl p-6 text-center cursor-pointer bg-muted/10 transition-colors flex flex-col items-center justify-center gap-2"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ALLOWED_LECTURE_VIDEO_EXTENSIONS.join(",")}
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                  {isUploading ? (
                    <>
                      <Loader2 className="size-6 text-brand animate-spin" />
                      <span className="text-sm font-medium text-foreground">Uploading video file... {uploadProgress}%</span>
                      <div className="w-48 h-1.5 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full bg-brand transition-all duration-150"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground">Please wait while the media is being uploaded</span>
                    </>
                  ) : (
                    <>
                      <Upload className="size-6 text-brand" />
                      <span className="text-sm font-medium text-foreground">Click to browse or drop video file</span>
                      <span className="text-xs text-muted-foreground">Supported: MP4, WebM, MOV</span>
                    </>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="video-duration" className="text-sm font-medium text-foreground">
                Duration (Optional)
              </Label>
              <Input
                id="video-duration"
                placeholder="e.g. 45 min, 1h 15m"
                value={durationInput}
                onChange={(e) => setDurationInput(e.target.value)}
                className="h-10 rounded-xl text-sm"
              />
            </div>
          </div>

          <DialogFooter className="gap-2.5">
            <Button
              variant="outline"
              onClick={() => setIsAttachModalOpen(false)}
              disabled={updateLectureMutation.isPending || isUploading}
              className="h-9 rounded-xl px-4 text-sm font-medium"
            >
              Cancel
            </Button>
            {attachMode === "url" && (
              <Button
                onClick={handleSaveVideoUrl}
                disabled={updateLectureMutation.isPending || isUploading}
                className="h-9 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-light"
              >
                {updateLectureMutation.isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin mr-1.5" />
                    Saving...
                  </>
                ) : (
                  "Save Video"
                )}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remove Video Confirmation Modal */}
      <DeleteConfirmDialog
        open={isRemoveVideoDialogOpen}
        onOpenChange={(open) => {
          if (!open && !updateLectureMutation.isPending) {
            setIsRemoveVideoDialogOpen(false);
          }
        }}
        title="Remove Video"
        description="Are you sure you want to remove the video from this lecture? This action cannot be undone."
        confirmText="Remove"
        onConfirm={handleConfirmRemoveVideo}
        loading={updateLectureMutation.isPending}
        closeOnConfirm={false}
      />

      {/* Delete Resource / Lab / Assignment Confirmation Modal */}
      <DeleteConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !isDeletingItem) {
            setDeleteTarget(null);
          }
        }}
        title={`Delete ${deleteTarget?.type === "lab" ? "Lab" : deleteTarget?.type === "assignment" ? "Assignment" : "Resource"}`}
        description={`Are you sure you want to delete "${deleteTarget?.title ?? ""}"? This action cannot be undone.`}
        confirmText="Delete"
        onConfirm={handleConfirmDeleteItem}
        loading={isDeletingItem}
        closeOnConfirm={false}
      />
    </div>
  );
}
