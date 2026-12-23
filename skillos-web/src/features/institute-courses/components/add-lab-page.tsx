"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";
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
  FlaskConical,
  Link2,
  Loader2,
  Paperclip,
  Pencil,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Trophy,
  UploadCloud,
  Video,
  Wand2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Skeleton } from "@/components/ui/skeleton";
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
import {
  AttachmentType,
  ContentVisibility,
  LabCategory,
  LabRuntimeLanguage,
  LabSubmissionType,
} from "@/services/types/enums";
import type { CourseLabPayload } from "@/services/institute-courses-api";
import type { ProblemFunctionSignatureConfig } from "@/features/institute-contests/types/contest";
import {
  generateStarterStubForLanguage,
  isValidRunnerIdentifier,
  RUNNER_PARAM_TYPE_OPTIONS,
  RUNNER_RETURN_TYPE_OPTIONS,
  type RunnerParamSpec,
  type RunnerParamType,
  type RunnerReturnType,
} from "@/features/institute-contests/utils/runner-template-generator";
import { useCoursesBasePath } from "../hooks/use-courses-base-path";
import { RichTextEditor } from "@/components/shared/rich-text-editor";
import {
  useCourseContentManagerDetail,
  useCreateCourseLab,
  useUpdateCourseLab,
  useUploadMedia,
} from "../hooks/use-institute-courses";

interface Props {
  slug: string;
  /** Present on the edit route (`labs/[labId]/edit`); absent when adding a lab. */
  labId?: string;
}

interface AttachmentItem {
  id: string;
  title: string;
  type: AttachmentType;
  url: string;
}

interface StarterFileItem {
  id: string;
  fileName: string;
  content: string;
  isReadOnly: boolean;
}

const RUNTIME_OPTIONS: readonly { value: LabRuntimeLanguage; label: string }[] = [
  { value: LabRuntimeLanguage.JavaScript, label: "JavaScript (Node.js)" },
  { value: LabRuntimeLanguage.TypeScript, label: "TypeScript" },
  { value: LabRuntimeLanguage.Python, label: "Python 3" },
  { value: LabRuntimeLanguage.Java, label: "Java" },
  { value: LabRuntimeLanguage.CSharp, label: "C# (.NET)" },
  { value: LabRuntimeLanguage.Cpp, label: "C++" },
  { value: LabRuntimeLanguage.HtmlCssJs, label: "HTML / CSS / JS" },
  { value: LabRuntimeLanguage.Sql, label: "SQL" },
];

const SUBMISSION_OPTIONS: readonly { value: LabSubmissionType; label: string }[] = [
  { value: LabSubmissionType.Code, label: "Code Submission" },
  { value: LabSubmissionType.File, label: "File Upload" },
  { value: LabSubmissionType.Link, label: "External Link" },
];

const PROJECT_SUBMISSION_OPTIONS: readonly { value: LabSubmissionType; label: string }[] = [
  { value: LabSubmissionType.File, label: "File Upload" },
  { value: LabSubmissionType.Link, label: "External Link" },
];

const ALLOWED_LAB_LANGUAGES: readonly { id: string; name: string }[] = [
  { id: "python", name: "Python" },
  { id: "cpp", name: "C++" },
  { id: "java", name: "Java" },
  { id: "go", name: "Go" },
  { id: "javascript", name: "JavaScript" },
  { id: "typescript", name: "TypeScript" },
  { id: "csharp", name: "C#" },
  { id: "sql", name: "SQL" },
];

const FUNCTION_RUNNER_LANGS = new Set([
  "python",
  "cpp",
  "java",
  "go",
  "javascript",
  "typescript",
]);

const VISIBILITY_OPTIONS: readonly { value: ContentVisibility; label: string }[] = [
  { value: ContentVisibility.VisibleToStudents, label: "Visible to Students" },
  { value: ContentVisibility.Draft, label: "Draft" },
  { value: ContentVisibility.Hidden, label: "Hidden" },
];

/** Default pass mark for a new lab, as a share of total points. Editable in the form. */
const DEFAULT_PASS_RATIO = 0.7;

/** Whitelists a Select's string value back into the enum, falling back rather than casting blind. */
function pickEnum<T extends number>(raw: string | null, allowed: readonly { value: T }[], fallback: T): T {
  return allowed.find((option) => String(option.value) === raw)?.value ?? fallback;
}

