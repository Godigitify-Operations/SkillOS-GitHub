"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Folder,
  Globe,
  Trash2,
  Video,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DeleteConfirmDialog } from "@/components/ui/confirm-dialog";
import { publicEnv } from "@/env.public";
import { getErrorMessage } from "@/services/errors";
import { INSTITUTE_COURSES_PATH } from "@/lib/routes";
import type {
  ModuleContentDto,
  ResourceItemDto,
} from "@/services/institute-courses-api";
import {
  useCourseContentManagerDetail,
  useDeleteCourseResource,
} from "../hooks/use-institute-courses";
import { cn } from "@/lib/utils";

interface Props {
  slug: string;
  resourceId: string;
}

function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function toSafeResourceUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    if (trimmed.startsWith("/")) {
      const base = publicEnv.apiBaseUrl;
      return `${base}${trimmed}`;
    }
    const parsed = new URL(trimmed);
    return ["https:", "http:"].includes(parsed.protocol) ? trimmed : null;
  } catch {
    return null;
  }
}

function toSafeEmbedUrl(rawUrl?: string | null): string | null {
  const safe = toSafeResourceUrl(rawUrl);
  if (!safe) return null;
  try {
    if (safe.startsWith("/")) return safe;
    const parsed = new URL(safe);
    return parsed.protocol === "https:" ? safe : null;
  } catch {
    return null;
  }
}

