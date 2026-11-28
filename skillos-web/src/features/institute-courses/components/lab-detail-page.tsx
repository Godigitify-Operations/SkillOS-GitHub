"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileCode,
  FileText,
  Folder,
  Globe,
  Layers,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { DeleteConfirmDialog } from "@/components/ui/confirm-dialog";
import { getErrorMessage } from "@/services/errors";
import { publicEnv } from "@/env.public";
import { INSTITUTE_COURSES_PATH } from "@/lib/routes";
import {
  ContentVisibility,
  LabCategory,
  LabRuntimeLanguage,
  LabSubmissionType,
} from "@/services/types/enums";
import type {
  LabAttachmentDto,
  LabStarterFileDto,
  LabTestCaseDto,
  LessonLabItemDto,
  ModuleContentDto,
} from "@/services/institute-courses-api";
import {
  useCourseContentManagerDetail,
  useDeleteCourseLab,
} from "../hooks/use-institute-courses";

interface Props {
  slug: string;
  labId: string;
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

const RUNTIME_LANGUAGE_NAMES: Record<number, string> = {
  [LabRuntimeLanguage.JavaScript]: "JavaScript (Node.js)",
  [LabRuntimeLanguage.TypeScript]: "TypeScript",
  [LabRuntimeLanguage.Python]: "Python 3",
  [LabRuntimeLanguage.CSharp]: "C# (.NET)",
  [LabRuntimeLanguage.Java]: "Java",
  [LabRuntimeLanguage.Cpp]: "C++ (GCC)",
  [LabRuntimeLanguage.HtmlCssJs]: "HTML / CSS / JS",
  [LabRuntimeLanguage.Sql]: "SQL (PostgreSQL)",
  [LabRuntimeLanguage.Other]: "Custom Runtime",
};

export function LabDetailPage({ slug, labId }: Props) {
  const router = useRouter();
  const { data: course, isLoading, isError } = useCourseContentManagerDetail(slug);
  const deleteLabMutation = useDeleteCourseLab(slug);

  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const [copiedCode, setCopiedCode] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // Locate the lab across all modules
  const {
    currentModule,
    currentLab,
    allLabsInModule,
    nextLab,
    prevLab,
  } = useMemo(() => {
    if (!course?.modules) {
      return {
        currentModule: null,
        currentLab: null,
        allLabsInModule: [],
        nextLab: null,
        prevLab: null,
      };
    }

    let foundMod: ModuleContentDto | null = null;
    let foundLab: LessonLabItemDto | null = null;
    let foundIdx = -1;

    for (const mod of course.modules) {
      const labs = mod.labs ?? [];
      const idx = labs.findIndex(
        (l) => String(l.labId) === labId || String(l.lessonId) === labId
      );
      if (idx !== -1) {
        foundMod = mod;
        foundLab = labs[idx];
        foundIdx = idx;
        break;
      }
    }

    const labs = foundMod?.labs ?? [];
    const prev = foundIdx > 0 ? labs[foundIdx - 1] : null;
    const next = foundIdx >= 0 && foundIdx < labs.length - 1 ? labs[foundIdx + 1] : null;

    return {
      currentModule: foundMod,
      currentLab: foundLab,
      allLabsInModule: labs,
      nextLab: next,
      prevLab: prev,
    };
  }, [course, labId]);

  const handleCopyStarterCode = (code: string) => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    toast.success("Starter code copied to clipboard");
    setTimeout(() => setCopiedCode(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 pb-12">
        <Skeleton className="h-6 w-48 rounded-lg" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Skeleton className="lg:col-span-8 h-96 rounded-2xl" />
          <Skeleton className="lg:col-span-4 h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError || !course || !currentLab) {
    return (
      <div className="flex flex-col gap-6 pb-12">
        <Link
          href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors w-fit"
        >
          <ArrowLeft className="size-3.5" />
          Back to Course
        </Link>
        <Card className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border-dashed">
          <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive mb-3">
            <Code2 className="size-6" />
          </div>
          <h3 className="text-base font-bold text-foreground">Lab Not Found</h3>
          <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-5">
            The requested coding lab could not be found in this course curriculum. It may have been relocated or removed.
          </p>
          <Link href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}`}>
            <Button variant="outline" size="sm" className="rounded-xl text-xs font-semibold">
              Return to Manage Course
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  const categoryId = currentLab.category ?? LabCategory.Guided;
  const isGuided = categoryId === LabCategory.Guided;
  const isProject = categoryId === LabCategory.Project;

  const submissionTypeId = currentLab.submissionType ?? LabSubmissionType.Code;
  const runtimeLanguageName = currentLab.runtimeLanguage
    ? RUNTIME_LANGUAGE_NAMES[currentLab.runtimeLanguage] ?? "General Programming"
    : "Standard Code Execution";

  const starterFiles: LabStarterFileDto[] = currentLab.starterFiles ?? [];
  const testCases: LabTestCaseDto[] = currentLab.testCases ?? [];
  const attachments: LabAttachmentDto[] = currentLab.attachments ?? [];

  const submissionRate =
    currentLab.totalStudentsCount > 0
      ? Math.round((currentLab.submittedCount / currentLab.totalStudentsCount) * 100)
      : 0;

  const currentFile = starterFiles[activeFileIndex] ?? starterFiles[0];

  const handleDeleteLab = async () => {
    try {
      await deleteLabMutation.mutateAsync(currentLab.labId || currentLab.lessonId || "");
      toast.success("Lab deleted successfully");
      setIsDeleteDialogOpen(false);
      router.push(`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}`);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err) || "Failed to delete lab");
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* Top Breadcrumb & Quick Controls */}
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

        <div className="flex items-center gap-2">
          {/* Edit Button */}
          <Link
            href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/labs/${encodeURIComponent(currentLab.labId || currentLab.lessonId || "")}/edit`}
          >
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 rounded-xl text-xs font-semibold border-border bg-card hover:bg-brand-tint hover:text-brand hover:border-brand/40"
            >
              <Edit3 className="size-3.5" />
              Edit Lab
            </Button>
          </Link>

          {/* Delete Button */}
          <Button
            variant="outline"
            size="sm"
            disabled={deleteLabMutation.isPending}
            onClick={() => setIsDeleteDialogOpen(true)}
            className="h-8 gap-1.5 rounded-xl text-xs font-semibold border-border bg-card hover:bg-rose-50 hover:text-rose-600 hover:border-rose-300"
          >
            <Trash2 className="size-3.5" />
            Delete Lab
          </Button>

          {/* Sibling navigation */}
          {prevLab ? (
            <Link
              href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/labs/${encodeURIComponent(prevLab.labId || prevLab.lessonId || "")}`}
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

          {nextLab ? (
            <Link
              href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/labs/${encodeURIComponent(nextLab.labId || nextLab.lessonId || "")}`}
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
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-brand mt-0.5">
              <Code2 className="size-6 text-brand" />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge
                  variant="secondary"
                  className="font-mono text-xs font-bold px-2.5 py-0.5 bg-brand-tint/60 text-brand border border-brand/20"
                >
                  Lab {currentLab.labNumber || "1.1"}
                </Badge>

                {isGuided ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300">
                    Guided Lab
                  </span>
                ) : isProject ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                    Capstone Project
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-xs font-semibold text-purple-700 dark:border-purple-800 dark:bg-purple-950/40 dark:text-purple-300">
                    Practice Lab
                  </span>
                )}

