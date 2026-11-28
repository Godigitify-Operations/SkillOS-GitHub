"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Folder,
  Globe,
  Layers,
  Link as LinkIcon,
  Loader2,
  Pencil,
  PlayCircle,
  Plus,
  Share2,
  Sparkles,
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
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { DeleteConfirmDialog } from "@/components/ui/confirm-dialog";
import { publicEnv } from "@/env.public";
import { INSTITUTE_COURSES_PATH } from "@/lib/routes";
import {
  useCourseContentManagerDetail,
  useUpdateCourseLecture,
  useUploadMedia,
} from "../hooks/use-institute-courses";

interface Props {
  slug: string;
  lectureId: string;
}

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

function getYouTubeEmbedUrl(url: string): string | null {
  try {
    if (!url.includes("youtube.com") && !url.includes("youtu.be")) return null;
    const parsed = new URL(url);
    if (url.includes("youtu.be")) {
      const id = parsed.pathname.replace("/", "");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    const v = parsed.searchParams.get("v");
    if (v) return `https://www.youtube.com/embed/${v}`;
    if (parsed.pathname.startsWith("/embed/")) return url;
  } catch {
    return null;
  }
  return null;
}

export function LectureDetailPage({ slug, lectureId }: Props) {
  const { data: course, isLoading, isError } = useCourseContentManagerDetail(slug);

  // Find module, lecture, and sibling lectures
  const { currentModule, currentLecture, allLecturesInModule, nextLecture, prevLecture, lectureResources } = useMemo(() => {
    if (!course?.modules) {
      return {
        currentModule: null,
        currentLecture: null,
        allLecturesInModule: [],
        nextLecture: null,
        prevLecture: null,
        lectureResources: [],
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

    // Filter resources belonging to this lecture
    const res = foundModule?.resources?.filter(
      (r) => String(r.lectureId) === lectureId || (foundLecture && String(r.lectureId) === String(foundLecture.lectureId || foundLecture.lessonId))
    ) ?? [];

    return {
      currentModule: foundModule,
      currentLecture: foundLecture,
      allLecturesInModule: lecs,
      nextLecture: next,
      prevLecture: prev,
      lectureResources: res,
    };
  }, [course, lectureId]);

  const rawVideoBlob = currentLecture?.videoBlob;
  const resolvedVideoUrl = useMemo(() => resolveMediaUrl(rawVideoBlob), [rawVideoBlob]);
  const youtubeUrl = useMemo(() => (rawVideoBlob ? getYouTubeEmbedUrl(rawVideoBlob) : null), [rawVideoBlob]);
  const isDirectVideo =
    Boolean(resolvedVideoUrl) &&
    !youtubeUrl &&
    (resolvedVideoUrl.endsWith(".mp4") ||
      resolvedVideoUrl.endsWith(".webm") ||
      resolvedVideoUrl.endsWith(".ogg") ||
      resolvedVideoUrl.includes("/uploads/") ||
      resolvedVideoUrl.includes("blob.core.windows.net") ||
      resolvedVideoUrl.includes("commondatastorage.googleapis.com"));

  const [isAttachModalOpen, setIsAttachModalOpen] = useState(false);
  const [attachMode, setAttachMode] = useState<"url" | "file">("url");
  const [videoUrlInput, setVideoUrlInput] = useState("");
  const [durationInput, setDurationInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const targetLectureId = currentLecture
    ? String(currentLecture.lectureId || currentLecture.lessonId || lectureId)
    : lectureId;

  const updateLectureMutation = useUpdateCourseLecture(slug, targetLectureId);
  const uploadMediaMutation = useUploadMedia();
  const [isRemoveVideoDialogOpen, setIsRemoveVideoDialogOpen] = useState(false);

  const handleOpenAttachModal = () => {
    setVideoUrlInput(currentLecture?.videoBlob || "");
    setDurationInput(currentLecture?.durationFormatted || "");
    setAttachMode("url");
    setIsAttachModalOpen(true);
  };

  const handleSaveVideoUrl = async () => {
    if (!videoUrlInput.trim()) {
      toast.error("Please enter a valid video link or streaming URL");
      return;
    }
    try {
      await updateLectureMutation.mutateAsync({
        videoBlob: videoUrlInput.trim(),
        durationFormatted: durationInput.trim() || undefined,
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

    try {
      setIsUploading(true);
      const res = await uploadMediaMutation.mutateAsync(file);
      const uploadedUrl = res.data?.url;
      if (!uploadedUrl) {
        throw new Error("No URL returned from media upload");
      }
      setVideoUrlInput(uploadedUrl);
      await updateLectureMutation.mutateAsync({
        videoBlob: uploadedUrl,
        durationFormatted: durationInput.trim() || undefined,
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
        videoBlob: null,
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
          href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors w-fit"
        >
          <ArrowLeft className="size-3.5" />
          Back to Curriculum
        </Link>
        <Card className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border-dashed">
          <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive mb-3">
            <Video className="size-6" />
          </div>
          <h3 className="text-base font-bold text-foreground">Lecture Not Found</h3>
          <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-5">
            The requested lecture could not be found in this course curriculum. It may have been relocated or removed.
          </p>
          <Link href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}`}>
            <Button variant="outline" size="sm" className="rounded-xl text-xs font-semibold">
              Return to Course
            </Button>
          </Link>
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
            href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}`}
            className="inline-flex items-center gap-1.5 font-semibold hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            Curriculum
          </Link>
          <span>/</span>
          <span className="truncate max-w-[180px] sm:max-w-xs">{course.title}</span>
          <span>/</span>
          <span className="text-foreground font-medium truncate max-w-[200px]">
            {currentModule?.title || "Module"}
          </span>
        </div>

        {/* Prev / Next controls */}
        <div className="flex items-center gap-2">
          {prevLecture ? (
            <Link
              href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/lectures/${encodeURIComponent(String(prevLecture.lectureId || prevLecture.lessonId || ""))}`}
            >
              <Button variant="outline" size="sm" className="h-8 gap-1 rounded-xl text-xs font-medium">
                <ChevronLeft className="size-3.5" />
                Previous
              </Button>
            </Link>
          ) : (
            <Button variant="outline" size="sm" disabled className="h-8 gap-1 rounded-xl text-xs font-medium opacity-50">
              <ChevronLeft className="size-3.5" />
              Previous
            </Button>
          )}

          {nextLecture ? (
            <Link
              href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/lectures/${encodeURIComponent(String(nextLecture.lectureId || nextLecture.lessonId || ""))}`}
            >
              <Button variant="outline" size="sm" className="h-8 gap-1 rounded-xl text-xs font-medium">
                Next
                <ChevronRight className="size-3.5" />
              </Button>
            </Link>
          ) : (
            <Button variant="outline" size="sm" disabled className="h-8 gap-1 rounded-xl text-xs font-medium opacity-50">
              Next
              <ChevronRight className="size-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Hero Header Card */}
      <Card className="rounded-2xl border border-border p-6 shadow-2xs bg-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-brand mt-0.5">
              <Video className="size-6 text-brand" />
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="secondary" className="font-mono text-xs font-bold px-2.5 py-0.5 bg-brand-tint/60 text-brand border border-brand/20">
                  Lecture {currentLecture.lectureNumber || currentLecture.lessonNumber || "1.1"}
                </Badge>
                {currentLecture.isFreePreview && (
                  <Badge variant="outline" className="text-xs px-2 py-0 text-emerald-600 border-emerald-300 bg-emerald-50">
                    Free Preview Available
                  </Badge>
                )}
                {currentModule && (
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Folder className="size-3 text-muted-foreground/70" />
                    {currentModule.title}
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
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

          <div className="flex items-center gap-2.5 shrink-0 self-start md:self-center">
            <Link
              href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/lectures/${encodeURIComponent(targetLectureId)}/edit`}
            >
              <Button
                variant="outline"
                size="sm"
                className="h-9 gap-1.5 rounded-xl text-xs font-semibold border-border hover:border-brand hover:bg-brand-tint/30 hover:text-brand cursor-pointer shadow-2xs"
              >
                <Pencil className="size-3.5" />
                Edit Lecture
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* Main 2-Column Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Media Player & Attached Materials */}
        <div className="flex flex-col gap-6 lg:col-span-8">
          {/* Video Player Card */}
          <Card className="rounded-2xl border border-border overflow-hidden shadow-2xs bg-card">
            <div className="border-b border-border/80 px-5 py-3.5 flex items-center justify-between bg-muted/20">
              <span className="text-xs font-bold text-foreground flex items-center gap-2">
                <PlayCircle className="size-4 text-brand" />
                Lecture Media Recording
              </span>
              {currentLecture.videoBlob && (
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleOpenAttachModal}
                    className="h-7 px-2 text-xs text-brand hover:text-brand hover:bg-brand-tint gap-1 font-medium"
                  >
                    <Edit3 className="size-3" />
                    Replace Video
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsRemoveVideoDialogOpen(true)}
                    disabled={updateLectureMutation.isPending}
                    className="h-7 px-2 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 gap-1 font-medium"
                  >
                    <Trash2 className="size-3" />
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
              ) : isDirectVideo ? (
                <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-black shadow-inner flex items-center justify-center">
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
                </div>
              ) : currentLecture.videoBlob ? (
                <div className="rounded-xl border border-border p-5 bg-muted/10 flex flex-col items-center justify-center text-center gap-2 py-10">
                  <PlayCircle className="size-10 text-brand" />
                  <h4 className="text-sm font-semibold text-foreground">External Media Source</h4>
                  <p className="text-xs text-muted-foreground max-w-md">
                    This lecture is linked to an external streaming link or hosted asset.
                  </p>
                  <a
                    href={resolvedVideoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline mt-2"
                  >
                    Open Media Stream <ExternalLink className="size-3" />
                  </a>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border p-8 bg-muted/10 flex flex-col items-center justify-center text-center gap-2.5">
                  <div className="flex size-11 items-center justify-center rounded-full bg-brand/10 text-brand">
                    <Video className="size-5" />
                  </div>
                  <h4 className="text-sm font-semibold text-foreground">No Video Uploaded Yet</h4>
                  <p className="text-xs text-muted-foreground max-w-sm">
                    No instructional video recording has been attached to this lecture yet. You can attach a video link or upload an instructional video file.
                  </p>
                  <Button
                    onClick={handleOpenAttachModal}
                    size="sm"
                    className="mt-2 h-8 gap-1.5 rounded-xl bg-brand text-xs font-semibold text-white hover:bg-brand/90"
                  >
                    <Plus className="size-3.5" />
                    Attach Video to Lecture
                  </Button>
                </div>
              )}
            </div>
          </Card>

          {/* Lecture Resources & Study Materials */}
          <Card className="rounded-2xl border border-border p-5 shadow-2xs bg-card">
            <div className="flex items-center justify-between pb-3 border-b border-border/80">
              <div className="flex items-center gap-2">
                <FileText className="size-4 text-brand" />
                <h3 className="text-sm font-bold text-foreground">Lecture Resources & Downloads</h3>
                <Badge variant="secondary" className="text-[11px] px-2 py-0 font-medium">
                  {lectureResources.length}
                </Badge>
              </div>
            </div>

            {lectureResources.length === 0 ? (
              <div className="py-8 text-center flex flex-col items-center justify-center gap-2">
                <p className="text-xs text-muted-foreground">
                  No learning resources, slide decks, or reference documents have been uploaded for this lecture yet.
                </p>
                <Link
                  href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/resources/new?moduleId=${encodeURIComponent(currentModule?.moduleId || "")}&lectureId=${encodeURIComponent(String(currentLecture.lectureId || currentLecture.lessonId || ""))}`}
                >
                  <Button variant="outline" size="sm" className="rounded-xl text-xs font-semibold mt-1">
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
                            <span className="text-xs font-semibold text-foreground truncate">{res.title}</span>
                            <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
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

                        <div className="flex items-center gap-2 shrink-0">
                          <a
                            href={resolveMediaUrl(res.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-border bg-card hover:border-brand hover:text-brand transition-colors"
                          >
                            {isLink ? <ExternalLink className="size-3.5" /> : <Download className="size-3.5" />}
                            {isLink ? "Open Link" : "Download"}
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-3 mt-2 border-t border-border/60 flex justify-end">
                  <Link
                    href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/resources/new?moduleId=${encodeURIComponent(currentModule?.moduleId || "")}&lectureId=${encodeURIComponent(String(currentLecture.lectureId || currentLecture.lessonId || ""))}`}
                  >
                    <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs font-semibold rounded-xl text-brand hover:bg-brand-tint">
                      <Plus className="size-3.5" />
                      Add Another Resource
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Right Column (4 cols): Unit Curriculum Navigation & Unit Labs */}
        <div className="flex flex-col gap-6 lg:col-span-4">
          {/* Unit Lectures Checklist / Navigation Card */}
          <Card className="rounded-2xl border border-border p-5 shadow-2xs bg-card">
            <div className="flex items-center justify-between pb-3 border-b border-border/80">
              <div className="flex flex-col">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">
                  Curriculum Sequence
                </span>
                <h4 className="text-sm font-bold text-foreground">
                  {currentModule?.title || "Lectures in Unit"}
                </h4>
              </div>
              <Badge variant="outline" className="text-xs font-mono font-medium">
                {allLecturesInModule.length} Lectures
              </Badge>
            </div>

            <div className="divide-y divide-border/60 mt-2">
              {allLecturesInModule.map((lec, lIdx) => {
                const isCurrent = String(lec.lectureId) === lectureId || String(lec.lessonId) === lectureId;
                const targetId = lec.lectureId || lec.lessonId;

                return (
                  <Link
                    key={targetId || lIdx}
                    href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/lectures/${encodeURIComponent(String(targetId || ""))}`}
                    className={`flex items-center justify-between py-2.5 px-2.5 rounded-xl transition-all ${
                      isCurrent
                        ? "bg-brand text-white font-semibold shadow-xs"
                        : "hover:bg-muted/40 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`flex size-6 shrink-0 items-center justify-center rounded-md ${
                        isCurrent ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"
                      }`}>
                        <Video className="size-3.5" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs truncate">
                          {lec.lectureNumber || `${lIdx + 1}`}. {lec.title}
                        </span>
                        {lec.durationFormatted && (
                          <span className={`text-[10px] ${isCurrent ? "text-white/80" : "text-muted-foreground"}`}>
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
            <Card className="rounded-2xl border border-border p-5 shadow-2xs bg-card">
              <div className="flex items-center justify-between pb-3 border-b border-border/80">
                <div className="flex items-center gap-2">
                  <Code2 className="size-4 text-brand" />
                  <h4 className="text-sm font-bold text-foreground">Unit Practice Labs</h4>
                </div>
                <Badge variant="secondary" className="text-xs font-mono font-medium">
                  {currentModule.labs.length}
                </Badge>
              </div>

              <div className="flex flex-col gap-2 mt-3">
                {currentModule.labs.map((lab) => (
                  <Link
                    key={lab.labId}
                    href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/labs/${encodeURIComponent(lab.labId || "")}`}
                    className="flex items-center justify-between p-2.5 rounded-xl border border-border/70 hover:border-brand/60 hover:bg-brand-tint/20 transition-colors"
                  >
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-brand">{lab.labNumber}</span>
                        <span className="text-xs font-semibold text-foreground truncate">{lab.title}</span>
                      </div>
                      <span className="text-[11px] text-muted-foreground mt-0.5">
                        {lab.points} Points • {lab.type}
                      </span>
                    </div>
                    <ChevronRight className="size-3.5 text-muted-foreground shrink-0" />
                  </Link>
                ))}
              </div>
            </Card>
          )}

          {/* Unit Associated Problem Sets / Assignments */}
          {currentModule?.assignments && currentModule.assignments.length > 0 && (
            <Card className="rounded-2xl border border-border p-5 shadow-2xs bg-card">
              <div className="flex items-center justify-between pb-3 border-b border-border/80">
                <div className="flex items-center gap-2">
                  <BookOpen className="size-4 text-brand" />
                  <h4 className="text-sm font-bold text-foreground">Unit Assignments</h4>
                </div>
                <Badge variant="secondary" className="text-xs font-mono font-medium">
                  {currentModule.assignments.length}
                </Badge>
              </div>

              <div className="flex flex-col gap-2 mt-3">
                {currentModule.assignments.map((assign) => (
                  <Link
                    key={assign.id}
                    href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/assignments/${encodeURIComponent(assign.id)}/edit`}
                    className="flex items-center justify-between p-2.5 rounded-xl border border-border/70 hover:border-brand/60 hover:bg-brand-tint/20 transition-colors"
                  >
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-brand">{assign.assignmentCode}</span>
                        <span className="text-xs font-semibold text-foreground truncate">{assign.title}</span>
                      </div>
                      <span className="text-[11px] text-muted-foreground mt-0.5">
                        {assign.totalPoints} Points {assign.dueDate ? `• Due ${assign.dueDate}` : ""}
                      </span>
                    </div>
                    <ChevronRight className="size-3.5 text-muted-foreground shrink-0" />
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
              className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                attachMode === "url"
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
              className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                attachMode === "file"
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
                <Label htmlFor="video-url" className="text-xs font-semibold text-foreground">
                  Video URL / Stream Link
                </Label>
                <Input
                  id="video-url"
                  placeholder="https://www.youtube.com/watch?v=... or https://.../video.mp4"
                  value={videoUrlInput}
                  onChange={(e) => setVideoUrlInput(e.target.value)}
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
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-border hover:border-brand/50 rounded-xl p-6 text-center cursor-pointer bg-muted/10 transition-colors flex flex-col items-center justify-center gap-2"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/mp4,video/webm,video/ogg,video/quicktime"
                    className="hidden"
                    onChange={handleFileUpload}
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

            <div className="space-y-2">
              <Label htmlFor="video-duration" className="text-xs font-semibold text-foreground">
                Duration (Optional)
              </Label>
              <Input
                id="video-duration"
                placeholder="e.g. 45 min, 1h 15m"
                value={durationInput}
                onChange={(e) => setDurationInput(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAttachModalOpen(false)}
              disabled={updateLectureMutation.isPending || isUploading}
              className="text-xs h-9 rounded-xl"
            >
              Cancel
            </Button>
            {attachMode === "url" && (
              <Button
                size="sm"
                onClick={handleSaveVideoUrl}
                disabled={updateLectureMutation.isPending || isUploading}
                className="text-xs h-9 rounded-xl bg-brand text-white hover:bg-brand/90"
              >
                {updateLectureMutation.isPending ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin mr-1.5" />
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
    </div>
  );
}
