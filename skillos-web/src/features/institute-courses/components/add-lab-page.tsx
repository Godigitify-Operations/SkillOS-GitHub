"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Code2,
  Eye,
  FileText,
  FileUp,
  Link2,
  Paperclip,
  Pencil,
  Plus,
  Trash2,
  Trophy,
  Video,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { getErrorMessage } from "@/services/errors";
import { INSTITUTE_COURSES_PATH } from "@/lib/routes";
import { RichTextEditor } from "@/components/shared/rich-text-editor";
import { useCourseContentManagerDetail, useCreateCourseLab } from "../hooks/use-institute-courses";

interface Props {
  slug: string;
}

interface AttachmentItem {
  id: string;
  title: string;
  type: "File" | "Video" | "ExternalUrl";
  url: string;
  fileSizeBytes?: number;
  sizeFormatted?: string;
  fileName?: string;
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
}

interface StarterFileItem {
  id: string;
  fileName: string;
  content: string;
  isReadOnly: boolean;
}

export function AddLabPage({ slug }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editLabId = searchParams.get("labId") || undefined;
  const initialModuleId = searchParams.get("moduleId") || undefined;
  const initialLessonId = searchParams.get("lessonId") || undefined;

  const isEditing = Boolean(editLabId);

  const { data: courseDetail } = useCourseContentManagerDetail(slug);
  const modules = courseDetail?.modules || [];

  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    initialModuleId || ""
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    initialLessonId || ""
  );

  const createLabMutation = useCreateCourseLab(slug);

  const activeModuleId = selectedModuleId || (modules[0]?.moduleId ? String(modules[0].moduleId) : "");
  const currentModule = modules.find((m) => String(m.moduleId) === activeModuleId) || modules[0];
  const moduleLessons = (currentModule?.lessons && currentModule.lessons.length > 0)
    ? currentModule.lessons
    : currentModule?.labs || [];

  const activeModuleTitle = currentModule?.title || (modules.length === 0 ? "Loading modules..." : "Select Module");

  const activeLesson = moduleLessons.find((l) => String(l.lessonId) === selectedLessonId);
  const activeLessonNumber = activeLesson
    ? ("labNumber" in activeLesson ? activeLesson.labNumber : (activeLesson as { lessonNumber?: string }).lessonNumber ?? "")
    : "";
  const activeLessonTitle = !selectedLessonId
    ? "Select Lesson"
    : selectedLessonId === "new"
    ? "+ Create New Lesson for this Lab"
    : activeLesson
    ? `${activeLessonNumber ? `${activeLessonNumber}: ` : ""}${activeLesson.title}`
    : "Select Lesson";

  // Form State
  const [labId, setLabId] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<"Guided" | "Practice" | "Project">("Guided");
  const [shortDescription, setShortDescription] = useState("");
  const [labContent, setLabContent] = useState("");

  // Attachments & References
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [isAttachmentDialogOpen, setIsAttachmentDialogOpen] = useState(false);
  const [attMode, setAttMode] = useState<"file" | "url">("file");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [newAttTitle, setNewAttTitle] = useState("");
  const [newAttType, setNewAttType] = useState<"File" | "Video" | "ExternalUrl">("File");
  const [newAttUrl, setNewAttUrl] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Code Workspace
  const [runtimeLanguage, setRuntimeLanguage] = useState("javascript");
  const [hasStarterCode, setHasStarterCode] = useState(false);
  const [starterFiles, setStarterFiles] = useState<StarterFileItem[]>([]);

  // Submission & Grading
  const [submissionType, setSubmissionType] = useState<string>("Code");
  const [totalPoints, setTotalPoints] = useState<number>(100);

  // Visibility & Schedule
  const [visibility, setVisibility] = useState<string>("VisibleToStudents");
  const [isScheduled, setIsScheduled] = useState(false);
  const [availableFrom, setAvailableFrom] = useState<Date | undefined>(undefined);
  const [availableUntil, setAvailableUntil] = useState<Date | undefined>(undefined);

  // Dialogs
  const [isFileDialogOpen, setIsFileDialogOpen] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [newFileContent, setNewFileContent] = useState("");

  // When editing, populate existing lab details from courseDetail
  const hasInitializedRef = useRef(false);
  useEffect(() => {
    if (!courseDetail || hasInitializedRef.current) return;

    if (isEditing && editLabId) {
      for (const mod of courseDetail.modules) {
        const foundLab = mod.labs.find((l) => l.labId === editLabId);
        if (foundLab) {
          hasInitializedRef.current = true;
          const labData = foundLab as unknown as Record<string, unknown>;
          const labContentVal = typeof labData.labContent === "string" ? labData.labContent : "";
          const runtimeLangVal = typeof labData.runtimeLanguage === "string" ? labData.runtimeLanguage.toLowerCase() : "";
          const atts: AttachmentItem[] = [];
          if (Array.isArray(labData.attachments)) {
            for (const item of labData.attachments) {
              if (item && typeof item === "object") {
                const a = item as Record<string, unknown>;
                const fileSizeBytes = typeof a.fileSizeBytes === "number" ? a.fileSizeBytes : undefined;
                atts.push({
                  id: typeof a.id === "string" ? a.id : `att-${Date.now()}-${Math.random()}`,
                  title: typeof a.title === "string" ? a.title : "",
                  type: (a.type === "Video" || a.type === "ExternalUrl") ? a.type : "File",
                  url: typeof a.url === "string" ? a.url : "",
                  fileSizeBytes,
                  sizeFormatted: fileSizeBytes ? formatBytes(fileSizeBytes) : undefined,
                });
              }
            }
          }

          const sFiles: StarterFileItem[] = [];
          if (foundLab.starterFiles && foundLab.starterFiles.length > 0) {
            for (const sf of foundLab.starterFiles) {
              sFiles.push({
                id: sf.id || `sf-${Date.now()}-${Math.random()}`,
                fileName: sf.fileName,
                content: sf.content ?? "",
                isReadOnly: sf.isReadOnly,
              });
            }
          }

          const isLessonNumber = /^\d+(\.\d+)+$/.test(foundLab.labNumber || "");
          const actualCode = isLessonNumber ? "" : (foundLab.labNumber || "");

          queueMicrotask(() => {
            setSelectedModuleId(String(mod.moduleId));
            setSelectedLessonId(String(foundLab.lessonId));
            setTitle(foundLab.title);
            setLabId(actualCode);
            if (foundLab.type === "Practice" || foundLab.type === "Project" || foundLab.type === "Guided") {
              setCategory(foundLab.type);
            }
            if (foundLab.points) {
              setTotalPoints(foundLab.points);
            }
            if (labContentVal) {
              setLabContent(labContentVal);
            }
            if (runtimeLangVal) {
              setRuntimeLanguage(runtimeLangVal);
            }
            if (sFiles.length > 0) {
              setHasStarterCode(true);
              setStarterFiles(sFiles);
            }
            if (atts.length > 0) {
              setAttachments(atts);
            }
          });
          break;
        }
      }
    } else if (initialLessonId) {
      for (const mod of courseDetail.modules) {
        const foundLesson = (mod.lessons || []).find((l) => String(l.lessonId) === initialLessonId);
        if (foundLesson) {
          hasInitializedRef.current = true;
          queueMicrotask(() => {
            setSelectedModuleId(String(mod.moduleId));
            setSelectedLessonId(String(foundLesson.lessonId));
            setLabId("");
          });
          break;
        }
      }
    }
  }, [courseDetail, isEditing, editLabId, initialLessonId]);




  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    if (!newAttTitle.trim()) {
      setNewAttTitle(file.name);
    }
  };

  const handleAddAttachment = () => {
    if (attMode === "file") {
      if (!selectedFile) {
        toast.error("Please choose a file to attach.");
        return;
      }
      const titleToUse = newAttTitle.trim() || selectedFile.name;
      const fakeBlobUrl = URL.createObjectURL(selectedFile);
      const newAtt: AttachmentItem = {
        id: `att-${Date.now()}`,
        title: titleToUse,
        fileName: selectedFile.name,
        type: "File",
        url: fakeBlobUrl,
        fileSizeBytes: selectedFile.size,
        sizeFormatted: formatBytes(selectedFile.size),
      };
      setAttachments((prev) => [...prev, newAtt]);
      setSelectedFile(null);
      setNewAttTitle("");
      setIsAttachmentDialogOpen(false);
      toast.success(`Attached '${titleToUse}'.`);
    } else {
      if (!newAttTitle.trim()) {
        toast.error("Please enter a title for the reference.");
        return;
      }
      if (!newAttUrl.trim()) {
        toast.error("Please enter a URL.");
        return;
      }
      const newAtt: AttachmentItem = {
        id: `att-${Date.now()}`,
        title: newAttTitle.trim(),
        type: newAttType,
        url: newAttUrl.trim(),
        sizeFormatted: undefined,
      };
      setAttachments((prev) => [...prev, newAtt]);
      setNewAttTitle("");
      setNewAttUrl("");
      setIsAttachmentDialogOpen(false);
      toast.success(`Reference '${newAtt.title}' added.`);
    }
  };



  const handleAddStarterFile = () => {
    if (!newFileName.trim()) {
      toast.error("Please enter a file name (e.g. style.css).");
      return;
    }
    const newFile: StarterFileItem = {
      id: `sf-${Date.now()}`,
      fileName: newFileName.trim(),
      content: newFileContent,
      isReadOnly: false,
    };
    setStarterFiles((prev) => [...prev, newFile]);
    setNewFileName("");
    setNewFileContent("");
    setIsFileDialogOpen(false);
    toast.success(`Starter file '${newFile.fileName}' added.`);
  };

  const handleRemoveStarterFile = (id: string) => {
    setStarterFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleSave = async (redirectBack = true) => {
    if (!labId.trim()) {
      toast.error("Please enter a Lab Code (e.g. LAB-101).");
      return;
    }

    if (!title.trim()) {
      toast.error("Please enter a lab title.");
      return;
    }

    if (!selectedLessonId) {
      toast.error("Please select a lesson or create a new lesson for this lab.");
      return;
    }

    if (isScheduled && availableFrom && availableUntil && availableUntil <= availableFrom) {
      toast.error("The 'To' date must be later than the 'From' date.");
      return;
    }

    try {
      await createLabMutation.mutateAsync({
        courseSlug: slug,
        moduleId: activeModuleId || undefined,
        lessonId: selectedLessonId === "new" ? undefined : selectedLessonId,
        labCode: labId,
        title: title.trim(),
        shortDescription: shortDescription.trim() || undefined,
        category,
        labContent: labContent.trim(),
        submissionType,
        runtimeLanguage: category === "Guided" ? undefined : runtimeLanguage,
        totalPoints,
        passPoints: Math.round(totalPoints * 0.7),
        visibility,
        isScheduled,
        availableFrom: isScheduled && availableFrom ? availableFrom.toISOString() : null,
        availableUntil: isScheduled && availableUntil ? availableUntil.toISOString() : null,
        hasStarterCode,
        starterFiles: hasStarterCode
          ? starterFiles.map((sf, idx) => ({
              fileName: sf.fileName,
              content: sf.content,
              isReadOnly: sf.isReadOnly,
              orderIndex: idx + 1,
            }))
          : [],
        attachments: attachments.map((att, idx) => ({
          title: att.title,
          type: att.type,
          url: att.url,
          fileSizeBytes: att.fileSizeBytes ?? null,
          orderIndex: idx + 1,
        })),
      });

      toast.success("Lab saved successfully!");
      if (redirectBack) {
        router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save lab. Please check inputs and try again."));
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-16">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}`}
            className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
            <Code2 className="size-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {isEditing ? "Edit Lab (Module)" : "Add Lab (Module)"}
            </h1>
            <p className="text-xs text-muted-foreground sm:text-sm">
              {isEditing
                ? "Update coding lab learning content, instructions, and submission settings."
                : "Create a coding lab with learning content, instructions, and submission settings."}
            </p>
          </div>
        </div>

        {/* Header Right Actions */}
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
            <Check className="size-3.5 text-emerald-600" />
            Auto-saved 2s ago
          </span>

          <Button
            variant="outline"
            size="sm"
            onClick={() => toast.info("Opening student preview...")}
            className="h-9 gap-1.5 rounded-xl border-border bg-card text-xs font-semibold text-foreground hover:bg-muted/60"
          >
            <Eye className="size-3.5 text-muted-foreground" />
            Preview
          </Button>

          <DropdownMenu>
            <div className="inline-flex rounded-xl shadow-2xs">
              <Button
                size="sm"
                disabled={createLabMutation.isPending}
                onClick={() => handleSave(true)}
                className="h-9 gap-1.5 rounded-l-xl rounded-r-none bg-brand px-4 text-xs font-semibold text-white hover:bg-brand/90"
              >
                {createLabMutation.isPending ? "Saving..." : "Save & Close"}
              </Button>
              <DropdownMenuTrigger
                aria-label="Save options"
                className="inline-flex h-9 items-center justify-center rounded-r-xl rounded-l-none border-l border-white/20 bg-brand px-2 text-white hover:bg-brand/90 cursor-pointer"
              >
                <ChevronDown className="size-3.5" />
              </DropdownMenuTrigger>
            </div>
            <DropdownMenuContent align="end" className="w-48 rounded-xl p-1.5">
              <DropdownMenuItem
                onClick={() => handleSave(false)}
                className="gap-2 rounded-lg text-xs font-medium cursor-pointer"
              >
                <Check className="size-3.5 text-brand" />
                <span>Save & Continue</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setVisibility("Draft");
                  handleSave(true);
                }}
                className="gap-2 rounded-lg text-xs font-medium cursor-pointer"
              >
                <Clock className="size-3.5 text-muted-foreground" />
                <span>Save as Draft</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Main Grid: Left Column (Content & Details) + Right Column (Workspace & Grading) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column (8 cols) */}
        <div className="flex flex-col gap-6 lg:col-span-8">
          {/* Card 1: Basic Details */}
          <Card className="rounded-2xl border border-border p-5 shadow-2xs">
            {/* Card Header */}
            <div className="flex items-center justify-between pb-4 border-b border-border/60">
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                  <FileText className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">Basic Details</h3>
                  <p className="text-xs text-muted-foreground">
                    Set the lab title, type and a short description.
                  </p>
                </div>
              </div>

              <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-md bg-muted text-muted-foreground border border-border">
                {labId ? `Code: ${labId}` : "Code: Required"}
              </span>
            </div>

            {/* Fields */}
            <div className="mt-4 flex flex-col gap-4">
              {/* Module & Lesson Selection (Lessons schema connection) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Module <span className="text-rose-500">*</span>
                  </label>
                  <Select
                    value={activeModuleId || "default"}
                    onValueChange={(val) => {
                      setSelectedModuleId(val || "");
                      setSelectedLessonId("");
                    }}
                  >
                    <SelectTrigger className="h-9 w-full rounded-xl text-xs font-medium">
                      <SelectValue placeholder="Select Module">
                        {activeModuleTitle}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {modules.map((m) => (
                        <SelectItem key={m.moduleId} value={String(m.moduleId)}>
                          {m.title}
                        </SelectItem>
                      ))}
                      {modules.length === 0 && (
                        <SelectItem value="default">Module 1: General Modules</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Lesson <span className="text-rose-500">*</span>
                  </label>
                  <Select
                    value={selectedLessonId}
                    onValueChange={(val) => setSelectedLessonId(val || "")}
                  >
                    <SelectTrigger className="h-9 w-full rounded-xl text-xs font-medium">
                      <SelectValue placeholder="Select Lesson">
                        <span className={!selectedLessonId ? "text-muted-foreground font-normal" : "text-foreground font-medium"}>
                          {activeLessonTitle}
                        </span>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="new">
                        <span className="font-semibold text-brand">+ Create New Lesson for this Lab</span>
                      </SelectItem>
                      {moduleLessons.map((l) => {
                        const num = "labNumber" in l ? l.labNumber : (l as { lessonNumber?: string }).lessonNumber ?? "";
                        return (
                          <SelectItem key={l.lessonId} value={String(l.lessonId)}>
                            {num ? `${num}: ` : ""}{l.title}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Lab Code & Lab Title */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex flex-col gap-1.5 sm:col-span-1">
                  <label className="text-xs font-semibold text-foreground">
                    Lab Code <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    value={labId}
                    onChange={(e) => setLabId(e.target.value)}
                    placeholder="e.g. LAB-101"
                    className="h-9 rounded-xl text-xs font-mono font-medium"
                  />
                </div>
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="text-xs font-semibold text-foreground">
                    Lab Title <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Build a Responsive Landing Page"
                    className="h-9 rounded-xl text-xs font-medium"
                  />
                </div>
              </div>

              {/* Lab Type */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Lab Type <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCategory("Guided")}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                      category === "Guided"
                        ? "bg-brand text-white border-brand shadow-2xs"
                        : "bg-card text-muted-foreground border-border hover:bg-muted/60"
                    }`}
                  >
                    <BookOpen className="size-3.5" />
                    Guided
                  </button>

                  <button
                    type="button"
                    onClick={() => setCategory("Practice")}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                      category === "Practice"
                        ? "bg-brand text-white border-brand shadow-2xs"
                        : "bg-card text-muted-foreground border-border hover:bg-muted/60"
                    }`}
                  >
                    <Code2 className="size-3.5" />
                    Practice
                  </button>

                  <button
                    type="button"
                    onClick={() => setCategory("Project")}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                      category === "Project"
                        ? "bg-brand text-white border-brand shadow-2xs"
                        : "bg-card text-muted-foreground border-border hover:bg-muted/60"
                    }`}
                  >
                    <Trophy className="size-3.5" />
                    Project
                  </button>
                </div>
              </div>

              {/* Short Description */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Short Description
                </label>
                <Textarea
                  value={shortDescription}
                  maxLength={200}
                  rows={2}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="Provide a brief one-line overview of this lab..."
                  className="rounded-xl text-xs resize-none"
                />
                <span className="text-right text-[11px] text-muted-foreground">
                  {shortDescription.length} / 200
                </span>
              </div>
            </div>
          </Card>

          {/* Card 2: Lab Content */}
          <Card className="rounded-2xl border border-border p-5 shadow-2xs">
            {/* Card Header */}
            <div className="flex items-center gap-3 pb-4 border-b border-border/60">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <FileText className="size-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">Lab Content</h3>
                <p className="text-xs text-muted-foreground">
                  Add structured learning content for this lab.
                </p>
              </div>
            </div>

            {/* TipTap RichTextEditor (as in GetScholify) */}
            <div className="mt-4 [&_.tiptap_h2]:text-brand [&_.tiptap_h3]:text-brand">
              <RichTextEditor
                value={labContent}
                onChange={setLabContent}
                title={title || "Lab Content"}
                profile="article"
                ariaLabel="Lab Content"
                className="rounded-xl overflow-hidden border border-border shadow-2xs"
              />
            </div>

            {/* Attachments & References */}
            <div className="mt-5 pt-4 border-t border-border/60 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                  <Paperclip className="size-3.5 text-muted-foreground" />
                  <span>Attachments &amp; References</span>
                </div>
                <span className="text-[11px] text-muted-foreground">
                  Attached files are saved to lab resources
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {attachments.length === 0 && (
                  <span className="text-xs text-muted-foreground italic mr-2">
                    No attachments added yet.
                  </span>
                )}
                {attachments.map((att) => {
                  const isPdf = att.type === "File";
                  const isVideo = att.type === "Video";

                  return (
                    <div
                      key={att.id}
                      className="inline-flex items-center gap-2.5 rounded-xl border border-border/80 bg-card px-3 py-1.5 text-xs font-medium shadow-2xs hover:bg-muted/30 transition-colors"
                    >
                      {isPdf ? (
                        <div className="flex size-7 items-center justify-center rounded-lg bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 font-bold text-[10px]">
                          PDF
                        </div>
                      ) : isVideo ? (
                        <div className="flex size-7 items-center justify-center rounded-lg bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400">
                          <Video className="size-3.5" />
                        </div>
                      ) : (
                        <div className="flex size-7 items-center justify-center rounded-lg bg-sky-100 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                          <Link2 className="size-3.5" />
                        </div>
                      )}

                      <div className="flex flex-col text-left">
                        <span className="font-semibold text-foreground text-xs leading-tight">
                          {att.title}
                        </span>
                        {att.sizeFormatted && (
                          <span className="text-[11px] text-muted-foreground">
                            {att.sizeFormatted}
                          </span>
                        )}
                        {att.url && !att.sizeFormatted && (
                          <span className="text-[11px] text-muted-foreground line-clamp-1 max-w-[180px]">
                            {att.url}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== att.id))}
                        className="ml-1 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer transition-colors"
                        aria-label={`Remove ${att.title}`}
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setNewAttTitle("");
                    setNewAttUrl("");
                    setAttMode("file");
                    setIsAttachmentDialogOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-brand/60 px-3.5 py-1.5 text-xs font-semibold text-brand hover:border-brand hover:bg-brand/5 cursor-pointer transition-colors shadow-2xs"
                >
                  <Plus className="size-3.5" />
                  Add More
                </button>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column (4 cols) */}
        <div className="flex flex-col gap-6 lg:col-span-4">
          {/* Card 3: Code Workspace (Optional) */}
          <Card className="rounded-2xl border border-border p-5 shadow-2xs">
            <div className="flex items-center gap-3 pb-3 border-b border-border/60">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <Code2 className="size-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">Code Workspace</h3>
                <p className="text-[11px] text-muted-foreground">
                  (Optional) Provide starter code or setup for the lab.
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3">
              {/* Runtime Language Selector (only for Practice and Project Labs) */}
              {(category === "Practice" || category === "Project") && (
                <div className="flex flex-col gap-1.5 pb-3 border-b border-border/60">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-foreground">
                      Runtime Language
                    </label>
                    <span className="text-[10px] text-brand bg-brand/10 px-2 py-0.5 rounded-full font-semibold">
                      {category}
                    </span>
                  </div>
                  <Select
                    value={runtimeLanguage}
                    onValueChange={(val) => setRuntimeLanguage(val || "javascript")}
                  >
                    <SelectTrigger className="h-9 w-full rounded-xl text-xs font-medium">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="javascript">JavaScript (Node.js)</SelectItem>
                      <SelectItem value="typescript">TypeScript</SelectItem>
                      <SelectItem value="python">Python 3</SelectItem>
                      <SelectItem value="java">Java</SelectItem>
                      <SelectItem value="csharp">C# (.NET)</SelectItem>
                      <SelectItem value="cpp">C++</SelectItem>
                      <SelectItem value="htmlcssjs">HTML / CSS / JS</SelectItem>
                      <SelectItem value="sql">SQL</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Toggle Row */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">
                  Include Starter Code
                </span>
                <Switch
                  checked={hasStarterCode}
                  onCheckedChange={(checked) => setHasStarterCode(Boolean(checked))}
                />
              </div>

              {hasStarterCode && (
                <div className="flex flex-col gap-2 mt-1">
                  {starterFiles.length === 0 && (
                    <span className="text-xs text-muted-foreground italic py-1">
                      No starter files added yet.
                    </span>
                  )}
                  {starterFiles.map((file) => (
                    <div
                      key={file.id}
                      className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 font-mono font-medium text-foreground">
                        <Code2 className="size-3.5 text-brand" />
                        <span>{file.fileName}</span>
                      </div>
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <button
                          type="button"
                          onClick={() => toast.info(`Viewing code for ${file.fileName}`)}
                          className="p-1 hover:text-foreground cursor-pointer"
                        >
                          <Pencil className="size-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveStarterFile(file.id)}
                          className="p-1 hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => setIsFileDialogOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-border py-2 text-xs font-semibold text-brand hover:border-brand/60 hover:bg-brand/5 cursor-pointer transition-colors"
                  >
                    <Plus className="size-3.5" />
                    Add Another File
                  </button>
                </div>
              )}
            </div>
          </Card>

          {/* Card 4: Submission & Grading */}
          <Card className="rounded-2xl border border-border p-5 shadow-2xs">
            <div className="flex items-center gap-3 pb-3 border-b border-border/60">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <Trophy className="size-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">Submission & Grading</h3>
                <p className="text-[11px] text-muted-foreground">
                  How students will submit and get graded.
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Submission Type
                </label>
                <Select
                  value={submissionType}
                  onValueChange={(val) => setSubmissionType(val || "Code")}
                >
                  <SelectTrigger className="h-9 w-full rounded-xl text-xs font-medium">
                    <SelectValue>
                      {submissionType === "Code"
                        ? "Code Submission"
                        : submissionType === "File"
                        ? "File Upload"
                        : "External Link"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Code">Code Submission</SelectItem>
                    <SelectItem value="File">File Upload</SelectItem>
                    <SelectItem value="Link">External Link</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Total Points
                </label>
                <Input
                  type="number"
                  value={totalPoints}
                  min={1}
                  onChange={(e) => setTotalPoints(Number(e.target.value) || 0)}
                  className="h-9 rounded-xl text-xs font-medium"
                />
              </div>
            </div>
          </Card>

          {/* Card 5: Visibility & Schedule */}
          <Card className="rounded-2xl border border-border p-5 shadow-2xs">
            <div className="flex items-center gap-3 pb-3 border-b border-border/60">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <Calendar className="size-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">Visibility & Schedule</h3>
                <p className="text-[11px] text-muted-foreground">
                  Control when and to whom this lab is visible.
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3.5">
              {/* Visibility Select */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-foreground">Visibility</label>
                <Select
                  value={visibility}
                  onValueChange={(val) => setVisibility(val || "VisibleToStudents")}
                >
                  <SelectTrigger className="h-9 w-full rounded-xl text-xs font-medium">
                    <SelectValue>
                      {visibility === "VisibleToStudents" && (
                        <span className="flex items-center gap-1.5">
                          <Eye className="size-3.5 text-brand" />
                          Visible to Students
                        </span>
                      )}
                      {visibility === "Draft" && "Draft"}
                      {visibility === "Hidden" && "Hidden"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="VisibleToStudents">
                      <span className="flex items-center gap-1.5">
                        <Eye className="size-3.5 text-brand" />
                        Visible to Students
                      </span>
                    </SelectItem>
                    <SelectItem value="Draft">Draft</SelectItem>
                    <SelectItem value="Hidden">Hidden</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Schedule Availability Checkbox */}
              <div className="flex items-center gap-2 pt-1">
                <Checkbox
                  id="schedule-check"
                  checked={isScheduled}
                  onCheckedChange={(checked) => setIsScheduled(Boolean(checked))}
                />
                <label
                  htmlFor="schedule-check"
                  className="text-xs font-semibold text-foreground cursor-pointer"
                >
                  Schedule Availability
                </label>
              </div>

              {/* Date Inputs */}
              {isScheduled && (
                <div className="flex flex-col gap-2.5 pt-1">
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] text-muted-foreground font-medium">From</span>
                    <DatePicker
                      date={availableFrom}
                      onDateChange={setAvailableFrom}
                      placeholder="Select start date"
                      className="h-9 rounded-xl text-xs font-medium"
                      clearable
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] text-muted-foreground font-medium">To</span>
                    <DatePicker
                      date={availableUntil}
                      onDateChange={setAvailableUntil}
                      minDate={availableFrom}
                      placeholder="Select end date"
                      className="h-9 rounded-xl text-xs font-medium"
                      clearable
                    />
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Attachment Dialog Modal */}
      <Dialog open={isAttachmentDialogOpen} onOpenChange={setIsAttachmentDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Add Attachment / Reference</DialogTitle>
            <DialogDescription className="text-xs">
              Attach a PDF, DOC guide, or an external reference link for this lab.
            </DialogDescription>
          </DialogHeader>

          {/* Mode Switcher */}
          <div className="flex rounded-xl bg-muted/60 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setAttMode("file")}
              className={cn(
                "flex-1 py-1.5 rounded-lg transition-all cursor-pointer text-center",
                attMode === "file" ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
              )}
            >
              Upload Document / File
            </button>
            <button
              type="button"
              onClick={() => setAttMode("url")}
              className={cn(
                "flex-1 py-1.5 rounded-lg transition-all cursor-pointer text-center",
                attMode === "url" ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
              )}
            >
              External Link / Video
            </button>
          </div>

          <div className="flex flex-col gap-3 py-1 text-xs">
            {attMode === "file" ? (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.zip"
                  className="sr-only"
                  onChange={handleFileChange}
                />
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border p-5 text-center cursor-pointer hover:border-brand/60 hover:bg-brand/5 transition-colors"
                >
                  <div className="flex size-10 items-center justify-center rounded-xl bg-brand/10 text-brand">
                    <FileUp className="size-5" />
                  </div>
                  {selectedFile ? (
                    <div className="flex flex-col items-center">
                      <span className="font-semibold text-foreground text-xs">{selectedFile.name}</span>
                      <span className="text-[11px] text-muted-foreground">{formatBytes(selectedFile.size)}</span>
                      <span className="mt-1 text-[11px] text-brand font-medium">Click to change file</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center">
                      <span className="font-semibold text-foreground text-xs">Click to browse file</span>
                      <span className="text-[11px] text-muted-foreground">PDF, DOC, DOCX, PPT, ZIP (Max 15MB)</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-semibold">Display Title</label>
                  <Input
                    value={newAttTitle}
                    onChange={(e) => setNewAttTitle(e.target.value)}
                    placeholder="e.g. Lab_Guide.pdf or Solution Manual"
                    className="h-9 rounded-xl text-xs"
                  />
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-col gap-1">
                  <label className="font-semibold">Type</label>
                  <Select
                    value={newAttType}
                    onValueChange={(val) => setNewAttType((val as "Video" | "ExternalUrl") || "ExternalUrl")}
                  >
                    <SelectTrigger className="h-9 w-full rounded-xl text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ExternalUrl">External Documentation Link</SelectItem>
                      <SelectItem value="Video">YouTube / Video Reference</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-semibold">Title</label>
                  <Input
                    value={newAttTitle}
                    onChange={(e) => setNewAttTitle(e.target.value)}
                    placeholder="e.g. MDN Docs - Flexbox"
                    className="h-9 rounded-xl text-xs"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-semibold">URL Link</label>
                  <Input
                    value={newAttUrl}
                    onChange={(e) => setNewAttUrl(e.target.value)}
                    placeholder="https://..."
                    className="h-9 rounded-xl text-xs"
                  />
                </div>
              </>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAttachmentDialogOpen(false)}
              className="rounded-xl text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleAddAttachment}
              className="rounded-xl bg-brand text-white hover:bg-brand/90 text-xs font-semibold"
            >
              Add Attachment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Starter File Dialog Modal */}
      <Dialog open={isFileDialogOpen} onOpenChange={setIsFileDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Add Starter File</DialogTitle>
            <DialogDescription className="text-xs">
              Provide a filename and optional boilerplate code.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-2 text-xs">
            <div className="flex flex-col gap-1">
              <label className="font-semibold">File Name</label>
              <Input
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                placeholder="e.g. styles.css or script.js"
                className="h-9 rounded-xl text-xs font-mono"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-semibold">Boilerplate Code (Optional)</label>
              <Textarea
                value={newFileContent}
                rows={5}
                onChange={(e) => setNewFileContent(e.target.value)}
                placeholder="/* Starter code here */"
                className="rounded-xl text-xs font-mono resize-none"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsFileDialogOpen(false)}
              className="rounded-xl text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleAddStarterFile}
              className="rounded-xl bg-brand text-white hover:bg-brand/90 text-xs font-semibold"
            >
              Add File
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
