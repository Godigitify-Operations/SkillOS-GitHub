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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { INSTITUTE_COURSES_PATH } from "@/lib/routes";
import { AttachmentType } from "@/services/types/enums";
import { getErrorMessage } from "@/services/errors";
import {
  ALLOWED_RESOURCE_FILE_EXTENSIONS,
  MAX_COURSE_MEDIA_SIZE_BYTES,
} from "@/services/institute-courses-api";
import {
  useCourseContentManagerDetail,
  useCreateCourseResource,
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
}

export function AddResourcePage({ slug }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialModuleId = searchParams.get("moduleId") ?? "";

  const { data: courseDetail } = useCourseContentManagerDetail(slug);
  const createResourceMutation = useCreateCourseResource(slug);
  const uploadMediaMutation = useUploadMedia();

  // Form states
  const [selectedModuleId, setSelectedModuleId] = useState<string>(initialModuleId);
  const [selectedLectureId, setSelectedLectureId] = useState<string>("");
  const [title, setTitle] = useState<string>("");
  const [resourceType, setResourceType] = useState<"File" | "Video" | "ExternalUrl">("File");
  const [resourceUrl, setResourceUrl] = useState<string>("");
  const [uploadedFileName, setUploadedFileName] = useState<string>("");
  const [fileSizeBytes, setFileSizeBytes] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [orderIndex, setOrderIndex] = useState<number>(1);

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
    const ext = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;
    if (!ALLOWED_RESOURCE_FILE_EXTENSIONS.includes(ext)) {
      toast.error(`File format "${ext}" is not permitted.`);
      return;
    }

    try {
      setIsUploading(true);
      const res = await uploadMediaMutation.mutateAsync(file);
      const data = res.data;
      if (data?.url) {
        setResourceUrl(data.url);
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
    setResourceUrl("");
    setUploadedFileName("");
    setFileSizeBytes(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const result = resourceSchema.safeParse({
      moduleId: selectedModuleId,
      lectureId: selectedLectureId && selectedLectureId !== "none" ? selectedLectureId : "",
      title,
      resourceUrl,
    });

    if (!result.success) {
      toast.error(result.error.issues[0]?.message ?? "Please verify the form fields");
      return;
    }

    if (resourceType === "ExternalUrl") {
      const urlResult = externalUrlSchema.safeParse(resourceUrl.trim());
      if (!urlResult.success) {
        toast.error(urlResult.error.issues[0]?.message ?? "Please enter a valid http(s) URL");
        return;
      }
    }

    try {
      const mappedResourceType =
        resourceType === "Video"
          ? AttachmentType.Video
          : resourceType === "ExternalUrl"
          ? AttachmentType.ExternalUrl
          : AttachmentType.File;

      await createResourceMutation.mutateAsync({
        moduleId: selectedModuleId,
        lectureId: selectedLectureId && selectedLectureId !== "none" ? selectedLectureId : null,
        title: title.trim(),
        resourceType: mappedResourceType,
        resourceUrl: resourceUrl.trim(),
        fileSizeBytes,
        orderIndex,
      });

      toast.success("Resource added successfully");
      router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}?tab=resources`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to add resource"));
    }
  };

  const courseTitle = courseDetail?.title || slug;

  return (
    <div className="flex flex-col gap-6">
      {/* Top Header */}
      <div className="flex flex-col gap-3">
        <Link
          href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors w-fit"
        >
          <ArrowLeft className="size-4" />
          <span>Back to Course Manager</span>
        </Link>
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Add Resource
            </h1>
            <Badge
              variant="secondary"
              className="rounded-full bg-brand/10 text-brand font-medium text-xs px-2.5 py-0.5 border-none"
            >
              {courseTitle}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Attach learning documents, slide decks, reference links, and media files to course modules and lectures.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Main Form Fields */}
          <div className="flex flex-col gap-6 lg:col-span-8">
            {/* Target Module & Lecture Card */}
            <Card className="rounded-2xl border border-border p-6 shadow-2xs flex flex-col gap-4">
              <h3 className="text-sm font-bold text-foreground">Target Placement</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Target Module <span className="text-destructive">*</span>
                  </label>
                  <Select
                    value={selectedModuleId}
                    onValueChange={(val) => {
                      setSelectedModuleId(val ?? "");
                      setSelectedLectureId("");
                    }}
                  >
                    <SelectTrigger className="w-full rounded-xl">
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
                  <label className="text-xs font-semibold text-foreground">
                    Target Lecture <span className="text-destructive">*</span>
                  </label>
                  <Select
                    value={selectedLectureId}
                    onValueChange={(val) => setSelectedLectureId(val ?? "")}
                    disabled={!selectedModuleId || lectures.length === 0}
                  >
                    <SelectTrigger className="w-full rounded-xl">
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
              <h3 className="text-sm font-bold text-foreground">Resource Details</h3>

              {/* Resource Title */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Resource Title <span className="text-destructive">*</span>
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Chapter 3 Reference Notes & Formula Sheet"
                  className="rounded-xl"
                  maxLength={300}
                />
              </div>

              {/* Resource Type Selection */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-foreground">
                  Resource Type
                </label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => setResourceType("File")}
                    className={`flex flex-col items-center justify-center p-3.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                      resourceType === "File"
                        ? "border-brand bg-brand/10 text-brand shadow-2xs font-bold"
                        : "border-border/80 bg-muted/20 text-muted-foreground hover:bg-muted/40"
                    }`}
                  >
                    <FileText className="size-5 mb-1.5" />
                    <span>Document / File</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setResourceType("Video")}
                    className={`flex flex-col items-center justify-center p-3.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                      resourceType === "Video"
                        ? "border-brand bg-brand/10 text-brand shadow-2xs font-bold"
                        : "border-border/80 bg-muted/20 text-muted-foreground hover:bg-muted/40"
                    }`}
                  >
                    <Video className="size-5 mb-1.5" />
                    <span>Video / Media</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setResourceType("ExternalUrl")}
                    className={`flex flex-col items-center justify-center p-3.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                      resourceType === "ExternalUrl"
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
                  <label className="text-xs font-semibold text-foreground">
                    External Link URL <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      value={resourceUrl}
                      onChange={(e) => setResourceUrl(e.target.value)}
                      placeholder="https://example.com/documentation or github repository"
                      className="rounded-xl pl-9"
                    />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <label className="text-xs font-semibold text-foreground">
                    Upload File <span className="text-destructive">*</span>
                  </label>

                  {/* Upload Drop Area */}
                  {uploadedFileName ? (
                    <div className="flex items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50/50 p-4 dark:border-emerald-800 dark:bg-emerald-950/20">
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="size-5 text-emerald-600 shrink-0" />
                        <div className="flex flex-col">
                          <span className="text-xs font-semibold text-foreground">{uploadedFileName}</span>
                          <span className="text-[11px] text-muted-foreground">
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
                        accept={resourceType === "Video" ? "video/*" : ".pdf,.doc,.docx,.ppt,.pptx,.txt,.zip"}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileUpload(file);
                        }}
                        disabled={isUploading}
                      />
                      {isUploading ? (
                        <div className="flex flex-col items-center gap-2">
                          <Loader2 className="size-8 text-brand animate-spin" />
                          <span className="text-xs font-medium text-muted-foreground">Uploading file...</span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2">
                          <div className="flex size-10 items-center justify-center rounded-xl bg-brand/10 text-brand">
                            <Upload className="size-5" />
                          </div>
                          <span className="text-xs font-semibold text-foreground">
                            Click to upload or drag & drop {resourceType === "Video" ? "video file" : "document"}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {resourceType === "Video" ? "MP4, WebM, MOV" : "PDF, DOCX, PPTX, ZIP (Max 100MB)"}
                          </span>
                        </div>
                      )}
                    </label>
                  )}
                </div>
              )}

              {/* Order Index */}
              <div className="flex flex-col gap-1.5 sm:w-36">
                <label className="text-xs font-semibold text-foreground">Order Index</label>
                <Input
                  type="number"
                  min={1}
                  value={orderIndex}
                  onChange={(e) => setOrderIndex(parseInt(e.target.value, 10) || 1)}
                  className="rounded-xl"
                />
              </div>
            </Card>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}?tab=resources`)}
                className="rounded-xl text-xs font-semibold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createResourceMutation.isPending || isUploading}
                className="gap-2 rounded-xl bg-brand text-xs font-semibold text-white shadow-2xs hover:bg-brand/90"
              >
                {createResourceMutation.isPending && <Loader2 className="size-3.5 animate-spin" />}
                Add Resource
              </Button>
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="flex flex-col gap-6 lg:col-span-4">
            <Card className="rounded-2xl border border-border p-5 shadow-2xs flex flex-col gap-3">
              <h4 className="text-sm font-bold text-foreground">Course Overview</h4>
              <div className="flex flex-col gap-2.5 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-border/60">
                  <span className="text-muted-foreground">Course Code</span>
                  <span className="font-mono font-semibold text-foreground">{courseDetail?.courseCode || "N/A"}</span>
                </div>
                <div className="flex items-center justify-between pb-2 border-b border-border/60">
                  <span className="text-muted-foreground">Department</span>
                  <span className="font-medium text-foreground">{courseDetail?.departmentName || "General Department"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Total Modules</span>
                  <span className="font-semibold text-foreground">{modules.length}</span>
                </div>
              </div>
            </Card>

            <Card className="rounded-2xl border border-border p-5 shadow-2xs flex flex-col gap-2.5">
              <h4 className="text-sm font-bold text-foreground">Resource Guidelines</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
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