function isHttpUrl(value: string): boolean {
  if (value.startsWith("/") || value.startsWith("uploads/")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Mirrors `CourseLabPayloadValidator` (SkillOS.Api/Features/InstituteCourses/Commands) so the common
 * mistakes are caught before a round trip. The API stays the authority.
 */
const labFormSchema = z
  .object({
    labCode: z.string().trim().min(1, "Please enter a Lab Code (e.g. LAB-101).").max(50, "Lab Code can be at most 50 characters."),
    title: z.string().trim().min(1, "Please enter a lab title.").max(300, "Lab title can be at most 300 characters."),
    shortDescription: z.string().max(500, "Short description can be at most 500 characters."),
    totalPoints: z.number().int().positive("Total points must be greater than zero."),
    passPoints: z.number().int().min(0, "Pass points cannot be negative."),
    availableFrom: z.date().optional(),
    availableUntil: z.date().optional(),
  })
  .refine((v) => v.passPoints <= v.totalPoints, {
    message: "Pass points cannot exceed total points.",
    path: ["passPoints"],
  })
  .refine((v) => !v.availableFrom || !v.availableUntil || v.availableUntil > v.availableFrom, {
    message: "The 'To' date must be later than the 'From' date.",
    path: ["availableUntil"],
  });

export function AddLabPage({ slug, labId }: Props) {
  const coursesBasePath = useCoursesBasePath();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialModuleId = searchParams.get("moduleId") || undefined;
  const initialLectureId = searchParams.get("lectureId") || "";
  const returnFrom = searchParams.get("from");

  const isEditing = Boolean(labId);
  const labsTabHref = `${coursesBasePath}/${encodeURIComponent(slug)}?tab=labs`;
  const backHref =
    isEditing && labId && returnFrom !== "labs"
      ? `${coursesBasePath}/${encodeURIComponent(slug)}/labs/${encodeURIComponent(labId)}`
      : labsTabHref;

  const { data: courseDetail, isLoading: isDetailLoading } = useCourseContentManagerDetail(slug);

  useEffect(() => {
    if (courseDetail?.title) {
      document.title = `${isEditing ? "Edit Lab" : "Add Lab"} — ${courseDetail.title}`;
    }
  }, [courseDetail?.title, isEditing]);
  const modules = courseDetail?.modules ?? [];

  const [selectedModuleId, setSelectedModuleId] = useState<string>(initialModuleId || "");
  const [selectedLectureId, setSelectedLectureId] = useState<string>(initialLectureId);

  const createLabMutation = useCreateCourseLab(slug);
  const updateLabMutation = useUpdateCourseLab(slug, labId ?? "");
  const uploadMediaMutation = useUploadMedia();
  const isSaving = createLabMutation.isPending || updateLabMutation.isPending;

  const activeModuleId = selectedModuleId;
  const currentModule = modules.find((m) => String(m.moduleId) === activeModuleId);
  const moduleLectures = currentModule?.lectures ?? currentModule?.lessons ?? [];

  const activeModuleTitle = currentModule?.title || "Select Module";

  // Form State
  const [labCode, setLabCode] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<LabCategory>(LabCategory.Guided);
  const [shortDescription, setShortDescription] = useState("");
  const [labContent, setLabContent] = useState("");

  // Attachments & References
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [isAttachmentDialogOpen, setIsAttachmentDialogOpen] = useState(false);
  const [newAttTitle, setNewAttTitle] = useState("");
  const [newAttType, setNewAttType] = useState<AttachmentType>(AttachmentType.File);
  const [newAttUrl, setNewAttUrl] = useState("");
  const [newAttFileName, setNewAttFileName] = useState<string | null>(null);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);

  // Code Workspace
  const [runtimeLanguage, setRuntimeLanguage] = useState<LabRuntimeLanguage>(LabRuntimeLanguage.JavaScript);
  const [allowedLanguages, setAllowedLanguages] = useState<string[]>([]);
  const [hasStarterCode, setHasStarterCode] = useState(false);
  const [starterFiles, setStarterFiles] = useState<StarterFileItem[]>([]);
  const [setupSql, setSetupSql] = useState("");
  const [testCases, setTestCases] = useState<Array<{
    id: string;
    title: string;
    input: string;
    expectedOutput: string;
    isHidden: boolean;
    pointsWeight: number;
  }>>([]);
  const [executionMode, setExecutionMode] = useState<"stdin" | "function">("stdin");
  const [runnerFnName, setRunnerFnName] = useState("solve");
  const [runnerReturnType, setRunnerReturnType] = useState<RunnerReturnType>("int");
  const [runnerParams, setRunnerParams] = useState<RunnerParamSpec[]>([
    { id: "rp-1", name: "nums", type: "int[]" },
  ]);
  const [activeRunnerLang, setActiveRunnerLang] = useState("python");
  const [showAdvancedDrivers, setShowAdvancedDrivers] = useState(false);
  const [customRunnerTemplates, setCustomRunnerTemplates] = useState<Record<string, string>>({});

  // Submission & Grading
  const [submissionType, setSubmissionType] = useState<LabSubmissionType>(LabSubmissionType.Code);
  const [totalPoints, setTotalPoints] = useState<string>("");
  const [passPoints, setPassPoints] = useState<string>("");

  // Not editable on this screen, but carried through an edit so saving does not erase them.
  const [maxAttempts, setMaxAttempts] = useState<number | null>(null);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number | null>(null);

  // Visibility & Schedule
  const [visibility, setVisibility] = useState<ContentVisibility>(ContentVisibility.VisibleToStudents);
  const [isScheduled, setIsScheduled] = useState(false);
  const [availableFrom, setAvailableFrom] = useState<Date | undefined>(undefined);
  const [availableUntil, setAvailableUntil] = useState<Date | undefined>(undefined);

  // Dialogs
  const [isFileDialogOpen, setIsFileDialogOpen] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [newFileContent, setNewFileContent] = useState("");

  // Populate once from the course detail: every field the update replaces, so saving an edit never
  // resets something the form did not show. Test cases are not edited here and are not sent at all,
  // which the API treats as "unchanged".
  const hasInitializedRef = useRef(false);
  useEffect(() => {
    if (!courseDetail || hasInitializedRef.current) return;

    if (isEditing && labId) {
      for (const mod of courseDetail.modules) {
        const lab = mod.labs.find((l) => l.labId === labId);
        if (!lab) continue;
        hasInitializedRef.current = true;

        queueMicrotask(() => {
          setSelectedModuleId(String(mod.moduleId));
          setSelectedLectureId(lab.lessonId ? String(lab.lessonId) : "");
          setLabCode(lab.labNumber);
          setTitle(lab.title);
          setShortDescription(lab.shortDescription ?? "");
          setLabContent(lab.labContent ?? "");
          if (lab.category !== null) setCategory(lab.category);
          if (lab.runtimeLanguage !== null) setRuntimeLanguage(lab.runtimeLanguage);
          if (lab.allowedLanguages && lab.allowedLanguages.length > 0) {
            setAllowedLanguages(lab.allowedLanguages);
          }
          if (lab.submissionType !== null) setSubmissionType(lab.submissionType);
          if (lab.visibility !== null) setVisibility(lab.visibility);
          setTotalPoints(String(lab.points));
          setPassPoints(String(lab.passPoints ?? Math.round(lab.points * DEFAULT_PASS_RATIO)));
          setMaxAttempts(lab.maxAttempts);
          setTimeLimitMinutes(lab.timeLimitMinutes);
          setAvailableFrom(lab.availableFrom ? new Date(lab.availableFrom) : undefined);
          setAvailableUntil(lab.availableUntil ? new Date(lab.availableUntil) : undefined);
          setIsScheduled(Boolean(lab.availableFrom || lab.availableUntil));
          setHasStarterCode(lab.starterFiles.length > 0);
          setStarterFiles(lab.starterFiles.map((sf, index) => ({
            id: sf.id ?? `sf-${index}`,
            fileName: sf.fileName,
            content: sf.content ?? "",
            isReadOnly: sf.isReadOnly,
          })));
          setAttachments(lab.attachments.map((a, index) => ({
            id: a.id ?? `att-${index}`,
            title: a.title,
            type: a.type,
            url: a.url,
          })));
          setSetupSql(lab.setupSql ?? "");
          setExecutionMode(lab.functionSignature ? "function" : "stdin");
          setCustomRunnerTemplates(lab.runnerTemplateOverrides ?? {});
          if (lab.functionSignature) {
            setRunnerFnName(lab.functionSignature.functionName || "solve");
            setRunnerReturnType((lab.functionSignature.returnType as RunnerReturnType) || "int");
            setRunnerParams(
              lab.functionSignature.parameters.map((param, idx) => ({
                id: `rp-${idx + 1}`,
                name: param.name,
                type: param.type as RunnerParamType,
              })),
            );
          }
          setTestCases((lab.testCases ?? []).map((tc, index) => ({
            id: tc.id ?? `tc-${index}`,
            title: tc.title,
            input: tc.input ?? "",
            expectedOutput: tc.expectedOutput,
            isHidden: tc.isHidden,
            pointsWeight: tc.pointsWeight,
          })));
        });
        break;
      }
    }
  }, [courseDetail, isEditing, labId]);

  const handleAddAttachment = () => {
    const titleToUse = newAttTitle.trim();
    const url = newAttUrl.trim();
    if (!titleToUse) {
      toast.error("Please enter a title for the attachment.");
      return;
    }
    if (newAttType === AttachmentType.ExternalUrl) {
      if (!url || !isHttpUrl(url)) {
        toast.error("Please enter a valid link starting with https:// or http://.");
        return;
      }
    } else if (!url) {
      toast.error("Please upload a file first.");
      return;
    }
    const newAtt: AttachmentItem = {
      id: `att-${Date.now()}`,
      title: titleToUse,
      type: newAttType,
      url,
    };
    setAttachments((prev) => [...prev, newAtt]);
    setNewAttTitle("");
    setNewAttUrl("");
    setNewAttFileName(null);
    setNewAttType(AttachmentType.File);
    setIsAttachmentDialogOpen(false);
    toast.success(`Attachment '${newAtt.title}' added.`);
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

  /**
   * `visibilityOverride` lets "Save as Draft" save as Draft in the same click — setting state first
   * and then reading it here would still see the old value.
   */
  const handleSave = async (redirectBack = true, visibilityOverride?: ContentVisibility) => {
    if (totalPoints.trim() === "") {
      toast.error("Please enter total points.");
      return;
    }
    if (passPoints.trim() === "") {
      toast.error("Please enter pass points.");
      return;
    }
    const parsedTotalPoints = Number(totalPoints);
    const parsedPassPoints = Number(passPoints);
    const parsed = labFormSchema.safeParse({
      labCode,
      title,
      shortDescription,
      totalPoints: parsedTotalPoints,
      passPoints: parsedPassPoints,
      availableFrom: isScheduled ? availableFrom : undefined,
      availableUntil: isScheduled ? availableUntil : undefined,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please check the form.");
      return;
    }

    if (!isEditing && !activeModuleId) {
      toast.error("Please select a module for this lab.");
      return;
    }

    const isPractice = category === LabCategory.Practice;
    const effectiveSubmissionType = isPractice
      ? LabSubmissionType.Code
      : category === LabCategory.Project && submissionType === LabSubmissionType.Code
        ? LabSubmissionType.File
        : submissionType;
    const supportsTestCases =
      isPractice || (category === LabCategory.Guided && effectiveSubmissionType === LabSubmissionType.Code);

    if (isPractice && allowedLanguages.length === 0) {
      toast.error("Please select at least one allowed language for this Practice lab.");
      return;
    }

    if (isPractice && testCases.length === 0) {
      toast.error("Please add at least one test case for this Practice lab.");
      return;
    }

    if (supportsTestCases) {
      const invalidTitleCase = testCases.find((tc) => !tc.title.trim());
      if (invalidTitleCase) {
        toast.error("Each test case must have a title.");
        return;
      }
      const invalidOutputCase = testCases.find((tc) => !tc.expectedOutput.trim());
      if (invalidOutputCase) {
        toast.error("Each test case must have a non-empty expected output.");
        return;
      }
    }

    let nextFunctionSignature: ProblemFunctionSignatureConfig | null = null;
    let nextRunnerTemplates: Record<string, string> | null = null;

    if (isPractice && executionMode === "function") {
      if (!runnerFnName.trim()) {
        toast.error("Enter a function name for the Function Signature runner.");
        return;
      }
      if (!isValidRunnerIdentifier(runnerFnName.trim())) {
        toast.error("Function name must be a valid non-reserved identifier (letters, digits, underscores).");
        return;
      }
      if (runnerParams.length > 16) {
        toast.error("Function signature supports up to 16 parameters.");
        return;
      }
      const seenParamNames = new Set<string>();
      for (const param of runnerParams) {
        const trimmedName = param.name.trim();
        if (!trimmedName || !isValidRunnerIdentifier(trimmedName)) {
          toast.error("Each function parameter must have a valid non-reserved identifier name.");
          return;
        }
        if (seenParamNames.has(trimmedName)) {
          toast.error(`Duplicate parameter name "${trimmedName}".`);
          return;
        }
        seenParamNames.add(trimmedName);
      }

      const unsupported = allowedLanguages.filter((l) => !FUNCTION_RUNNER_LANGS.has(l));
      if (unsupported.length > 0) {
        toast.error(
          `Function Signature mode doesn't support: ${unsupported.join(", ")}. Uncheck them or switch to STDIN / STDOUT.`,
        );
        return;
      }

      nextFunctionSignature = {
        functionName: runnerFnName.trim(),
        returnType: runnerReturnType,
        parameters: runnerParams.map((param) => ({
          name: param.name.trim(),
          type: param.type,
        })),
      };

      for (const language of allowedLanguages) {
        const value = customRunnerTemplates[language]?.trim();
        if (value && !value.includes("{{USER_CODE}}")) {
          toast.error(`Custom ${language.toUpperCase()} judge driver must include {{USER_CODE}}.`);
          return;
        }
      }

      const filteredOverrides = Object.fromEntries(
        Object.entries(customRunnerTemplates)
          .filter(([language, template]) =>
            allowedLanguages.includes(language) && Boolean(template.trim()))
          .map(([language, template]) => [language, template.trim()]),
      );
      nextRunnerTemplates = Object.keys(filteredOverrides).length > 0 ? filteredOverrides : null;
    }

    const payload: CourseLabPayload = {
      courseSlug: slug,
      labCode: parsed.data.labCode,
      title: parsed.data.title,
      shortDescription: shortDescription.trim() || null,
      category,
      labContent: labContent.trim(),
      submissionType: effectiveSubmissionType,
      runtimeLanguage: null,
      allowedLanguages: isPractice ? allowedLanguages : [],
      setupSql: isPractice && allowedLanguages.includes("sql") && setupSql.trim()
        ? setupSql
        : null,
      functionSignature: nextFunctionSignature,
      runnerTemplateOverrides: nextRunnerTemplates,
      totalPoints: parsedTotalPoints,
      passPoints: parsedPassPoints,
      maxAttempts,
      timeLimitMinutes,
      visibility: visibilityOverride ?? visibility,
      availableFrom: isScheduled && availableFrom ? availableFrom.toISOString() : null,
      availableUntil: isScheduled && availableUntil ? availableUntil.toISOString() : null,
      starterFiles: category === LabCategory.Guided
        ? (hasStarterCode
          ? starterFiles.map((sf, idx) => ({
            fileName: sf.fileName,
            content: sf.content,
            isReadOnly: sf.isReadOnly,
            orderIndex: idx + 1,
          }))
          : [])
        : undefined,
      attachments: attachments.map((att, idx) => ({
        title: att.title,
        type: att.type,
        url: att.url,
        orderIndex: idx + 1,
      })),
      testCases: supportsTestCases
        ? testCases.map((tc, idx) => ({
          title: tc.title.trim(),
          input: tc.input,
          expectedOutput: tc.expectedOutput,
          isHidden: tc.isHidden,
          pointsWeight: Math.max(0, Number(tc.pointsWeight) || 0),
          orderIndex: idx + 1,
        }))
        : [],
      lectureId: selectedLectureId || null,
    };

    try {
      let createdLabId: string | undefined;
      if (isEditing) {
        await updateLabMutation.mutateAsync(payload);
      } else {
        const created = await createLabMutation.mutateAsync({
          ...payload,
          moduleId: activeModuleId || undefined,
        });
        createdLabId = created.data?.labId;
      }

      if (visibilityOverride !== undefined) setVisibility(visibilityOverride);
      toast.success("Lab saved successfully!");
      const courseHref = `${coursesBasePath}/${encodeURIComponent(slug)}`;
      if (redirectBack) {
        router.push(backHref);
      } else if (createdLabId) {
        // "Save & Continue" on a new lab: continue on its edit route, so the next save updates it
        // instead of trying to create a second lab on the same lesson.
        router.replace(`${courseHref}/labs/${encodeURIComponent(createdLabId)}/edit`);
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
            href={backHref}
            className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
            <Code2 className="size-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {isEditing ? "Edit Lab" : "Add Lab"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {isEditing
                ? "Update coding lab learning content, instructions, and submission settings."
                : "Create a coding lab with learning content, instructions, and submission settings."}
            </p>
          </div>
        </div>

        {/* Header Right Actions */}
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
            <Check className="size-3.5 text-emerald-600" />
            Auto-saved 2s ago
          </span>

          <DropdownMenu>
            <div className="inline-flex rounded-xl shadow-2xs">
              <Button
                disabled={isSaving}
                onClick={() => handleSave(true)}
                className="h-9 gap-1.5 rounded-l-xl rounded-r-none bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-light cursor-pointer"
              >
                {isSaving ? "Saving..." : "Save & Close"}
              </Button>
              <DropdownMenuTrigger
                aria-label="Save options"
                className="inline-flex h-9 items-center justify-center rounded-r-xl rounded-l-none border-l border-white/20 bg-brand px-2.5 text-white hover:bg-brand-light cursor-pointer"
              >
                <ChevronDown className="size-4" />
              </DropdownMenuTrigger>
            </div>
            <DropdownMenuContent align="end" className="w-48 rounded-xl p-1.5">
              <DropdownMenuItem
                onClick={() => handleSave(false)}
                className="gap-2 rounded-lg text-sm font-medium cursor-pointer"
              >
                <Check className="size-4 text-brand" />
                <span>Save &amp; Continue</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleSave(true, ContentVisibility.Draft)}
                className="gap-2 rounded-lg text-sm font-medium cursor-pointer"
              >
                <Clock className="size-4 text-muted-foreground" />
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
                  <h3 className="text-base font-semibold text-foreground">Basic Details</h3>
                  <p className="text-xs text-muted-foreground">
                    Set the lab title, type and a short description.
                  </p>
                </div>
              </div>

              <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-md bg-muted text-muted-foreground border border-border">
                {labCode ? `Code: ${labCode}` : "Code: Required"}
              </span>
            </div>

            {/* Fields */}
            <div className="mt-4 flex flex-col gap-4">
              {/* Module Selection */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">
                  Target Curriculum Module <span className="text-rose-500">*</span>
                </label>
                {isDetailLoading ? (
                  <Skeleton className="h-10 w-full rounded-xl" />
                ) : (
                  <Select
                    value={activeModuleId}
                    disabled={isEditing}
                    onValueChange={(val) => {
                      setSelectedModuleId(val || "");
                      setSelectedLectureId("");
                    }}
                  >
                    <SelectTrigger className="h-10 w-full justify-between rounded-xl text-sm font-medium">
                      <SelectValue placeholder="Select Module">
                        <span className={!activeModuleId ? "text-muted-foreground font-normal" : "text-foreground font-medium truncate"}>
                          {activeModuleTitle}
                        </span>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {modules.map((m) => (
                        <SelectItem key={m.moduleId} value={String(m.moduleId)}>
                          {m.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              {/* Lecture Selection */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">
                  Target Lecture
                </label>
                {isDetailLoading ? (
                  <Skeleton className="h-10 w-full rounded-xl" />
                ) : (
                  <Select
                    value={selectedLectureId}
                    disabled={!activeModuleId}
                    onValueChange={(val) => {
                      setSelectedLectureId(val || "");
                    }}
                  >
                    <SelectTrigger className="h-10 w-full justify-between rounded-xl text-sm font-medium">
                      <SelectValue placeholder="Select Lecture">
                        <span className={!selectedLectureId ? "text-muted-foreground font-normal" : "text-foreground font-medium truncate"}>
                          {selectedLectureId
                            ? moduleLectures.find((l) => (l.lectureId || l.lessonId) === selectedLectureId)?.title || "Select Lecture"
                            : "Select Lecture"}
                        </span>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {moduleLectures.map((lec) => {
                        const lecId = lec.lectureId || lec.lessonId || "";
                        return (
                          <SelectItem key={lecId} value={lecId}>
                            {lec.lectureNumber || lec.lessonNumber ? `${lec.lectureNumber || lec.lessonNumber} · ` : ""}
                            {lec.title}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                )}
              </div>

              {/* Lab Code & Lab Title */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex flex-col gap-1.5 sm:col-span-1">
                  <label className="text-sm font-medium text-foreground">
                    Lab Code <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    value={labCode}
                    maxLength={50}
                    onChange={(e) => setLabCode(e.target.value.toUpperCase())}
                    placeholder="e.g. LAB-101"
                    className="h-10 rounded-xl text-sm font-mono font-medium uppercase"
                  />
                </div>
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="text-sm font-medium text-foreground">
                    Lab Title <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    value={title}
                    maxLength={300}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Build a Responsive Landing Page"
                    className="h-10 rounded-xl text-sm font-medium"
                  />
                </div>
              </div>

              {/* Lab Type */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">
                  Lab Type <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setCategory(LabCategory.Guided)}
                    className={`inline-flex h-9 items-center gap-2 px-4 rounded-xl text-sm font-semibold transition-all cursor-pointer border ${category === LabCategory.Guided
                      ? "bg-brand text-white border-brand shadow-2xs"
                      : "bg-card text-muted-foreground border-border hover:bg-muted/60"
                      }`}
                  >
                    <BookOpen className="size-4" />
                    Guided
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCategory(LabCategory.Practice);
                      setSubmissionType(LabSubmissionType.Code);
                    }}
                    className={`inline-flex h-9 items-center gap-2 px-4 rounded-xl text-sm font-semibold transition-all cursor-pointer border ${category === LabCategory.Practice
                      ? "bg-brand text-white border-brand shadow-2xs"
                      : "bg-card text-muted-foreground border-border hover:bg-muted/60"
                      }`}
                  >
                    <Code2 className="size-4" />
                    Practice
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCategory(LabCategory.Project);
                      if (submissionType === LabSubmissionType.Code) {
                        setSubmissionType(LabSubmissionType.File);
                      }
                    }}
                    className={`inline-flex h-9 items-center gap-2 px-4 rounded-xl text-sm font-semibold transition-all cursor-pointer border ${category === LabCategory.Project
                      ? "bg-brand text-white border-brand shadow-2xs"
                      : "bg-card text-muted-foreground border-border hover:bg-muted/60"
                      }`}
                  >
                    <Trophy className="size-4" />
                    Project
                  </button>
                </div>
              </div>

              {/* Short Description */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">
                  Short Description
                </label>
                <Textarea
                  value={shortDescription}
                  maxLength={200}
                  rows={2}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="Provide a brief one-line overview of this lab..."
                  className="rounded-xl text-sm resize-none"
                />
                <span className="text-right text-xs text-muted-foreground">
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
                <h3 className="text-base font-semibold text-foreground">Lab Content</h3>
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
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Paperclip className="size-4 text-muted-foreground" />
                  <span>Attachments &amp; References</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  Links to documentation or videos
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {attachments.length === 0 && (
                  <span className="text-sm text-muted-foreground italic mr-2">
                    No attachments added yet.
                  </span>
                )}
                {attachments.map((att) => {
                  const isPdf = att.type === AttachmentType.File;
                  const isVideo = att.type === AttachmentType.Video;

                  return (
                    <div
                      key={att.id}
                      className="inline-flex items-center gap-2.5 rounded-xl border border-border/80 bg-card px-3 py-1.5 text-xs font-medium shadow-2xs hover:bg-muted/30 transition-colors"
                    >
                      {isPdf ? (
                        <div className="flex size-7 items-center justify-center rounded-lg bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 font-bold text-xs">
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
                        {att.url && (
                          <span className="text-xs text-muted-foreground line-clamp-1 max-w-[180px]">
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
                    setNewAttTitle("");
                    setNewAttUrl("");
                    setNewAttType(AttachmentType.ExternalUrl);
                    setIsAttachmentDialogOpen(true);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-dashed border-brand/60 px-3.5 text-xs font-semibold text-brand hover:border-brand hover:bg-brand/5 cursor-pointer transition-colors shadow-2xs"
                >
                  <Plus className="size-3.5" />
                  Add More
                </button>
              </div>
            </div>
          </Card>

          {(category === LabCategory.Practice || (category === LabCategory.Guided && submissionType === LabSubmissionType.Code)) && (
            <Card className="rounded-2xl border border-border p-5 sm:p-6 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border/60">
                <div className="flex items-center gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                    <FlaskConical className="size-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-foreground">
                      Test Cases{" "}
                      {category === LabCategory.Practice && <span className="text-rose-500">*</span>}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Add up to 50 test cases for Practice labs. Hidden case outputs stay private from students.
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={testCases.length >= 50}
                  onClick={() =>
                    setTestCases((prev) => [
                      ...prev,
                      {
                        id: crypto.randomUUID(),
                        title: `Case ${prev.length + 1}`,
                        input: "",
                        expectedOutput: "",
                        isHidden: false,
                        pointsWeight: 10,
                      },
                    ])
                  }
                  className="h-8 gap-1.5 rounded-xl text-xs"
                >
                  <Plus className="size-3.5" /> Add Case
                </Button>
              </div>

              <div className="mt-4 space-y-3">
                {testCases.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
                    No test cases configured yet. Add sample or hidden test cases so students can test their code before submitting.
                  </p>
                ) : (
                  testCases.map((tc, index) => (
                    <div key={tc.id} className="space-y-3 rounded-xl border border-border bg-muted/20 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-foreground">
                          Test case {index + 1}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          aria-label={`Remove test case ${index + 1}`}
                          onClick={() => setTestCases((prev) => prev.filter((item) => item.id !== tc.id))}
                        >
                          <Trash2 className="size-3" /> Remove
                        </Button>
                      </div>
                      <Input
                        value={tc.title}
                        maxLength={200}
                        aria-label={`Test case ${index + 1} title`}
                        onChange={(e) =>
                          setTestCases((prev) =>
                            prev.map((item) => (item.id === tc.id ? { ...item, title: e.target.value } : item)),
                          )
                        }
                        placeholder="Case title"
                        className="h-9 text-xs"
                      />
                      <div className="grid gap-3 md:grid-cols-2">
                        <div className="space-y-1.5">
                          <label className="text-[11px] font-medium text-foreground">
                            Input (stdin)
                          </label>
                          <Textarea
                            value={tc.input}
                            maxLength={4096}
                            rows={3}
                            onChange={(e) =>
                              setTestCases((prev) =>
                                prev.map((item) => (item.id === tc.id ? { ...item, input: e.target.value } : item)),
                              )
                            }
                            placeholder="Input passed to the program"
                            className="font-mono text-xs"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[11px] font-medium text-foreground">
                            Expected output
                          </label>
                          <Textarea
                            value={tc.expectedOutput}
                            maxLength={4096}
                            rows={3}
                            onChange={(e) =>
                              setTestCases((prev) =>
                                prev.map((item) =>
                                  item.id === tc.id ? { ...item, expectedOutput: e.target.value } : item,
                                ),
                              )
                            }
                            placeholder="Expected program output"
                            className="font-mono text-xs"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <label className="flex items-center gap-2 text-xs font-medium text-foreground">
                          <Switch
                            checked={tc.isHidden}
                            onCheckedChange={(checked) =>
                              setTestCases((prev) =>
                                prev.map((item) =>
                                  item.id === tc.id ? { ...item, isHidden: Boolean(checked) } : item,
                                ),
                              )
                            }
                          />
                          Hidden from students
                        </label>
                        <label className="flex items-center gap-2 text-xs font-medium text-foreground">
                          Points weight
                          <Input
                            type="number"
                            min={0}
                            max={10000}
                            value={tc.pointsWeight}
                            onChange={(e) =>
                              setTestCases((prev) =>
                                prev.map((item) =>
                                  item.id === tc.id ? { ...item, pointsWeight: Number(e.target.value) } : item,
                                ),
                              )
                            }
                            className="h-8 w-24 text-xs"
                          />
                        </label>
                      </div>
                    </div>
                  ))
                )}

                {allowedLanguages.includes("sql") && (
                  <div className="space-y-1.5 pt-2 border-t border-border/60">
                    <label className="text-xs font-semibold text-foreground">
                      SQL setup script (optional)
                    </label>
                    <Textarea
                      value={setupSql}
                      maxLength={65536}
                      rows={4}
                      onChange={(e) => setSetupSql(e.target.value)}
                      placeholder="CREATE TABLE ...; INSERT INTO ...;"
                      className="font-mono text-xs"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Executed before each SQL test case in JudgeBox to initialize schema and seed data.
                    </p>
                  </div>
                )}
              </div>
            </Card>
          )}

          {category === LabCategory.Practice && (
            <Card className="rounded-2xl border border-border p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-foreground">Execution Model</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Choose competitive STDIN/STDOUT or LeetCode-style function execution with auto-generated starter stubs and judge drivers.
                  </p>
                </div>
                <div className="inline-flex rounded-full border border-border bg-muted/40 p-1">
                  <button
                    type="button"
                    onClick={() => setExecutionMode("stdin")}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${executionMode === "stdin"
                      ? "bg-brand text-white"
                      : "text-muted-foreground hover:text-foreground"
                      }`}
                  >
                    STDIN / STDOUT
                  </button>
                  <button
                    type="button"
                    onClick={() => setExecutionMode("function")}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${executionMode === "function"
                      ? "bg-brand text-white"
                      : "text-muted-foreground hover:text-foreground"
                      }`}
                  >
                    Function Signature
                  </button>
                </div>
              </div>

              {executionMode === "stdin" ? (
                <div className="rounded-xl border border-border/70 bg-muted/25 p-3.5 text-xs text-muted-foreground">
                  Standard competitive programming mode: learners receive standard <code>stdin</code>/<code>stdout</code> scaffolds and submissions are executed directly against test cases.
                </div>
              ) : (
                <>
                  <div className="space-y-3 rounded-xl border border-border/70 bg-muted/25 p-3.5">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="lab-runner-fn-name" className="text-xs font-medium text-foreground">
                          Function name
                        </Label>
                        <Input
                          id="lab-runner-fn-name"
                          value={runnerFnName}
                          onChange={(e) => setRunnerFnName(e.target.value)}
                          placeholder="solve"
                          className="h-8 rounded-md px-2.5 py-1 font-mono text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="lab-runner-return-type" className="text-xs font-medium text-foreground">
                          Return type
                        </Label>
                        <Select
                          value={runnerReturnType}
                          onValueChange={(value) => setRunnerReturnType(value as RunnerReturnType)}
                        >
                          <SelectTrigger
                            id="lab-runner-return-type"
                            className="h-8 w-full rounded-md px-2.5 py-1 font-mono text-sm"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent style={{ maxHeight: "200px" }}>
                            {RUNNER_RETURN_TYPE_OPTIONS.map((opt) => (
                              <SelectItem key={opt.value} value={opt.value} className="font-mono text-xs">
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <Label className="text-xs font-medium text-muted-foreground">
                          Parameters (1 line per parameter in test case input)
                        </Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={runnerParams.length >= 16}
                          onClick={() =>
                            setRunnerParams((prev) =>
                              prev.length >= 16
                                ? prev
                                : [
                                  ...prev,
                                  { id: `rp-${Date.now()}-${prev.length + 1}`, name: `arg${prev.length + 1}`, type: "int" },
                                ],
                            )
                          }
                          className="h-7 gap-1 rounded-full px-2.5 text-xs font-semibold cursor-pointer"
                        >
                          <Plus className="size-3" />
                          Add param
                        </Button>
                      </div>

                      {runnerParams.length === 0 ? (
                        <p className="text-xs text-muted-foreground">No parameters (zero-argument function).</p>
                      ) : (
                        <div className="space-y-2">
                          {runnerParams.map((param, idx) => (
                            <div key={param.id} className="flex items-center gap-2">
                              <Input
                                value={param.name}
                                aria-label={`Parameter ${idx + 1} name`}
                                onChange={(e) =>
                                  setRunnerParams((prev) =>
                                    prev.map((item) => (item.id === param.id ? { ...item, name: e.target.value } : item)),
                                  )
                                }
                                placeholder={`arg${idx + 1}`}
                                className="h-8 flex-1 rounded-md px-2.5 py-1 font-mono text-sm"
                              />
                              <Select
                                value={param.type}
                                onValueChange={(value) =>
                                  setRunnerParams((prev) =>
                                    prev.map((item) =>
                                      item.id === param.id ? { ...item, type: value as RunnerParamType } : item,
                                    ),
                                  )
                                }
                              >
                                <SelectTrigger className="h-8 w-32 rounded-md px-2.5 py-1 font-mono text-sm">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent style={{ maxHeight: "200px" }}>
                                  {RUNNER_PARAM_TYPE_OPTIONS.map((opt) => (
                                    <SelectItem key={opt.value} value={opt.value} className="font-mono text-xs">
                                      {opt.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={`Remove parameter ${param.name || idx + 1}`}
                                onClick={() => setRunnerParams((prev) => prev.filter((item) => item.id !== param.id))}
                                className="size-8 shrink-0 rounded-full text-destructive hover:bg-destructive/10 cursor-pointer"
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <p className="border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
                      Starter stubs &amp; judge drivers are auto-generated for Python, C++, Java, Go, JavaScript, and TypeScript on save. Arrays accept <code>[1,2,3]</code> or <code>1 2 3</code>; outputs are space-separated.
                    </p>
                  </div>

                  {allowedLanguages.length > 0 && (() => {
                    const currentLang = allowedLanguages.includes(activeRunnerLang)
                      ? activeRunnerLang
                      : allowedLanguages[0];
                    const signatureSpec = {
                      functionName: runnerFnName,
                      returnType: runnerReturnType,
                      params: runnerParams,
                    };
                    const starterPreview = generateStarterStubForLanguage(currentLang, signatureSpec);
                    const currentDriverValue = customRunnerTemplates[currentLang] ?? "";

                    return (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap gap-1.5">
                            {allowedLanguages.map((language) => {
                              const isActive = language === currentLang;
                              const isCustomized = Boolean(customRunnerTemplates[language]?.includes("{{USER_CODE}}"));
                              return (
                                <button
                                  key={language}
                                  type="button"
                                  onClick={() => setActiveRunnerLang(language)}
                                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${isActive
                                    ? "bg-brand text-white"
                                    : "border border-border bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                                    }`}
                                >
                                  {language.toUpperCase()}
                                  {isCustomized && <Check className="size-3" />}
                                </button>
                              );
                            })}
                          </div>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setShowAdvancedDrivers((prev) => !prev)}
                            className="h-8 gap-1.5 rounded-full px-3 text-xs font-semibold cursor-pointer"
                          >
                            <SlidersHorizontal className="size-3.5" />
                            {showAdvancedDrivers ? "Hide judge driver" : "Customize driver"}
                          </Button>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium text-muted-foreground">
                            Learner starter code preview ({currentLang.toUpperCase()})
                          </Label>
                          <pre className="overflow-x-auto rounded-xl border border-border/70 bg-muted/30 p-3 font-mono text-xs text-foreground">
                            {starterPreview}
                          </pre>
                        </div>

                        {showAdvancedDrivers && (
                          <div className="space-y-2 rounded-xl border border-border/70 bg-muted/20 p-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <Label htmlFor={`lab-runner-${currentLang}`} className="text-xs font-semibold">
                                {currentLang.toUpperCase()} judge driver override (optional)
                              </Label>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  if (!runnerFnName.trim()) {
                                    toast.error("Enter a function name first.");
                                    return;
                                  }
                                  setCustomRunnerTemplates({});
                                  toast.success("Cleared custom drivers; generated runners will follow the signature.");
                                }}
                                className="h-7 gap-1.5 rounded-full border-brand/25 bg-brand-soft px-3 text-xs font-semibold text-brand hover:bg-brand/15 cursor-pointer"
                              >
                                <Wand2 className="size-3" />
                                Reset all drivers
                              </Button>
                            </div>
                            <Textarea
                              id={`lab-runner-${currentLang}`}
                              rows={8}
                              value={currentDriverValue}
                              onChange={(event) =>
                                setCustomRunnerTemplates((current) => ({
                                  ...current,
                                  [currentLang]: event.target.value,
                                }))
                              }
                              placeholder="Leave empty to auto-generate on save, or customize with {{USER_CODE}}"
                              className="rounded-md font-mono text-xs"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </>
              )}
            </Card>
          )}
        </div>

        {/* Right Column (4 cols) */}
        <div className="flex flex-col gap-6 lg:col-span-4">
          {/* Card 3: Code Workspace (Guided & Practice only) */}
          {category !== LabCategory.Project && (
            <Card className="rounded-2xl border border-border p-5 shadow-2xs">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-border/60">
                <div className="flex items-center gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                    <Code2 className="size-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-foreground">
                      {category === LabCategory.Practice ? "Allowed Languages" : "Code Workspace"}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {category === LabCategory.Practice
                        ? "Select the programming languages students can use."
                        : "(Optional) Provide starter code or setup for the lab."}
                    </p>
                  </div>
                </div>
                {category === LabCategory.Practice && (
                  <button
                    type="button"
                    onClick={() =>
                      setAllowedLanguages(
                        (executionMode === "function"
                          ? ALLOWED_LAB_LANGUAGES.filter((l) => FUNCTION_RUNNER_LANGS.has(l.id))
                          : ALLOWED_LAB_LANGUAGES
                        ).map((l) => l.id),
                      )
                    }
                    className="shrink-0 text-xs font-semibold text-brand hover:underline cursor-pointer"
                  >
                    Select All
                  </button>
                )}
              </div>

              <div className="mt-4 flex flex-col gap-3">
                {/* Allowed Languages (for Practice Labs, mirroring Contest) */}
                {category === LabCategory.Practice && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {ALLOWED_LAB_LANGUAGES.map((lang) => {
                      const checked = allowedLanguages.includes(lang.id);
                      return (
                        <label
                          key={lang.id}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition-all ${checked
                            ? "border-brand/35 bg-brand/5"
                            : "border-border bg-card hover:bg-muted/30"
                            }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-foreground">{lang.name}</div>
                          </div>
                          <Checkbox
                            checked={checked}
                            onCheckedChange={() =>
                              setAllowedLanguages((prev) =>
                                prev.includes(lang.id)
                                  ? prev.filter((item) => item !== lang.id)
                                  : [...prev, lang.id],
                              )
                            }
                          />
                        </label>
                      );
                    })}
                  </div>
                )}

                {/* Starter Code Toggle Row (for Guided labs; Practice uses language templates) */}
                {category === LabCategory.Guided && (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-foreground">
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
                                <Pencil className="size-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveStarterFile(file.id)}
                                className="p-1 hover:text-destructive cursor-pointer"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}

                        <button
                          type="button"
                          onClick={() => setIsFileDialogOpen(true)}
                          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-dashed border-border text-xs font-semibold text-brand hover:border-brand/60 hover:bg-brand/5 cursor-pointer transition-colors"
                        >
                          <Plus className="size-3.5" />
                          Add Another File
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </Card>
          )}

          {/* Card 4: Submission & Grading */}
          <Card className="rounded-2xl border border-border p-5 shadow-2xs">
            <div className="flex items-center gap-3 pb-3 border-b border-border/60">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <Trophy className="size-4" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-foreground">Submission &amp; Grading</h3>
                <p className="text-xs text-muted-foreground">
                  How students will submit and get graded.
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3.5">
              {category !== LabCategory.Practice && (
                <div className="col-span-2 flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-foreground">
                    Submission Type
                  </label>
                  {(() => {
                    const options = category === LabCategory.Project ? PROJECT_SUBMISSION_OPTIONS : SUBMISSION_OPTIONS;
                    return (
                      <Select
                        value={String(submissionType)}
                        onValueChange={(val) => setSubmissionType(pickEnum(val, options, options[0].value))}
                      >
                        <SelectTrigger className="h-10 w-full justify-between rounded-xl text-sm font-medium">
                          <SelectValue>
                            {options.find((o) => o.value === submissionType)?.label ?? options[0].label}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {options.map((option) => (
                            <SelectItem key={option.value} value={String(option.value)}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    );
                  })()}
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">
                  Total Points
                </label>
                <Input
                  type="number"
                  value={totalPoints}
                  min={1}
                  placeholder="e.g. 100"
                  onChange={(e) => setTotalPoints(e.target.value)}
                  className="h-10 rounded-xl text-sm font-medium"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="pass-points" className="text-sm font-medium text-foreground">
                  Pass Points
                </label>
                <Input
                  id="pass-points"
                  type="number"
                  value={passPoints}
                  min={0}
                  max={Number(totalPoints) > 0 ? Number(totalPoints) : undefined}
                  placeholder="e.g. 70"
                  onChange={(e) => setPassPoints(e.target.value)}
                  className="h-10 rounded-xl text-sm font-medium"
                />
                <span className="text-xs text-muted-foreground">
                  Students need at least this many{totalPoints ? ` of the ${totalPoints} points` : " points"} to pass.
                </span>
              </div>

              {/* Allowed Attempts */}
              <div className="col-span-2 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="max-attempts" className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <RotateCcw className="size-3.5 text-muted-foreground" />
                    Allowed Attempts
                  </label>
                  <span className="text-xs text-muted-foreground font-normal">
                    Optional
                  </span>
                </div>
                <Input
                  id="max-attempts"
                  type="number"
                  min={1}
                  max={100}
                  value={maxAttempts ?? ""}
                  placeholder="Unlimited (e.g. 3)"
                  onChange={(e) => {
                    const val = e.target.value.trim();
                    setMaxAttempts(val === "" ? null : Math.max(1, parseInt(val, 10) || 1));
                  }}
                  className="h-10 rounded-xl text-sm font-medium"
                />
                <span className="text-xs text-muted-foreground">
                  Leave empty for unlimited student submissions.
                </span>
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
                <h3 className="text-base font-semibold text-foreground">Visibility &amp; Schedule</h3>
                <p className="text-xs text-muted-foreground">
                  Control when and to whom this lab is visible.
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3.5">
              {/* Visibility Select */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">Visibility</label>
                <Select
                  value={String(visibility)}
                  onValueChange={(val) => setVisibility(pickEnum(val, VISIBILITY_OPTIONS, ContentVisibility.VisibleToStudents))}
                >
                  <SelectTrigger className="h-10 w-full rounded-xl text-sm font-medium">
                    <SelectValue>
                      <span className="flex items-center gap-1.5">
                        {visibility === ContentVisibility.VisibleToStudents && <Eye className="size-3.5 text-brand" />}
                        {VISIBILITY_OPTIONS.find((o) => o.value === visibility)?.label}
                      </span>
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {VISIBILITY_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={String(option.value)}>
                        <span className="flex items-center gap-1.5">
                          {option.value === ContentVisibility.VisibleToStudents && <Eye className="size-3.5 text-brand" />}
                          {option.label}
                        </span>
                      </SelectItem>
                    ))}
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
                  className="text-sm font-medium text-foreground cursor-pointer"
                >
                  Schedule Availability
                </label>
              </div>

              {/* Date Inputs */}
              {isScheduled && (
                <div className="flex flex-col gap-2.5 pt-1">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-muted-foreground font-medium">From</span>
                    <DatePicker
                      date={availableFrom}
                      onDateChange={setAvailableFrom}
                      placeholder="Select start date"
                      className="h-10 rounded-xl text-sm font-medium"
                      clearable
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-muted-foreground font-medium">To</span>
                    <DatePicker
                      date={availableUntil}
                      onDateChange={setAvailableUntil}
                      minDate={availableFrom}
                      placeholder="Select end date"
                      className="h-10 rounded-xl text-sm font-medium"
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
            <DialogTitle className="text-base font-bold">Add Attachment or Media</DialogTitle>
            <DialogDescription className="text-xs">
              Upload video, document, or provide a link for this lab.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 py-1 text-sm">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">Type</label>
              <Select
                value={String(newAttType)}
                onValueChange={(val) => {
                  const nextType = Number(val) as AttachmentType;
                  if (nextType !== newAttType) {
                    const wasExternal = newAttType === AttachmentType.ExternalUrl;
                    const isExternal = nextType === AttachmentType.ExternalUrl;
                    if (wasExternal !== isExternal) {
                      setNewAttUrl("");
                      setNewAttFileName(null);
                    }
                    setNewAttType(nextType);
                  }
                }}
              >
                <SelectTrigger className="h-10 w-full rounded-xl text-sm">
                  <SelectValue>
                    {newAttType === AttachmentType.Video
                      ? "Video Attachment"
                      : newAttType === AttachmentType.ExternalUrl
                        ? "External Documentation Link"
                        : "File / Document"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={String(AttachmentType.File)}>File / Document</SelectItem>
                  <SelectItem value={String(AttachmentType.Video)}>Video Attachment</SelectItem>
                  <SelectItem value={String(AttachmentType.ExternalUrl)}>External Documentation Link</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {newAttType !== AttachmentType.ExternalUrl ? (
              <div className="flex flex-col gap-2 rounded-xl border border-dashed border-border p-3.5 bg-muted/20">
                <span className="font-semibold text-foreground flex items-center gap-1.5 text-sm">
                  <UploadCloud className="size-4 text-brand" />
                  {newAttType === AttachmentType.Video ? "Upload Video" : "Upload Document or File"}
                </span>
                <p className="text-xs text-muted-foreground">
                  {newAttType === AttachmentType.Video
                    ? "Upload a video file (.mp4, .webm, .mov, .mkv, .avi) up to 100 MB."
                    : "Upload documents, spreadsheets, code files, images, or archives up to 100 MB."}
                </p>
                <input
                  type="file"
                  accept={newAttType === AttachmentType.Video ? "video/*" : undefined}
                  disabled={isUploadingMedia}
                  onChange={async (e) => {
                    const input = e.currentTarget;
                    const file = input.files?.[0];
                    if (!file) return;
                    try {
                      setIsUploadingMedia(true);
                      const res = await uploadMediaMutation.mutateAsync(file);
                      const data = res.data;
                      if (data?.url) {
                        setNewAttUrl(data.url);
                        setNewAttFileName(data.fileName || file.name);
                        if (!newAttTitle.trim()) setNewAttTitle(data.fileName || file.name);
                        if (file.type.startsWith("video/")) {
                          setNewAttType(AttachmentType.Video);
                        } else {
                          setNewAttType(AttachmentType.File);
                        }
                        toast.success(`Uploaded ${file.name}`);
                      }
                    } catch (err) {
                      const msg = err instanceof Error ? err.message : "Failed to upload media";
                      toast.error(msg);
                    } finally {
                      setIsUploadingMedia(false);
                      input.value = "";
                    }
                  }}
                  className="text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-brand file:text-white hover:file:bg-brand-light cursor-pointer"
                />
                {isUploadingMedia && (
                  <div className="flex items-center gap-2 text-xs text-brand font-medium">
                    <Loader2 className="size-3.5 animate-spin" />
                    Uploading media to storage...
                  </div>
                )}
                {!isUploadingMedia && newAttFileName && newAttUrl && (
                  <div className="text-xs font-medium text-emerald-700">
                    Uploaded: {newAttFileName}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium">Link URL</label>
                <Input
                  type="url"
                  value={newAttUrl}
                  maxLength={2000}
                  onChange={(e) => setNewAttUrl(e.target.value)}
                  placeholder="https://..."
                  className="h-10 rounded-xl text-sm font-mono"
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">Title</label>
              <Input
                value={newAttTitle}
                maxLength={300}
                onChange={(e) => setNewAttTitle(e.target.value)}
                placeholder={
                  newAttType === AttachmentType.ExternalUrl
                    ? "e.g. MDN Documentation"
                    : newAttType === AttachmentType.Video
                      ? "e.g. Lab Walkthrough Video"
                      : "e.g. Starter Dataset or Lab Guide"
                }
                className="h-10 rounded-xl text-sm"
              />
            </div>
          </div>

          <DialogFooter className="gap-2.5">
            <Button
              variant="outline"
              onClick={() => setIsAttachmentDialogOpen(false)}
              className="h-9 rounded-xl px-4 text-sm font-medium"
            >
              Cancel
            </Button>
            <Button
              disabled={isUploadingMedia}
              onClick={handleAddAttachment}
              className="h-9 rounded-xl bg-brand px-4 text-white hover:bg-brand-light text-sm font-semibold"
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
          <div className="flex flex-col gap-3 py-2 text-sm">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">File Name</label>
              <Input
                value={newFileName}
                maxLength={255}
                onChange={(e) => setNewFileName(e.target.value)}
                placeholder="e.g. styles.css or script.js"
                className="h-10 rounded-xl text-sm font-mono"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">Boilerplate Code (Optional)</label>
              <Textarea
                value={newFileContent}
                rows={5}
                onChange={(e) => setNewFileContent(e.target.value)}
                placeholder="/* Starter code here */"
                className="rounded-xl text-sm font-mono resize-none"
              />
            </div>
          </div>
          <DialogFooter className="gap-2.5">
            <Button
              variant="outline"
              onClick={() => setIsFileDialogOpen(false)}
              className="h-9 rounded-xl px-4 text-sm font-medium"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddStarterFile}
              className="h-9 rounded-xl bg-brand px-4 text-white hover:bg-brand-light text-sm font-semibold"
            >
              Add File
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
