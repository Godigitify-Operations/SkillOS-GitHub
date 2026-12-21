"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Globe,
  Link2,
  Loader2,
  Upload,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCoursesBasePath } from "../hooks/use-courses-base-path";
import { AttachmentType } from "@/services/types/enums";
import { getErrorMessage } from "@/services/errors";
import {
  ALLOWED_LECTURE_VIDEO_EXTENSIONS,
  ALLOWED_RESOURCE_FILE_EXTENSIONS,
  MAX_COURSE_MEDIA_SIZE_BYTES,
  type InstituteCourseDetailDto,
  type ResourceItemDto,
} from "@/services/institute-courses-api";
import {
  useCourseContentManagerDetail,
  useCreateCourseResource,
  useUpdateCourseResource,
  useUploadMedia,
} from "../hooks/use-institute-courses";

const resourceSchema = z.object({
  moduleId: z.string().min(1, "Please select a target module"),
  lectureId: z.string().min(1, "Please select a target lecture"),
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(300, "Max 300 characters"),
  resourceUrl: z.string().trim().min(1, "Resource URL or uploaded file is required"),
});

const externalUrlSchema = z
  .string()
  .trim()
  .url("Please enter a valid URL")
  .refine((u) => /^https?:\/\//i.test(u), "Must be an http(s) URL");

interface Props {
  slug: string;
  resourceId?: string;
}

function parseResourceType(typeStr?: string | null): "File" | "Video" | "ExternalUrl" {
  const lower = (typeStr || "").toLowerCase();
  if (lower.includes("video")) return "Video";
  if (lower.includes("external") || lower.includes("link")) return "ExternalUrl";
  return "File";
}

function extractFileNameFromUrl(url: string): string {
  const path = url.split("?")[0].split("#")[0];
  const segment = path.split("/").pop() || "";
  if (!segment) return "";
  try {
    const decoded = decodeURIComponent(segment);
    return decoded.replace(/^[0-9a-f]{32}_/i, "");
  } catch {
    return segment;
  }
}

function getFileExtension(fileNameOrUrl: string): string {
  const path = fileNameOrUrl.split("?")[0].split("#")[0];
  const lastSegment = path.split("/").pop() || "";
  const dotIndex = lastSegment.lastIndexOf(".");
  if (dotIndex < 0) return "";
  return lastSegment.slice(dotIndex).toLowerCase();
}

function isFileExtensionCompatibleWithType(
  ext: string,
  type: "File" | "Video" | "ExternalUrl"
): boolean {
  if (type === "Video") return ALLOWED_LECTURE_VIDEO_EXTENSIONS.includes(ext);
  if (type === "File") return Boolean(ext) && !ALLOWED_LECTURE_VIDEO_EXTENSIONS.includes(ext);
  return true;
}

export function AddResourcePage({ slug, resourceId }: Props) {
  const coursesBasePath = useCoursesBasePath();
  const searchParams = useSearchParams();
  const initialModuleId = searchParams.get("moduleId") ?? "";
  const initialLectureId = searchParams.get("lectureId") ?? "";
  const returnFrom = searchParams.get("from");
  const isEditing = Boolean(resourceId);

  const { data: courseDetail, isLoading, isError } = useCourseContentManagerDetail(slug);

  let existingResource: { resource: ResourceItemDto; moduleId: string } | null = null;
  if (courseDetail && isEditing && resourceId) {
    for (const mod of courseDetail.modules ?? []) {
      const found = (mod.resources ?? []).find((r) => String(r.id) === resourceId);
      if (found) {
        existingResource = { resource: found, moduleId: mod.moduleId };
        break;
      }
    }
  }

  if (isEditing && isLoading) {
    return (
      <div className="flex flex-col gap-6 pb-12">
        <Skeleton className="h-8 w-48 rounded-xl" />
        <Skeleton className="h-20 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-6 lg:col-span-8">
            <Skeleton className="h-36 w-full rounded-2xl" />
            <Skeleton className="h-72 w-full rounded-2xl" />
          </div>
          <div className="flex flex-col gap-6 lg:col-span-4">
            <Skeleton className="h-48 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (isEditing && (isError || !courseDetail || !existingResource)) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border p-16 text-center bg-card shadow-2xs">
        <FileText className="size-10 text-destructive mb-3" />
        <h3 className="text-base font-semibold text-foreground">Resource Not Found</h3>
        <p className="text-sm text-muted-foreground mt-1 max-w-md">
          The requested resource could not be found or may have been deleted from this course.
        </p>
        <Link href={`${coursesBasePath}/${encodeURIComponent(slug)}?tab=resources`} className="mt-4">
          <Button variant="outline" className="h-9 rounded-xl px-4 text-sm font-medium">
            Back to Resources
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <ResourceForm
      key={existingResource?.resource.id ?? "new-resource"}
      slug={slug}
      resourceId={resourceId}
      courseDetail={courseDetail}
      initialModuleId={initialModuleId}
      initialLectureId={initialLectureId}
      returnFrom={returnFrom}
      existingResource={existingResource}
    />
  );
}

interface ResourceFormProps {
  slug: string;
  resourceId?: string;
  courseDetail?: InstituteCourseDetailDto;
  initialModuleId: string;
  initialLectureId: string;
  returnFrom: string | null;
  existingResource: { resource: ResourceItemDto; moduleId: string } | null;
}

function ResourceForm({
  slug,
  resourceId,
  courseDetail,
  initialModuleId,
  initialLectureId,
  returnFrom,
  existingResource,
}: ResourceFormProps) {
  const coursesBasePath = useCoursesBasePath();
  const router = useRouter();
  const isEditing = Boolean(resourceId && existingResource);

  const createResourceMutation = useCreateCourseResource(slug);
  const updateResourceMutation = useUpdateCourseResource(slug, resourceId ?? "");
  const uploadMediaMutation = useUploadMedia();

  const initialType = existingResource ? parseResourceType(existingResource.resource.type) : "File";
  const initialUrl = existingResource?.resource.url ?? "";

  // Form states
  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    existingResource?.resource.moduleId || existingResource?.moduleId || initialModuleId
  );
  const [selectedLectureId, setSelectedLectureId] = useState<string>(
    existingResource?.resource.lectureId ? String(existingResource.resource.lectureId) : initialLectureId
  );
  const [title, setTitle] = useState<string>(existingResource?.resource.title ?? "");
  const [resourceType, setResourceType] = useState<"File" | "Video" | "ExternalUrl">(initialType);
  const [externalUrl, setExternalUrl] = useState<string>(initialType === "ExternalUrl" ? initialUrl : "");
  const [uploadedFileUrl, setUploadedFileUrl] = useState<string>(initialType !== "ExternalUrl" ? initialUrl : "");
  const [uploadedFileName, setUploadedFileName] = useState<string>(
    initialType !== "ExternalUrl" && initialUrl ? extractFileNameFromUrl(initialUrl) : ""
  );
  const [fileSizeBytes, setFileSizeBytes] = useState<number | null>(
    existingResource?.resource.fileSizeBytes ?? null
  );
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [orderIndex, setOrderIndex] = useState<string>(
    existingResource?.resource.orderIndex != null ? String(existingResource.resource.orderIndex) : ""
  );

  const modules = useMemo(() => courseDetail?.modules ?? [], [courseDetail]);

  const selectedModule = useMemo(
    () => modules.find((m) => m.moduleId === selectedModuleId),
    [modules, selectedModuleId]
  );

  const lectures = useMemo(
    () => selectedModule?.lectures ?? selectedModule?.lessons ?? [],
    [selectedModule]
  );

  const selectedModuleLabel = useMemo(() => {
    if (!selectedModuleId) return "Select Module";
    return selectedModule ? (selectedModule.title || "Untitled Module") : "Select Module";
  }, [selectedModule, selectedModuleId]);

  const selectedLecture = useMemo(() => {
    if (!selectedLectureId || selectedLectureId === "none") return null;
    return lectures.find((l) => (l.lectureId || l.lessonId) === selectedLectureId);
  }, [lectures, selectedLectureId]);

  const selectedLectureLabel = useMemo(() => {
    if (!selectedLectureId || selectedLectureId === "none") return "Entire Module";
    return selectedLecture
      ? `${selectedLecture.lectureNumber ? `${selectedLecture.lectureNumber}: ` : ""}${selectedLecture.title}`
      : "Select Lecture";
  }, [selectedLecture, selectedLectureId]);

  const handleFileUpload = async (file: File) => {
    if (file.size > MAX_COURSE_MEDIA_SIZE_BYTES) {
      toast.error("File size exceeds the 100 MB limit.");
      return;
    }
    const ext = getFileExtension(file.name);
    const allowedExtensions =
      resourceType === "Video" ? ALLOWED_LECTURE_VIDEO_EXTENSIONS : ALLOWED_RESOURCE_FILE_EXTENSIONS;
    if (!allowedExtensions.includes(ext)) {
      toast.error(
        resourceType === "Video"
          ? `File format "${ext || "unknown"}" is not permitted for Video / Media. Please upload MP4, WebM, MOV, or MKV.`
          : `File format "${ext || "unknown"}" is not permitted for Document / File. Switch to Video / Media to upload videos.`
      );
      return;
    }

    try {
      setIsUploading(true);
      setUploadProgress(0);
      const res = await uploadMediaMutation.mutateAsync({ file, onProgress: setUploadProgress });
      const data = res.data;
      if (data?.url) {
        setUploadedFileUrl(data.url);
        setUploadedFileName(data.fileName || file.name);
        setFileSizeBytes(data.fileSizeBytes ?? file.size);
        if (!title.trim()) {
          const defaultName = file.name.replace(/\.[^/.]+$/, "");
          setTitle(defaultName);
        }
        toast.success(`Uploaded ${file.name}`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to upload file"));
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveUploadedFile = () => {
    setUploadedFileUrl("");
    setUploadedFileName("");
    setFileSizeBytes(null);
  };

  const handleResourceTypeChange = (nextType: "File" | "Video" | "ExternalUrl") => {
    if (nextType === resourceType) return;

    if (nextType !== "ExternalUrl" && (uploadedFileName || uploadedFileUrl)) {
      const ext = getFileExtension(uploadedFileName || extractFileNameFromUrl(uploadedFileUrl));
      if (!isFileExtensionCompatibleWithType(ext, nextType)) {
        handleRemoveUploadedFile();
        toast.info(
          nextType === "Video"
            ? "Cleared the uploaded document because Video / Media requires a video file."
            : "Cleared the uploaded video because Document / File requires a document or file."
        );
      }
    }

    setResourceType(nextType);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const effectiveUrl = resourceType === "ExternalUrl" ? externalUrl.trim() : uploadedFileUrl.trim();

    const result = resourceSchema.safeParse({
      moduleId: selectedModuleId,
      lectureId: selectedLectureId && selectedLectureId !== "none" ? selectedLectureId : "",
      title,
      resourceUrl: effectiveUrl,
    });

    if (!result.success) {
      toast.error(result.error.issues[0]?.message ?? "Please verify the form fields");
      return;
    }

    if (resourceType === "ExternalUrl") {
      const urlResult = externalUrlSchema.safeParse(effectiveUrl);
      if (!urlResult.success) {
        toast.error(urlResult.error.issues[0]?.message ?? "Please enter a valid http(s) URL");
        return;
      }
    } else {
      const ext = getFileExtension(uploadedFileName || extractFileNameFromUrl(effectiveUrl));
      if (!isFileExtensionCompatibleWithType(ext, resourceType)) {
        toast.error(
          resourceType === "Video"
            ? "Uploaded file is not a supported video format (MP4, WebM, MOV, MKV)."
            : "Uploaded file is a video. Please upload a document/file or switch Resource Type to Video / Media."
        );
        return;
      }
    }

    const resourcesTabHref = `${coursesBasePath}/${encodeURIComponent(slug)}?tab=resources`;
    const targetBackHref =
      isEditing && resourceId && returnFrom !== "resources"
        ? `${coursesBasePath}/${encodeURIComponent(slug)}/resources/${encodeURIComponent(resourceId)}`
        : resourcesTabHref;

    try {
      const mappedResourceType =
        resourceType === "Video"
          ? AttachmentType.Video
          : resourceType === "ExternalUrl"
            ? AttachmentType.ExternalUrl
            : AttachmentType.File;

      const parsedOrder = parseInt(orderIndex, 10);
      const payload = {
        moduleId: selectedModuleId,
        lectureId: selectedLectureId && selectedLectureId !== "none" ? selectedLectureId : null,
        title: title.trim(),
        resourceType: mappedResourceType,
        resourceUrl: effectiveUrl,
        fileSizeBytes: resourceType === "ExternalUrl" ? null : fileSizeBytes,
        orderIndex: parsedOrder > 0 ? parsedOrder : undefined,
      };

      if (isEditing && resourceId) {
        await updateResourceMutation.mutateAsync(payload);
        toast.success("Resource updated successfully");
      } else {
        await createResourceMutation.mutateAsync(payload);
        toast.success("Resource added successfully");
      }

      router.push(targetBackHref);
    } catch (err) {
      toast.error(getErrorMessage(err, isEditing ? "Failed to update resource" : "Failed to add resource"));
    }
  };

  const courseTitle = courseDetail?.title || slug;
  const resourcesTabHref = `${coursesBasePath}/${encodeURIComponent(slug)}?tab=resources`;
  const backHref =
    isEditing && resourceId && returnFrom !== "resources"
      ? `${coursesBasePath}/${encodeURIComponent(slug)}/resources/${encodeURIComponent(resourceId)}`
      : resourcesTabHref;
  const backLabel =
    isEditing && returnFrom !== "resources" ? "Back to Resource Details" : "Back to Resources";
  const isSaving = createResourceMutation.isPending || updateResourceMutation.isPending;

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col gap-3">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors w-fit"
        >
          <ArrowLeft className="size-3.5" />
          <span>{backLabel}</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {isEditing ? "Edit Resource" : "Add Resource"}
              </h1>
              <Badge
                variant="secondary"
                className="rounded-full bg-brand/10 text-brand font-medium text-xs px-2.5 py-0.5 border-none"
              >
                {courseTitle}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {isEditing
                ? "Update resource details, module placement, or replace the attached file or link."
                : "Attach learning documents, slide decks, reference links, and media files to course modules and lectures."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => router.push(backHref)}
              className="h-9 rounded-xl px-4 text-sm font-semibold cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="add-resource-form"
              disabled={isSaving || isUploading}
              className="h-9 gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-2xs hover:bg-brand-light cursor-pointer"
            >
              {isSaving && <Loader2 className="size-4 animate-spin" />}
              {isEditing ? "Save Changes" : "Add Resource"}
            </Button>
          </div>
        </div>
      </div>

      <form id="add-resource-form" onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Main Form Fields */}
          <div className="flex flex-col gap-6 lg:col-span-8">
            {/* Target Module & Lecture Card */}
            <Card className="rounded-2xl border border-border p-6 shadow-2xs flex flex-col gap-4">
              <h3 className="text-base font-semibold text-foreground">Target Placement</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-foreground">
                    Target Module <span className="text-destructive">*</span>
                  </label>
                  <Select
                    value={selectedModuleId}
                    onValueChange={(val) => {
                      setSelectedModuleId(val ?? "");
                      setSelectedLectureId("");
                    }}
                  >
                    <SelectTrigger className="h-10 w-full rounded-xl text-sm">
                      <SelectValue placeholder="Select Module">
                        {selectedModuleLabel}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {modules.map((m, idx) => (
                        <SelectItem key={m.moduleId || idx} value={m.moduleId}>
                          {m.title || `Module ${idx + 1}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-foreground">
                    Target Lecture <span className="text-destructive">*</span>
                  </label>
                  <Select
                    value={selectedLectureId}
                    onValueChange={(val) => setSelectedLectureId(val ?? "")}
                    disabled={!selectedModuleId || lectures.length === 0}
                  >
                    <SelectTrigger className="h-10 w-full rounded-xl text-sm">
                      <SelectValue placeholder={lectures.length === 0 ? "No lectures in module" : "Select a Lecture"}>
                        {selectedLectureLabel}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {lectures.map((l, lIdx) => (
                        <SelectItem key={l.lectureId || l.lessonId || lIdx} value={l.lectureId || l.lessonId || String(lIdx)}>
                          {l.lectureNumber || `${lIdx + 1}`}: {l.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </Card>

            {/* Resource Details Card */}
            <Card className="rounded-2xl border border-border p-6 shadow-2xs flex flex-col gap-5">
              <h3 className="text-base font-semibold text-foreground">Resource Details</h3>

              {/* Resource Title */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">
                  Resource Title <span className="text-destructive">*</span>
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Chapter 3 Reference Notes & Formula Sheet"
                  className="h-10 rounded-xl text-sm"
                  maxLength={300}
                />
              </div>

              {/* Resource Type Selection */}
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">
                  Resource Type
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => handleResourceTypeChange("File")}
                    className={`flex flex-col items-center justify-center p-3.5 rounded-xl border text-sm font-semibold cursor-pointer transition-all ${resourceType === "File"
                        ? "border-brand bg-brand/10 text-brand shadow-2xs font-bold"
                        : "border-border/80 bg-muted/20 text-muted-foreground hover:bg-muted/40"
                      }`}
                  >
                    <FileText className="size-5 mb-1.5" />
                    <span>Document / File</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleResourceTypeChange("Video")}
                    className={`flex flex-col items-center justify-center p-3.5 rounded-xl border text-sm font-semibold cursor-pointer transition-all ${resourceType === "Video"
                        ? "border-brand bg-brand/10 text-brand shadow-2xs font-bold"
                        : "border-border/80 bg-muted/20 text-muted-foreground hover:bg-muted/40"
                      }`}
                  >
                    <Video className="size-5 mb-1.5" />
                    <span>Video / Media</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleResourceTypeChange("ExternalUrl")}
                    className={`flex flex-col items-center justify-center p-3.5 rounded-xl border text-sm font-semibold cursor-pointer transition-all ${resourceType === "ExternalUrl"
                        ? "border-brand bg-brand/10 text-brand shadow-2xs font-bold"
                        : "border-border/80 bg-muted/20 text-muted-foreground hover:bg-muted/40"
                      }`}
                  >
                    <Globe className="size-5 mb-1.5" />
                    <span>External Link</span>
                  </button>
                </div>
              </div>

              {/* Source Input */}
              {resourceType === "ExternalUrl" ? (
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-foreground">
                    External Link URL <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      value={externalUrl}
                      onChange={(e) => setExternalUrl(e.target.value)}
                      placeholder="https://example.com/documentation or github repository"
                      className="h-10 rounded-xl pl-9 text-sm"
                    />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <label className="text-sm font-medium text-foreground">
                    Upload File <span className="text-destructive">*</span>
                  </label>

                  {/* Upload Drop Area */}
                  {uploadedFileName ? (
                    <div className="flex items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50/50 p-4 dark:border-emerald-800 dark:bg-emerald-950/20">
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="size-5 text-emerald-600 shrink-0" />
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-foreground">{uploadedFileName}</span>
                          <span className="text-xs text-muted-foreground">
                            {fileSizeBytes ? `${(fileSizeBytes / 1024).toFixed(1)} KB` : "Uploaded successfully"}
                          </span>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleRemoveUploadedFile}
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                      >
                        <X className="size-4" />
                      </Button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border/80 p-8 text-center cursor-pointer hover:bg-muted/30 hover:border-brand/50 transition-all">
                      <input
                        type="file"
                        className="hidden"
                        accept={
                          resourceType === "Video"
                            ? ALLOWED_LECTURE_VIDEO_EXTENSIONS.join(",")
                            : ALLOWED_RESOURCE_FILE_EXTENSIONS.join(",")
                        }
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (file) handleFileUpload(file);
                        }}
                        disabled={isUploading}
                      />
                      {isUploading ? (
                        <div className="flex flex-col items-center gap-2">
                          <Loader2 className="size-8 text-brand animate-spin" />
                          <span className="text-sm font-medium text-muted-foreground">
                            Uploading file... {uploadProgress}%
                          </span>
                          <div className="w-48 h-1.5 rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full bg-brand transition-all duration-150"
                              style={{ width: `${uploadProgress}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2">
                          <div className="flex size-10 items-center justify-center rounded-xl bg-brand/10 text-brand">
                            <Upload className="size-5" />
                          </div>
                          <span className="text-sm font-semibold text-foreground">
                            Click to upload or drag &amp; drop {resourceType === "Video" ? "video file" : "document"}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {resourceType === "Video" ? "MP4, WebM, MOV (Max 100 MB)" : "PDF, DOCX, PPTX, ZIP (Max 100 MB)"}
                          </span>
                        </div>
                      )}
                    </label>
                  )}
                </div>
              )}

              {/* Order Index */}
              <div className="flex flex-col gap-1.5 sm:w-36">
                <label className="text-sm font-medium text-foreground">Order Index</label>
                <Input
                  type="number"
                  min={1}
                  value={orderIndex}
                  placeholder="e.g. 1"
                  onChange={(e) => setOrderIndex(e.target.value)}
                  className="h-10 rounded-xl text-sm"
                />
              </div>
            </Card>
          </div>

          {/* Right Sidebar */}
          <div className="flex flex-col gap-6 lg:col-span-4">
            <Card className="rounded-2xl border border-border p-5 shadow-2xs flex flex-col gap-3">
              <h4 className="text-base font-semibold text-foreground">Course Overview</h4>
              <div className="flex flex-col gap-2.5 text-sm">
                {Boolean(courseDetail?.programmeCourseId) && (
                  <>
                    <div className="flex items-start justify-between gap-4 pb-2 border-b border-border/60">
                      <span className="text-xs font-medium text-muted-foreground shrink-0 pt-0.5">Course Code</span>
                      <span className="font-mono font-semibold text-foreground text-right">{courseDetail?.courseCode || "N/A"}</span>
                    </div>
                    <div className="flex items-start justify-between gap-4 pb-2 border-b border-border/60">
                      <span className="text-xs font-medium text-muted-foreground shrink-0 pt-0.5">Department</span>
                      <span className="font-medium text-foreground text-right">{courseDetail?.departmentName || "General Department"}</span>
                    </div>
                  </>
                )}
                <div className="flex items-start justify-between gap-4">
                  <span className="text-xs font-medium text-muted-foreground shrink-0 pt-0.5">Total Modules</span>
                  <span className="font-semibold text-foreground text-right">{modules.length}</span>
                </div>
              </div>
            </Card>

            <Card className="rounded-2xl border border-border p-5 shadow-2xs flex flex-col gap-2.5">
              <h4 className="text-base font-semibold text-foreground">Resource Guidelines</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Resources are directly accessible by enrolled students inside their course learning viewer.
              </p>
              <ul className="text-xs text-muted-foreground list-disc pl-4 space-y-1 mt-1">
                <li>Attach lecture slides, syllabus, and study notes.</li>
                <li>Files are securely hosted on cloud storage.</li>
                <li>External links can point to official documentation or code repositories.</li>
              </ul>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}