                {currentLab.visibility === ContentVisibility.VisibleToStudents && (
                  <Badge variant="outline" className="text-xs px-2 py-0.5 text-emerald-600 border-emerald-300 bg-emerald-50">
                    Visible to Students
                  </Badge>
                )}
                {currentLab.visibility === ContentVisibility.Draft && (
                  <Badge variant="outline" className="text-xs px-2 py-0.5 text-amber-600 border-amber-300 bg-amber-50">
                    Draft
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
                {currentLab.title}
              </h1>

              {currentLab.shortDescription && (
                <p className="text-xs sm:text-sm text-muted-foreground max-w-3xl leading-relaxed">
                  {currentLab.shortDescription}
                </p>
              )}

              {/* Badges / Metrics bar */}
              <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1 flex-wrap">
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                  <Trophy className="size-3.5 text-amber-500" />
                  {currentLab.points} Total Points
                  {currentLab.passPoints ? (
                    <span className="text-muted-foreground font-normal">
                      (Pass: {currentLab.passPoints} Pts)
                    </span>
                  ) : null}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5">
                  <FileCode className="size-3.5 text-brand" />
                  {runtimeLanguageName}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5">
                  <Timer className="size-3.5 text-muted-foreground" />
                  {currentLab.timeLimitMinutes
                    ? `${currentLab.timeLimitMinutes} min limit`
                    : "Untimed"}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5">
                  <RotateCcw className="size-3.5 text-muted-foreground" />
                  {currentLab.maxAttempts
                    ? `${currentLab.maxAttempts} Attempts allowed`
                    : "Unlimited Attempts"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Main 2-Column Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Instructions, Starter Files, Tests */}
        <div className="flex flex-col gap-6 lg:col-span-8">
          {/* Section 1: Lab Problem Statement & Instructions */}
          <Card className="rounded-2xl border border-border p-6 shadow-2xs bg-card">
            <div className="flex items-center gap-2 pb-4 border-b border-border/80 mb-5">
              <BookOpen className="size-4 text-brand" />
              <h3 className="text-sm font-bold text-foreground">
                Lab Instructions & Problem Statement
              </h3>
            </div>

            {currentLab.labContent ? (
              <div
                className="prose prose-sm dark:prose-invert max-w-none text-xs sm:text-sm text-foreground/90 leading-relaxed font-sans [&_p]:mb-2.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_h1]:text-base [&_h2]:text-sm [&_h3]:text-xs [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-bold [&_h1]:mb-2 [&_h2]:mb-2 [&_h3]:mb-1 [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:font-mono [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:rounded-xl"
                dangerouslySetInnerHTML={{ __html: currentLab.labContent }}
              />
            ) : (
              <div className="py-6 text-center text-xs text-muted-foreground">
                No formal written instructions provided for this lab. Students solve according to the starter code and test specifications.
              </div>
            )}
          </Card>

          {/* Section 2: Starter Code Files */}
          <Card className="rounded-2xl border border-border overflow-hidden shadow-2xs bg-card">
            <div className="border-b border-border/80 px-5 py-3.5 flex items-center justify-between bg-muted/20">
              <div className="flex items-center gap-2">
                <Code2 className="size-4 text-brand" />
                <h3 className="text-xs font-bold text-foreground">Starter Code & Environment Files</h3>
                <Badge variant="secondary" className="text-[11px] font-mono px-2 py-0">
                  {starterFiles.length} {starterFiles.length === 1 ? "File" : "Files"}
                </Badge>
              </div>

              {currentFile && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleCopyStarterCode(currentFile.content ?? "")}
                  className="h-7 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1.5"
                >
                  {copiedCode ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
                  {copiedCode ? "Copied" : "Copy Code"}
                </Button>
              )}
            </div>

            {starterFiles.length > 0 ? (
              <div>
                {/* File Tabs */}
                <div className="flex items-center border-b border-border/70 bg-muted/30 px-3 overflow-x-auto">
                  {starterFiles.map((file, fIdx) => (
                    <button
                      key={file.id || file.fileName || fIdx}
                      type="button"
                      onClick={() => setActiveFileIndex(fIdx)}
                      className={`flex items-center gap-2 px-3.5 py-2 text-xs font-mono font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${activeFileIndex === fIdx
                          ? "border-brand text-brand bg-card font-semibold"
                          : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/40"
                        }`}
                    >
                      <FileCode className="size-3.5" />
                      <span>{file.fileName}</span>
                      {file.isReadOnly && (
                        <span className="text-[10px] text-muted-foreground font-sans bg-muted px-1.5 rounded">
                          read-only
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {/* Code Body */}
                <div className="relative bg-slate-950 text-slate-100 p-4 font-mono text-xs overflow-x-auto max-h-[420px] rounded-b-2xl">
                  {currentFile?.content ? (
                    <pre className="leading-relaxed">
                      <code>{currentFile.content}</code>
                    </pre>
                  ) : (
                    <span className="text-slate-500 italic">File is currently empty.</span>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center flex flex-col items-center justify-center gap-2">
                <FileCode className="size-8 text-muted-foreground/40" />
                <p className="text-xs text-muted-foreground">
                  No starter code files configured. Students begin with a blank workspace in the target runtime.
                </p>
                <Link
                  href={`${INSTITUTE_COURSES_PATH}/${encodeURIComponent(slug)}/labs/${encodeURIComponent(currentLab.labId || currentLab.lessonId || "")}/edit`}
                >
                  <Button variant="outline" size="sm" className="rounded-xl text-xs font-semibold mt-1">
                    Add Starter Files
                  </Button>
                </Link>
              </div>
            )}
          </Card>

          {/* Section 3: Test Cases & Auto-Grading Rules */}
          <Card className="rounded-2xl border border-border p-5 shadow-2xs bg-card">
            <div className="flex items-center justify-between pb-3 border-b border-border/80 mb-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-brand" />
                <h3 className="text-sm font-bold text-foreground">Test Cases & Evaluation Criteria</h3>
                <Badge variant="secondary" className="text-[11px] font-mono px-2 py-0">
                  {testCases.length} Tests
                </Badge>
              </div>
              <span className="text-[11px] text-muted-foreground">
                Auto-executed on submission
              </span>
            </div>

            {testCases.length > 0 ? (
              <div className="flex flex-col gap-3">
                {testCases.map((tc, tIdx) => (
                  <div
                    key={tc.id || tIdx}
                    className="rounded-xl border border-border/80 bg-muted/20 p-4 flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[11px] font-mono font-semibold">
                          Case {tIdx + 1}
                        </Badge>
                        <span className="text-xs font-semibold text-foreground">
                          {tc.title || `Evaluation Case ${tIdx + 1}`}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {tc.isHidden ? (
                          <span className="text-[10px] uppercase font-bold text-amber-700 bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300 px-2 py-0.5 rounded-full">
                            Hidden Test
                          </span>
                        ) : (
                          <span className="text-[10px] uppercase font-bold text-sky-700 bg-sky-100 dark:bg-sky-950/60 dark:text-sky-300 px-2 py-0.5 rounded-full">
                            Public Test
                          </span>
                        )}
                        <Badge variant="secondary" className="font-semibold text-xs">
                          {tc.pointsWeight ?? 0} Pts
                        </Badge>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                      {/* Input */}
                      <div className="flex flex-col gap-1">
                        <span className="text-[11px] font-semibold text-muted-foreground">
                          Sample Input:
                        </span>
                        <div className="bg-muted/50 border border-border rounded-lg p-2 font-mono text-[11px] text-foreground overflow-x-auto max-h-24">
                          {tc.input ? (
                            <pre className="whitespace-pre-wrap">{tc.input}</pre>
                          ) : (
                            <span className="text-muted-foreground italic">None (Parameterless)</span>
                          )}
                        </div>
                      </div>

                      {/* Expected Output */}
                      <div className="flex flex-col gap-1">
                        <span className="text-[11px] font-semibold text-muted-foreground">
                          Expected Output:
                        </span>
                        <div className="bg-muted/50 border border-border rounded-lg p-2 font-mono text-[11px] text-foreground overflow-x-auto max-h-24">
                          {tc.expectedOutput ? (
                            <pre className="whitespace-pre-wrap">{tc.expectedOutput}</pre>
                          ) : (
                            <span className="text-muted-foreground italic">Exit code 0</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-1.5">
                <Sparkles className="size-6 text-brand/50" />
                <p>No automated test cases configured.</p>
                <span className="text-[11px]">
                  Instructors can evaluate student code manually or attach automated test specifications.
                </span>
              </div>
            )}
          </Card>

          {/* Section 4: Attached Datasets & Handouts */}
          {attachments.length > 0 && (
            <Card className="rounded-2xl border border-border p-5 shadow-2xs bg-card">
              <div className="flex items-center justify-between pb-3 border-b border-border/80 mb-3">
                <div className="flex items-center gap-2">
                  <FileText className="size-4 text-brand" />
                  <h3 className="text-sm font-bold text-foreground">Lab Reference Materials</h3>
                </div>
                <Badge variant="secondary" className="text-xs">
                  {attachments.length}
                </Badge>
              </div>

              <div className="divide-y divide-border/60">
                {attachments.map((att, aIdx) => (
                  <div
                    key={att.id || aIdx}
                    className="flex items-center justify-between py-3 px-2 rounded-xl hover:bg-muted/20 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                        <FileText className="size-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-semibold text-foreground truncate">
                          {att.title}
                        </span>
                        <span className="text-[11px] text-muted-foreground">Reference attachment</span>
                      </div>
                    </div>

                    <a
                      href={resolveMediaUrl(att.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-border bg-card hover:border-brand hover:text-brand transition-colors"
                    >
                      <Download className="size-3.5" />
                      Download
                    </a>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Right Column (4 cols): Submissions, Settings, Sibling Labs */}
        <div className="flex flex-col gap-6 lg:col-span-4">
          {/* Submission Analytics Card */}
          <Card className="rounded-2xl border border-border p-5 shadow-2xs bg-card">
            <div className="flex items-center justify-between pb-3 border-b border-border/80 mb-4">
              <div className="flex items-center gap-2">
                <Users className="size-4 text-brand" />
                <h4 className="text-sm font-bold text-foreground">Submissions Progress</h4>
              </div>
              <Badge variant="secondary" className="text-xs font-semibold">
                {submissionRate}%
              </Badge>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground font-medium">Completed Submissions</span>
                <span className="font-bold text-foreground">
                  {currentLab.submittedCount} / {currentLab.totalStudentsCount || 0} Students
                </span>
              </div>

              <Progress value={submissionRate} className="h-2 rounded-full" />

              <div className="grid grid-cols-2 gap-2 pt-2">
                <div className="rounded-xl border border-border bg-muted/20 p-3 text-center">
                  <span className="text-lg font-bold text-foreground">
                    {currentLab.submittedCount}
                  </span>
                  <span className="block text-[11px] text-muted-foreground mt-0.5">
                    Submitted
                  </span>
                </div>

                <div className="rounded-xl border border-border bg-muted/20 p-3 text-center">
                  <span className="text-lg font-bold text-foreground">
                    {Math.max(0, (currentLab.totalStudentsCount || 0) - currentLab.submittedCount)}
                  </span>
                  <span className="block text-[11px] text-muted-foreground mt-0.5">
                    Pending
                  </span>
                </div>
              </div>

              <Link
                href="/institute-admin/submissions"
                className="inline-flex items-center justify-center gap-1.5 w-full mt-2 py-2 text-xs font-semibold rounded-xl border border-border bg-card hover:border-brand hover:text-brand transition-colors"
              >
                <span>Review Student Submissions</span>
                <ExternalLink className="size-3.5" />
              </Link>
            </div>
          </Card>

          {/* Lab Configuration Specifications */}
          <Card className="rounded-2xl border border-border p-5 shadow-2xs bg-card">
            <h4 className="text-sm font-bold text-foreground pb-3 border-b border-border/80 mb-3">
              Lab Specifications
            </h4>

            <div className="flex flex-col gap-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Execution Runtime</span>
                <span className="font-semibold text-foreground">{runtimeLanguageName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Submission Type</span>
                <span className="font-semibold text-foreground">
                  {submissionTypeId === LabSubmissionType.Code
                    ? "Interactive Code"
                    : submissionTypeId === LabSubmissionType.File
                      ? "File Upload"
                      : "Repository Link"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Pass Score</span>
                <span className="font-semibold text-foreground">
                  {currentLab.passPoints ? `${currentLab.passPoints} Points` : "None"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Allowed Attempts</span>
                <span className="font-semibold text-foreground">
                  {currentLab.maxAttempts ? `${currentLab.maxAttempts} Attempts` : "Unlimited"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Time Allowance</span>
                <span className="font-semibold text-foreground">
                  {currentLab.timeLimitMinutes ? `${currentLab.timeLimitMinutes} minutes` : "Untimed"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Availability</span>
                <span className="font-semibold text-foreground">
                  {currentLab.availableFrom
                    ? `From ${new Date(currentLab.availableFrom).toLocaleDateString()}`
                    : "Always Open"}
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Delete Lab Modal */}
      <DeleteConfirmDialog
        open={isDeleteDialogOpen}
        onOpenChange={(open) => {
          if (!open && !deleteLabMutation.isPending) {
            setIsDeleteDialogOpen(false);
          }
        }}
        title="Delete Lab"
        itemName={currentLab.title}
        onConfirm={handleDeleteLab}
        loading={deleteLabMutation.isPending}
        closeOnConfirm={false}
      />
    </div>
  );
}