export function ResourceDetailPage({ slug, resourceId }: Props) {
  const router = useRouter();
  const { data: course, isLoading, isError } = useCourseContentManagerDetail(slug);
  const deleteResourceMutation = useDeleteCourseResource(slug);

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Locate the resource across all modules
  const {
    currentModule,
    currentResource,
    allResourcesInModule,
    nextResource,
    prevResource,
  } = useMemo(() => {
    if (!course?.modules) {
      return {
        currentModule: null,
        currentResource: null,
        allResourcesInModule: [],
        nextResource: null,
        prevResource: null,
      };
    }

    let foundMod: ModuleContentDto | null = null;
    let foundRes: ResourceItemDto | null = null;
    let foundIdx = -1;

    for (const mod of course.modules) {
      const resources = mod.resources ?? [];
      const idx = resources.findIndex((r) => String(r.id) === resourceId);
      if (idx !== -1) {
        foundMod = mod;
        foundRes = resources[idx];
        foundIdx = idx;
        break;
      }
    }

    const resources = foundMod?.resources ?? [];
    const prev = foundIdx > 0 ? resources[foundIdx - 1] : null;
    const next = foundIdx >= 0 && foundIdx < resources.length - 1 ? resources[foundIdx + 1] : null;

    return {
      currentModule: foundMod,
      currentResource: foundRes,
      allResourcesInModule: resources,
      nextResource: next,
      prevResource: prev,
    };
  }, [course, resourceId]);

  const safeResourceUrl = useMemo(() => toSafeResourceUrl(currentResource?.url), [currentResource?.url]);
  const safeDownloadUrl = useMemo(
    () => toSafeResourceUrl(currentResource?.downloadUrl) || safeResourceUrl,
    [currentResource?.downloadUrl, safeResourceUrl]
  );
  const safeEmbedUrl = useMemo(() => toSafeEmbedUrl(currentResource?.url), [currentResource?.url]);

  const handleCopyUrl = () => {
    if (!safeResourceUrl) return;
    navigator.clipboard.writeText(safeResourceUrl);
    setCopiedUrl(true);
    toast.success("Resource link copied to clipboard");
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleDeleteResource = async () => {
    if (!currentResource) return;
    try {
      await deleteResourceMutation.mutateAsync(currentResource.id);
      toast.success("Resource deleted successfully");
      setIsDeleteDialogOpen(false);
      router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}?tab=resources`);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err) || "Failed to delete resource");
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 pb-12">
        <div className="flex items-center justify-between gap-4">
          <Skeleton className="h-6 w-48 rounded-xl" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-24 rounded-xl" />
            <Skeleton className="h-8 w-24 rounded-xl" />
          </div>
        </div>
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 flex flex-col gap-6">
            <Skeleton className="h-64 rounded-2xl" />
            <Skeleton className="h-48 rounded-2xl" />
          </div>
          <div className="flex flex-col gap-6">
            <Skeleton className="h-48 rounded-2xl" />
            <Skeleton className="h-48 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !course || !currentResource) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border p-16 text-center bg-card shadow-2xs">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive mb-4">
          <FileText className="size-7" />
        </div>
        <h3 className="text-base font-semibold text-foreground">Resource Not Found</h3>
        <p className="mt-1 text-sm text-muted-foreground max-w-md">
          The requested resource could not be found or may have been deleted from this course.
        </p>
        <div className="mt-5">
          <Link href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}?tab=resources`}>
            <Button className="h-9 rounded-xl px-4 text-sm font-semibold gap-1.5">
              <ArrowLeft className="size-4" />
              Back to Resources
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const typeLower = (currentResource.type || "").toLowerCase();
  const cleanUrlPath = (currentResource.url || "").split("?")[0].split("#")[0].toLowerCase();
  const isVideo =
    typeLower.includes("video") ||
    cleanUrlPath.endsWith(".mp4") ||
    cleanUrlPath.endsWith(".webm") ||
    cleanUrlPath.endsWith(".ogg") ||
    cleanUrlPath.endsWith(".mov") ||
    cleanUrlPath.endsWith(".mkv");
  const isLink = typeLower.includes("link") || typeLower.includes("external");
  const isPdf = cleanUrlPath.endsWith(".pdf") || typeLower.includes("pdf");
  const isImage =
    cleanUrlPath.endsWith(".png") ||
    cleanUrlPath.endsWith(".jpg") ||
    cleanUrlPath.endsWith(".jpeg") ||
    cleanUrlPath.endsWith(".webp");

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* Top Breadcrumb & Quick Controls */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link
            href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}?tab=resources`}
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

        <div className="flex flex-wrap items-center gap-2">
          {/* Sibling navigation */}
          {prevResource ? (
            <Link
              href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/resources/${encodeURIComponent(prevResource.id)}`}
            >
              <Button variant="outline" size="sm" className="h-8 gap-1 rounded-lg px-3 text-xs font-medium">
                <ChevronLeft className="size-3.5" />
                Previous
              </Button>
            </Link>
          ) : (
            <Button variant="outline" size="sm" disabled className="h-8 gap-1 rounded-lg px-3 text-xs font-medium opacity-50">
              <ChevronLeft className="size-3.5" />
              Previous
            </Button>
          )}

          {nextResource ? (
            <Link
              href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/resources/${encodeURIComponent(nextResource.id)}`}
            >
              <Button variant="outline" size="sm" className="h-8 gap-1 rounded-lg px-3 text-xs font-medium">
                Next
                <ChevronRight className="size-3.5" />
              </Button>
            </Link>
          ) : (
            <Button variant="outline" size="sm" disabled className="h-8 gap-1 rounded-lg px-3 text-xs font-medium opacity-50">
              Next
              <ChevronRight className="size-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Resource Header Card */}
      <Card className="rounded-2xl border border-border bg-card p-6 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
          <div className="flex items-start gap-4 flex-1 min-w-0">
            <div
              className={cn(
                "flex size-12 shrink-0 items-center justify-center rounded-2xl",
                isVideo
                  ? "bg-purple-500/10 text-purple-600"
                  : isLink
                    ? "bg-emerald-500/10 text-emerald-600"
                    : "bg-sky-500/10 text-sky-600"
              )}
            >
              {isVideo ? (
                <Video className="size-6" />
              ) : isLink ? (
                <Globe className="size-6" />
              ) : (
                <FileText className="size-6" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1.5">
                <Badge
                  variant="outline"
                  className="gap-1 rounded-md border-brand/20 bg-brand/5 text-xs font-semibold text-brand px-2 py-0.5"
                >
                  <Folder className="size-3" />
                  {currentModule?.title || "Module Resource"}
                </Badge>

                {currentResource.lectureTitle && (
                  <Badge
                    variant="outline"
                    className="gap-1 rounded-md border-border bg-muted/50 text-xs font-semibold text-muted-foreground px-2 py-0.5"
                  >
                    Lecture: {currentResource.lectureTitle}
                  </Badge>
                )}

                <Badge
                  variant="outline"
                  className={cn(
                    "text-xs px-2 py-0.5 font-semibold rounded-md",
                    isVideo
                      ? "border-purple-300 bg-purple-50 text-purple-700 dark:border-purple-800 dark:bg-purple-950/40 dark:text-purple-300"
                      : isLink
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                        : "border-sky-300 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
                  )}
                >
                  {currentResource.type || "Document"}
                </Badge>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground truncate">
                {currentResource.title}
              </h1>

              {/* Quick meta pills */}
              <div className="flex items-center gap-3 sm:gap-4 flex-wrap mt-3 text-xs text-muted-foreground font-medium">
                {currentResource.fileSizeBytes ? (
                  <span>Size: {formatBytes(currentResource.fileSizeBytes)}</span>
                ) : isLink ? (
                  <span>External Web Link</span>
                ) : null}

                <span>•</span>
                <span>Module: {currentModule?.title || "Course"}</span>

                {currentResource.lectureTitle && (
                  <>
                    <span>•</span>
                    <span>Attached to: {currentResource.lectureTitle}</span>
                  </>
                )}

                <span>•</span>
                <span>Course: {course.title}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start">
            {!isLink && safeDownloadUrl && (
              <a
                href={safeDownloadUrl}
                download={currentResource.title || true}
              >
                <Button
                  variant="outline"
                  className="h-9 gap-1.5 rounded-xl px-4 text-sm font-semibold border-border bg-card hover:bg-brand-tint/30 hover:text-brand hover:border-brand/40 cursor-pointer shadow-2xs"
                >
                  <Download className="size-4" />
                  Download
                </Button>
              </a>
            )}

            <Link
              href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/resources/${encodeURIComponent(currentResource.id)}/edit`}
            >
              <Button
                variant="outline"
                className="h-9 gap-1.5 rounded-xl px-4 text-sm font-semibold border-border bg-card hover:bg-brand-tint/30 hover:text-brand hover:border-brand/40 cursor-pointer shadow-2xs"
              >
                <Edit3 className="size-4" />
                Edit Resource
              </Button>
            </Link>

            <Button
              variant="destructive"
              disabled={deleteResourceMutation.isPending}
              onClick={() => setIsDeleteDialogOpen(true)}
              className="h-9 gap-1.5 rounded-xl px-4 text-sm font-semibold cursor-pointer"
            >
              <Trash2 className="size-4" />
              Delete Resource
            </Button>
          </div>
        </div>
      </Card>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column (2 Cols, or full width if no sibling module resources) */}
        <div className={cn("flex flex-col gap-6", allResourcesInModule.length > 1 ? "lg:col-span-2" : "lg:col-span-3")}>
          {/* Card: Resource Viewer / Preview */}
          <Card className="rounded-2xl border border-border bg-card p-6 shadow-2xs">
            <div className="flex items-center justify-between pb-4 border-b border-border/60 mb-5">
              <div className="flex items-center gap-2.5">
                {isVideo ? (
                  <Video className="size-4 text-purple-600" />
                ) : isLink ? (
                  <Globe className="size-4 text-emerald-600" />
                ) : (
                  <FileText className="size-4 text-sky-600" />
                )}
                <h2 className="text-base font-semibold text-foreground">
                  {isVideo
                    ? "Video Preview"
                    : isLink
                      ? "External Web Resource"
                      : "Document Preview & Download"}
                </h2>
              </div>

              {!isLink && safeResourceUrl && (
                <a
                  href={safeResourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
                >
                  Open in New Tab
                  <ExternalLink className="size-3" />
                </a>
              )}
            </div>

            {/* Preview Body */}
            {isVideo && safeResourceUrl ? (
              <div className="overflow-hidden rounded-xl bg-black border border-border">
                <video
                  key={safeResourceUrl}
                  src={safeResourceUrl}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full max-h-[460px] aspect-video object-contain"
                >
                  Your browser does not support the video tag.
                </video>
              </div>
            ) : isPdf && safeEmbedUrl ? (
              <div className="flex flex-col gap-4">
                <iframe
                  src={safeEmbedUrl}
                  className="w-full h-[540px] rounded-xl border border-border bg-white"
                  title={currentResource.title}
                />
                <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border text-sm">
                  <span className="text-xs text-muted-foreground">Having trouble viewing the PDF preview?</span>
                  {safeDownloadUrl && (
                    <a
                      href={safeDownloadUrl}
                      download={currentResource.title || true}
                    >
                      <Button size="sm" variant="outline" className="h-8 px-3 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer">
                        <Download className="size-3.5" />
                        Download PDF
                      </Button>
                    </a>
                  )}
                </div>
              </div>
            ) : isImage && safeResourceUrl ? (
              <div className="flex flex-col gap-4">
                <div className="overflow-hidden rounded-xl border border-border bg-muted/20 p-4 flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={safeResourceUrl}
                    alt={currentResource.title}
                    className="max-h-[540px] w-auto rounded-lg object-contain"
                  />
                </div>
                {safeDownloadUrl && (
                  <div className="flex justify-end">
                    <a
                      href={safeDownloadUrl}
                      download={currentResource.title || true}
                    >
                      <Button className="h-9 px-4 rounded-xl text-sm font-semibold gap-1.5 bg-brand text-white shadow-2xs hover:bg-brand-light cursor-pointer">
                        <Download className="size-4" />
                        Download Image
                      </Button>
                    </a>
                  </div>
                )}
              </div>
            ) : isLink ? (
              <div className="flex flex-col items-center justify-center p-10 rounded-xl border border-border bg-emerald-500/5 text-center">
                <div className="flex size-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 mb-4">
                  <Globe className="size-7" />
                </div>
                <h3 className="text-base font-semibold text-foreground mb-1">
                  External Learning Resource
                </h3>
                <p className="text-sm text-muted-foreground max-w-md mb-5">
                  This resource links out to external documentation, slide decks, or reference material.
                </p>
                <div className="flex items-center gap-2.5 flex-wrap justify-center">
                  {safeResourceUrl && (
                    <a
                      href={safeResourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button className="h-9 px-4 rounded-xl text-sm font-semibold gap-1.5 bg-brand text-white shadow-2xs hover:bg-brand-light">
                        <ExternalLink className="size-4" />
                        Visit External Link
                      </Button>
                    </a>
                  )}
                  <Button
                    variant="outline"
                    onClick={handleCopyUrl}
                    className="h-9 px-4 rounded-xl text-sm font-semibold gap-1.5"
                  >
                    {copiedUrl ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
                    {copiedUrl ? "Copied" : "Copy Link"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center p-10 rounded-xl border border-border bg-muted/20 text-center">
                <div className="flex size-14 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 mb-4">
                  <FileText className="size-7" />
                </div>
                <h3 className="text-base font-semibold text-foreground mb-1">
                  {currentResource.title}
                </h3>
                <p className="text-sm text-muted-foreground max-w-md mb-5">
                  Downloadable file for students enrolled in {course.title}.
                  {currentResource.fileSizeBytes ? ` (${formatBytes(currentResource.fileSizeBytes)})` : ""}
                </p>
                {safeDownloadUrl && (
                  <div className="flex items-center gap-2.5 flex-wrap justify-center">
                    <a
                      href={safeDownloadUrl}
                      download={currentResource.title || true}
                    >
                      <Button className="h-9 px-4 rounded-xl text-sm font-semibold gap-1.5 bg-brand text-white shadow-2xs hover:bg-brand-light cursor-pointer">
                        <Download className="size-4" />
                        Download Resource
                      </Button>
                    </a>
                    <Button
                      variant="outline"
                      onClick={handleCopyUrl}
                      className="h-9 px-4 rounded-xl text-sm font-semibold gap-1.5"
                    >
                      {copiedUrl ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
                      {copiedUrl ? "Copied" : "Copy Link"}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column (1 Col): Module Resources Sequence */}
        {allResourcesInModule.length > 1 && (
          <div className="flex flex-col gap-6">
            <Card className="rounded-2xl border border-border bg-card p-5 shadow-2xs flex flex-col gap-3">
              <div className="flex items-center justify-between pb-2 border-b border-border/60">
                <div className="flex items-center gap-2">
                  <Folder className="size-4 text-brand" />
                  <h3 className="text-base font-semibold text-foreground">Module Resources</h3>
                </div>
                <Badge variant="secondary" className="rounded-full text-xs px-2 py-0.5">
                  {allResourcesInModule.length} Items
                </Badge>
              </div>

              <div className="flex flex-col gap-1.5">
                {allResourcesInModule.map((item) => {
                  const isCurrent = item.id === currentResource.id;
                  const itemTypeLower = (item.type || "").toLowerCase();
                  const isItemVideo = itemTypeLower.includes("video");
                  const isItemLink = itemTypeLower.includes("link") || itemTypeLower.includes("external");

                  return (
                    <Link
                      key={item.id}
                      href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/resources/${encodeURIComponent(item.id)}`}
                      className={cn(
                        "flex items-center justify-between p-2.5 rounded-xl text-sm transition-colors",
                        isCurrent
                          ? "bg-brand/10 border border-brand/30 text-brand font-semibold"
                          : "hover:bg-muted/50 text-foreground"
                      )}
                    >
                      <div className="flex items-center gap-2 truncate">
                        {isItemVideo ? (
                          <Video className="size-3.5 shrink-0 text-purple-600" />
                        ) : isItemLink ? (
                          <Globe className="size-3.5 shrink-0 text-emerald-600" />
                        ) : (
                          <FileText className="size-3.5 shrink-0 text-sky-600" />
                        )}
                        <span className="truncate">{item.title}</span>
                      </div>
                      <span className="text-xs opacity-70 shrink-0 font-mono ml-2">
                        {formatBytes(item.fileSizeBytes)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* Delete Resource Modal */}
      <DeleteConfirmDialog
        open={isDeleteDialogOpen}
        onOpenChange={(open) => {
          if (!open && !deleteResourceMutation.isPending) {
            setIsDeleteDialogOpen(false);
          }
        }}
        title="Delete Resource"
        itemName={currentResource.title}
        onConfirm={handleDeleteResource}
        loading={deleteResourceMutation.isPending}
        closeOnConfirm={false}
      />
    </div>
  );
}
