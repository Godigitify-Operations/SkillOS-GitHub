"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  FileVideo,
  FolderPlus,
  GraduationCap,
  Layers,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCoursesBasePath } from "../hooks/use-courses-base-path";
import {
  formatVideoDurationLabel,
  getVideoDurationSeconds,
} from "../lib/video-duration";
import {
  useCourseContentManagerDetail,
  useCreateCourseModule,
  useUploadMedia,
} from "../hooks/use-institute-courses";
import {
  ALLOWED_LECTURE_VIDEO_EXTENSIONS,
  CreateLectureItemDto,
  MAX_COURSE_MEDIA_SIZE_BYTES,
} from "@/services/institute-courses-api";
import { getErrorMessage } from "@/services/errors";

interface Props {
  slug: string;
}

interface LectureDraft {
  id: string;
  title: string;
  lectureNumber: string;
  durationMinutes: string;
  durationFormatted?: string;
  videoBlob?: string;
  videoFileName?: string;
  isUploading?: boolean;
  uploadProgress?: number;
}

export function AddModulePage({ slug }: Props) {
  const coursesBasePath = useCoursesBasePath();
  const router = useRouter();
  const { data: courseDetail } = useCourseContentManagerDetail(slug);
  const createModuleMutation = useCreateCourseModule(slug);
  const uploadMediaMutation = useUploadMedia();

  // Module state
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [customOrderIndex, setCustomOrderIndex] = useState<string>("");

  // Compute next order index after the last module
  const nextOrderIndex = useMemo(() => {
    if (!courseDetail) return 1;
    const existing = (courseDetail.modules ?? []).filter(
      (m) => m.orderIndex != null && m.orderIndex > 0
    );
    if (existing.length > 0) {
      const maxOrder = Math.max(...existing.map((m) => m.orderIndex));
      return Math.max(maxOrder, existing.length, courseDetail.totalModules || 0) + 1;
    }
    return (courseDetail.totalModules || 0) + 1;
  }, [courseDetail]);

  const parsedCustomOrder = parseInt(customOrderIndex, 10);
  const effectiveOrderIndex = parsedCustomOrder > 0 ? parsedCustomOrder : nextOrderIndex;

  // Lectures draft state
  const [lectures, setLectures] = useState<LectureDraft[]>([
    {
      id: "lecture-1",
      title: "",
      lectureNumber: "",
      durationMinutes: "",
    },
  ]);

  const handleAddLecture = () => {
    const newLecture: LectureDraft = {
      id: `lecture-${Date.now()}`,
      title: "",
      lectureNumber: "",
      durationMinutes: "",
    };
    setLectures((prev) => [...prev, newLecture]);
  };

  const handleRemoveLecture = (id: string) => {
    if (lectures.length === 1) {
      toast.info("A module must have at least one lecture draft.");
      return;
    }
    setLectures((prev) => prev.filter((l) => l.id !== id));
  };

  const handleLectureChange = (id: string, updates: Partial<LectureDraft>) => {
    setLectures((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const handleUploadLectureMedia = async (lectureId: string, file: File) => {
    if (file.size > MAX_COURSE_MEDIA_SIZE_BYTES) {
      toast.error("Video file size exceeds the 100 MB limit.");
      return;
    }
    const ext = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;
    if (!ALLOWED_LECTURE_VIDEO_EXTENSIONS.includes(ext)) {
      toast.error(`Video format "${ext}" is not permitted. Please upload MP4, WebM, or MOV.`);
      return;
    }

    try {
      handleLectureChange(lectureId, { isUploading: true, uploadProgress: 0 });
      const [durationSec, res] = await Promise.all([
        getVideoDurationSeconds(file),
        uploadMediaMutation.mutateAsync({
          file,
          onProgress: (percent) => handleLectureChange(lectureId, { uploadProgress: percent }),
        }),
      ]);
      const data = res.data;
      if (data?.url) {
        const updates: Partial<LectureDraft> = {
          videoBlob: data.url,
          videoFileName: data.fileName || file.name,
          isUploading: false,
        };
        if (durationSec !== null) {
          updates.durationFormatted = formatVideoDurationLabel(durationSec);
          if (durationSec >= 60) {
            updates.durationMinutes = String(Math.round(durationSec / 60));
          }
        }
        handleLectureChange(lectureId, updates);
        toast.success(`Uploaded ${file.name}`);
      }
    } catch (err) {
      handleLectureChange(lectureId, { isUploading: false });
      toast.error(getErrorMessage(err, "Failed to upload media file"));
    }
  };

  const handleMoveLecture = (index: number, direction: "up" | "down") => {
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= lectures.length) return;

    setLectures((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[newIndex];
      copy[newIndex] = temp;
      return copy;
    });
  };

  const handleSave = async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      toast.error("Please enter a module title.");
      return;
    }

    // Validate that at least one lecture has a title
    const invalidLecture = lectures.find((l) => !l.title.trim());
    if (invalidLecture) {
      toast.error("Please provide a title for every lecture in this module.");
      return;
    }

    const payloadLectures: CreateLectureItemDto[] = lectures.map((l, idx) => {
      const parsedDuration = parseInt(l.durationMinutes, 10);
      return {
        title: l.title.trim(),
        lectureNumber: l.lectureNumber.trim() || `${effectiveOrderIndex}.${idx + 1}`,
        durationMinutes: parsedDuration > 0 ? parsedDuration : null,
        durationFormatted: l.durationFormatted || (parsedDuration > 0 ? `${parsedDuration} mins` : null),
        videoBlob: l.videoBlob || null,
        orderIndex: idx + 1,
      };
    });

    try {
      await createModuleMutation.mutateAsync({
        title: trimmedTitle,
        summary: summary.trim() || null,
        orderIndex: parsedCustomOrder > 0 ? parsedCustomOrder : undefined,
        lectures: payloadLectures,
      });

      toast.success("Module and lectures created successfully!");
      router.push(`${coursesBasePath}/${encodeURIComponent(slug)}`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to create module."));
    }
  };

  const isSaving = createModuleMutation.isPending;

  return (
    <div className="flex flex-col gap-6 p-6 lg:p-8 max-w-7xl mx-auto pb-16">
      {/* Top Header & Breadcrumb */}
      <div className="flex flex-col gap-3">
        <Link
          href={`${coursesBasePath}/${encodeURIComponent(slug)}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors w-fit"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to Manage Course</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-brand">
              <FolderPlus className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-foreground">
                  Add Curriculum Module
                </h1>
                <Badge
                  variant="outline"
                  className="text-[11px] font-semibold border-brand/30 text-brand bg-brand/5"
                >
                  {courseDetail?.courseCode ?? "Course"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Define the module structure and upload lectures, videos, and media.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link href={`${coursesBasePath}/${encodeURIComponent(slug)}`}>
              <Button
                type="button"
                variant="outline"
                className="h-9 rounded-xl text-xs font-semibold border-border shadow-2xs hover:bg-muted cursor-pointer"
              >
                Cancel
              </Button>
            </Link>
            <Button
              type="button"
              disabled={isSaving}
              onClick={handleSave}
              className="h-9 rounded-xl bg-brand px-4 text-xs font-semibold text-white shadow-2xs hover:bg-brand/90 cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Check className="size-3.5 mr-1.5" />
                  Save Module & Lectures
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Main Form Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Module & Lectures Builder */}
        <div className="flex flex-col gap-6 lg:col-span-8">
          {/* Card 1: Module Primary Details */}
          <Card className="rounded-2xl border border-border p-6 shadow-2xs flex flex-col gap-5">
            <div className="flex items-center gap-3 pb-3 border-b border-border/60">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <Layers className="size-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">Module Overview</h3>
                <p className="text-[11px] text-muted-foreground">
                  Set the primary title, sequence order, and overview for this curriculum module.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="sm:col-span-3 flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Module Title <span className="text-rose-500">*</span>
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Module 1: Introduction to Cloud Infrastructure"
                  className="h-9 rounded-xl text-xs font-medium"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Order Index
                </label>
                <Input
                  type="number"
                  min={1}
                  value={customOrderIndex}
                  onChange={(e) => setCustomOrderIndex(e.target.value)}
                  placeholder={String(nextOrderIndex)}
                  className="h-9 rounded-xl text-xs font-medium"
                />
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Defaults to the end of the curriculum (Module {nextOrderIndex}).
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-foreground">
                Module Summary
              </label>
              <Textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Brief summary of topics covered in this module..."
                className="rounded-xl text-xs resize-none"
              />
            </div>
          </Card>

          {/* Card 2: Lectures Builder */}
          <Card className="rounded-2xl border border-border p-6 shadow-2xs flex flex-col gap-5">
            <div className="flex items-center justify-between pb-3 border-b border-border/60">
              <div className="flex items-center gap-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                  <FileText className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    Lectures in this Module ({lectures.length})
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Add lectures, specify duration, and upload lecture videos or learning media.
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddLecture}
                className="h-8 gap-1.5 rounded-xl border-border text-xs font-semibold hover:border-brand hover:text-brand"
              >
                <Plus className="size-3.5" />
                Add Lecture
              </Button>
            </div>

            {/* Lecture Cards List */}
            <div className="flex flex-col gap-4">
              {lectures.map((lecture, index) => (
                <div
                  key={lecture.id}
                  className="flex flex-col gap-4 rounded-xl border border-border/80 bg-muted/15 p-4 transition-all"
                >
                  {/* Lecture Header Row */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="flex size-6 items-center justify-center rounded-full bg-brand/10 text-[11px] font-bold text-brand">
                        {index + 1}
                      </span>
                      <span className="text-xs font-bold text-foreground">
                        {lecture.title || `Untitled Lecture ${index + 1}`}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 text-muted-foreground">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMoveLecture(index, "up")}
                        className="p-1 rounded hover:bg-muted disabled:opacity-30 cursor-pointer"
                        title="Move Up"
                      >
                        <ChevronUp className="size-4" />
                      </button>
                      <button
                        type="button"
                        disabled={index === lectures.length - 1}
                        onClick={() => handleMoveLecture(index, "down")}
                        className="p-1 rounded hover:bg-muted disabled:opacity-30 cursor-pointer"
                        title="Move Down"
                      >
                        <ChevronDown className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveLecture(lecture.id)}
                        className="p-1 rounded text-destructive/80 hover:bg-destructive/10 hover:text-destructive cursor-pointer ml-1"
                        title="Delete Lecture"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>

                  {/* Lecture Title & Number */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-semibold text-foreground">
                        Lecture #
                      </label>
                      <Input
                        value={lecture.lectureNumber}
                        onChange={(e) =>
                          handleLectureChange(lecture.id, { lectureNumber: e.target.value })
                        }
                        placeholder={`${effectiveOrderIndex}.${index + 1}`}
                        className="h-8 rounded-lg text-xs font-mono font-medium"
                      />
                    </div>
                    <div className="sm:col-span-3 flex flex-col gap-1">
                      <label className="text-[11px] font-semibold text-foreground">
                        Lecture Title <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        value={lecture.title}
                        onChange={(e) =>
                          handleLectureChange(lecture.id, { title: e.target.value })
                        }
                        placeholder="e.g. Asynchronous JavaScript & Promises"
                        className="h-8 rounded-lg text-xs font-medium"
                      />
                    </div>
                  </div>

                  {/* Duration */}
                  <div className="flex flex-col gap-1 sm:max-w-xs">
                    <label className="text-[11px] font-semibold text-foreground flex items-center gap-1.5">
                      <Clock className="size-3 text-muted-foreground" />
                      Duration (Minutes)
                    </label>
                    <Input
                      type="number"
                      min={1}
                      value={lecture.durationMinutes}
                      onChange={(e) =>
                        handleLectureChange(lecture.id, {
                          durationMinutes: e.target.value,
                        })
                      }
                      placeholder="e.g. 30"
                      className="h-8 rounded-lg text-xs font-medium"
                    />
                  </div>

                  {/* Video / Media Upload (NO URL, DIRECT UPLOAD) */}
                  <div className="flex flex-col gap-2 rounded-xl border border-dashed border-border/90 p-3.5 bg-background/60">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        <Video className="size-3.5 text-brand" />
                        Video / Lecture Media Upload
                      </span>
                      {lecture.videoBlob && (
                        <Badge
                          variant="secondary"
                          className="bg-emerald-500/10 text-emerald-600 text-[10px] font-semibold border-none"
                        >
                          Media Attached
                        </Badge>
                      )}
                    </div>

                    {lecture.videoBlob ? (
                      <div className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-border bg-muted/30">
                        <div className="flex items-center gap-2 overflow-hidden">
                          <FileVideo className="size-4 shrink-0 text-brand" />
                          <span className="text-xs font-medium text-foreground truncate">
                            {lecture.videoFileName || "Uploaded Media"}
                          </span>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            handleLectureChange(lecture.id, {
                              videoBlob: undefined,
                              videoFileName: undefined,
                              durationFormatted: undefined,
                            })
                          }
                          className="h-7 px-2 text-[11px] text-destructive hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                        >
                          <X className="size-3 mr-1" />
                          Remove
                        </Button>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <p className="text-[11px] text-muted-foreground">
                          Upload video lecture (.mp4, .webm, .mov) or presentation media directly.
                        </p>
                        <div className="flex items-center gap-3">
                          <label className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-brand/10 px-3 text-xs font-semibold text-brand hover:bg-brand/20 cursor-pointer transition-colors">
                            <UploadCloud className="size-3.5" />
                            <span>Choose Video / Media</span>
                            <input
                              type="file"
                              accept="video/*,application/pdf,application/zip"
                              disabled={lecture.isUploading}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleUploadLectureMedia(lecture.id, file);
                                }
                              }}
                              className="hidden"
                            />
                          </label>
                          {lecture.isUploading && (
                            <div className="flex items-center gap-1.5 text-xs text-brand font-medium">
                              <Loader2 className="size-3.5 animate-spin" />
                              Uploading media file... {lecture.uploadProgress ?? 0}%
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleAddLecture}
              className="w-full gap-2 rounded-xl border-dashed border-border py-4 text-xs font-semibold text-brand hover:border-brand hover:bg-brand/5 cursor-pointer"
            >
              <Plus className="size-4" />
              Add Another Lecture
            </Button>
          </Card>
        </div>

        {/* Right Column (4 cols): Course Context & Tips */}
        <div className="flex flex-col gap-6 lg:col-span-4">
          <Card className="rounded-2xl border border-border p-5 shadow-2xs flex flex-col gap-4">
            <div className="flex items-center gap-2 pb-2 border-b border-border/60">
              <GraduationCap className="size-4 text-brand" />
              <h4 className="text-sm font-bold text-foreground">Course Overview</h4>
            </div>

            <div className="flex flex-col gap-2.5 text-xs">
              <div className="flex justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">Course</span>
                <span className="font-semibold text-foreground truncate max-w-[180px]">
                  {courseDetail?.title ?? slug}
                </span>
              </div>
              {(courseDetail?.semester ?? 0) > 0 && (
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground">Semester</span>
                  <span className="font-semibold text-foreground">
                    Semester {courseDetail?.semester}
                  </span>
                </div>
              )}
              <div className="flex justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">Existing Modules</span>
                <span className="font-semibold text-foreground">
                  {courseDetail?.totalModules ?? 0}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-muted-foreground">Interactive Labs</span>
                <span className="font-semibold text-brand">
                  {courseDetail?.totalLabs ?? 0}
                </span>
              </div>
            </div>
          </Card>

          <Card className="rounded-2xl border border-border p-5 shadow-2xs flex flex-col gap-3 bg-brand/5 border-brand/20">
            <div className="flex items-center gap-2 text-brand">
              <Sparkles className="size-4" />
              <h4 className="text-sm font-bold">Curriculum Guidelines</h4>
            </div>
            <ul className="list-disc list-inside text-xs text-muted-foreground space-y-1.5 leading-relaxed">
              <li>Each module groups lectures into a clear learning outcome.</li>
              <li>You can attach video files directly without requiring external URLs.</li>
              <li>Once created, you can attach Coding Labs and Graded Assignments directly to this module.</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
