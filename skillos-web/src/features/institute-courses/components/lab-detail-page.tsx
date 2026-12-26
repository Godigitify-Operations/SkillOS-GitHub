"use client";

import { createElement, useMemo, useState, useSyncExternalStore } from "react";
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
  Code2,
  Copy,
  Download,
  Edit3,
  FileCode,
  FileText,
  Folder,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Trash2,
  Trophy,
  Upload,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { ProgressRing } from "@/components/shared/progress-ring";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DeleteConfirmDialog } from "@/components/ui/confirm-dialog";
import { getErrorMessage } from "@/services/errors";
import { resolveMediaUrl } from "../lib/media-url";
import {
  ADMIN_COURSES_PATH,
  ADMIN_SUBMISSIONS_PATH,
  INSTITUTE_SUBMISSIONS_PATH,
  MENTOR_COURSES_PATH,
  MENTOR_SUBMISSIONS_PATH,
} from "@/lib/routes";
import { buildListQueryString } from "@/features/institute-submissions/utils/submission-format";
import { useCoursesBasePath } from "../hooks/use-courses-base-path";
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

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code key={idx} className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

const SAFE_HTML_TAGS = new Set([
  "p", "br", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li",
  "h1", "h2", "h3", "blockquote", "pre", "code", "a", "table", "thead",
  "tbody", "tr", "th", "td",
]);
const BLOCKED_HTML_TAGS = new Set(["script", "style", "iframe", "object", "embed", "svg", "math", "template"]);

function safeLabHtmlNodes(html: string): React.ReactNode[] {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  const visit = (node: Node, key: string): React.ReactNode => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent;
    if (!(node instanceof Element)) return null;

    const tag = node.tagName.toLowerCase();
    if (BLOCKED_HTML_TAGS.has(tag)) return null;
    const children = Array.from(node.childNodes).map((child, index) => visit(child, `${key}-${index}`));
    if (!SAFE_HTML_TAGS.has(tag)) return <>{children}</>;

    if (tag === "a") {
      const href = node.getAttribute("href")?.trim();
      let safeHref: string | undefined;
      if (href) {
        try {
          const parsedHref = new URL(href, window.location.origin);
          if (["http:", "https:", "mailto:", "tel:"].includes(parsedHref.protocol)) safeHref = href;
        } catch {
          safeHref = undefined;
        }
      }
      return createElement("a", {
        key,
        href: safeHref,
        title: node.getAttribute("title") ?? undefined,
        target: node.getAttribute("target") === "_blank" ? "_blank" : undefined,
        rel: node.getAttribute("target") === "_blank" ? "noopener noreferrer" : undefined,
        className: "text-brand underline underline-offset-2",
      }, children);
    }

    return createElement(tag, { key }, children);
  };

  return Array.from(parsed.body.childNodes).map((node, index) => visit(node, `html-${index}`));
}

function LabMarkdownContent({ content }: { content: string }) {
  const trimmed = content.trim();
  const containsHtml = /^<[a-z][\s\S]*>/i.test(trimmed);
  const isClient = useSyncExternalStore(() => () => {}, () => true, () => false);
  const safeHtml = useMemo(
    () => (containsHtml && isClient ? safeLabHtmlNodes(trimmed) : null),
    [containsHtml, isClient, trimmed],
  );

  if (containsHtml) {
    return (
      <div className="prose prose-sm dark:prose-invert max-w-none text-sm text-foreground/90 leading-relaxed font-sans [&_p]:mb-2.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_h1]:text-base [&_h2]:text-sm [&_h3]:text-sm [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-semibold [&_h1]:mb-2 [&_h2]:mb-2 [&_h3]:mb-1 [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:font-mono [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:rounded-xl">
        {safeHtml ?? trimmed.replace(/<[^>]*>/g, "")}
      </div>
    );
  }

  // Normalize single-line markdown strings where headings or list items are separated by spaces
  const normalized = trimmed
    .replace(/\s+(#{1,3}\s+)/g, "\n\n$1")
    .replace(/\s+-\s+(?=[A-Z0-9*`])/g, "\n- ");

  const lines = normalized.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let listItems: { ordered: boolean; text: string }[] = [];

  const flushList = (keyPrefix: number) => {
    if (listItems.length === 0) return;
    const isOrdered = listItems[0].ordered;
    const Tag = isOrdered ? "ol" : "ul";
    blocks.push(
      <Tag
        key={`list-${keyPrefix}`}
        className={isOrdered ? "mb-3 list-decimal space-y-1 pl-5 text-sm text-foreground/90" : "mb-3 list-disc space-y-1 pl-5 text-sm text-foreground/90"}
      >
        {listItems.map((item, i) => (
          <li key={i} className="leading-relaxed">
            {renderInlineMarkdown(item.text)}
          </li>
        ))}
      </Tag>,
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }
    if (line.startsWith("### ")) {
      flushList(idx);
      blocks.push(
        <h3 key={idx} className="mt-4 mb-1.5 text-sm font-semibold text-foreground first:mt-0">
          {renderInlineMarkdown(line.slice(4))}
        </h3>,
      );
      return;
    }
    if (line.startsWith("## ")) {
      flushList(idx);
      blocks.push(
        <h2 key={idx} className="mt-4 mb-1.5 text-sm font-bold text-foreground first:mt-0">
          {renderInlineMarkdown(line.slice(3))}
        </h2>,
      );
      return;
    }
    if (line.startsWith("# ")) {
      flushList(idx);
      blocks.push(
        <h1 key={idx} className="mb-2 text-base font-bold text-foreground">
          {renderInlineMarkdown(line.slice(2))}
        </h1>,
      );
      return;
    }
    const ulMatch = line.match(/^[-*]\s+(.+)$/);
    if (ulMatch) {
      if (listItems.length > 0 && listItems[0].ordered) flushList(idx);
      listItems.push({ ordered: false, text: ulMatch[1] });
      return;
    }
    const olMatch = line.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      if (listItems.length > 0 && !listItems[0].ordered) flushList(idx);
      listItems.push({ ordered: true, text: olMatch[1] });
      return;
    }
    flushList(idx);
    blocks.push(
      <p key={idx} className="mb-2.5 text-sm leading-relaxed text-foreground/90 last:mb-0">
        {renderInlineMarkdown(line)}
      </p>,
    );
  });
  flushList(lines.length);

  return <div className="max-w-none">{blocks}</div>;
}

interface Props {
  slug: string;
  labId: string;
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
  [LabRuntimeLanguage.Go]: "Go",
  [LabRuntimeLanguage.Other]: "Custom Runtime",
};

export function LabDetailPage({ slug, labId }: Props) {
  const coursesBasePath = useCoursesBasePath();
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
    nextLab,
    prevLab,
  } = useMemo(() => {
    if (!course?.modules) {
      return {
        currentModule: null,
        currentLab: null,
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
          href={`${coursesBasePath}/${encodeURIComponent(slug)}?tab=labs`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors w-fit"
        >
          <ArrowLeft className="size-3.5" />
          Back to Course
        </Link>
        <Card className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border-dashed">
          <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive mb-3">
            <Code2 className="size-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground">Lab Not Found</h3>
          <p className="text-sm text-muted-foreground max-w-sm mt-1 mb-5">
            The requested coding lab could not be found in this course curriculum. It may have been relocated or removed.
          </p>
          <Button nativeButton={false} render={<Link href={`${coursesBasePath}/${encodeURIComponent(slug)}?tab=labs`} />} variant="outline" className="h-9 rounded-xl px-4 text-sm font-medium">
            Return to Manage Course
          </Button>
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
      router.push(`${coursesBasePath}/${encodeURIComponent(slug)}?tab=labs`);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err) || "Failed to delete lab");
    }
  };

  const submissionsBasePath =
    coursesBasePath === ADMIN_COURSES_PATH
      ? ADMIN_SUBMISSIONS_PATH
      : coursesBasePath === MENTOR_COURSES_PATH
        ? MENTOR_SUBMISSIONS_PATH
        : INSTITUTE_SUBMISSIONS_PATH;
  const reviewSubmissionsQuery = buildListQueryString({
    cohortId: course.cohortId ?? undefined,
    programmeCourseId: course.programmeCourseId ?? undefined,
    workItemType: "Lab",
    workItemId: currentLab.labId ?? undefined,
  });
  const reviewSubmissionsHref = reviewSubmissionsQuery
    ? `${submissionsBasePath}?${reviewSubmissionsQuery}`
    : submissionsBasePath;

  return (
    <div className="flex flex-col gap-6">
      {/* Top Breadcrumb & Quick Controls */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link
            href={`${coursesBasePath}/${encodeURIComponent(slug)}?tab=labs`}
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
          {prevLab ? (
            <Button
              nativeButton={false}
              render={<Link href={`${coursesBasePath}/${encodeURIComponent(slug)}/labs/${encodeURIComponent(prevLab.labId || prevLab.lessonId || "")}`} />}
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

          {nextLab ? (
            <Button
              nativeButton={false}
              render={<Link href={`${coursesBasePath}/${encodeURIComponent(slug)}/labs/${encodeURIComponent(nextLab.labId || nextLab.lessonId || "")}`} />}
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
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="mt-0.5 flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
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

              <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                {currentLab.title}
              </h1>

              {currentLab.shortDescription && (
                <p className="text-sm text-muted-foreground max-w-3xl leading-relaxed">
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

          <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start">
            <Button
              nativeButton={false}
              render={<Link href={`${coursesBasePath}/${encodeURIComponent(slug)}/labs/${encodeURIComponent(currentLab.labId || currentLab.lessonId || "")}/edit`} />}
                variant="outline"
                className="h-10 gap-2 rounded-full border-border bg-card px-5 text-[15px] font-semibold hover:border-brand/40 hover:bg-brand-soft hover:text-brand cursor-pointer"
            >
                <Edit3 className="size-4" />
                Edit Lab
            </Button>

            <Button
              variant="destructive"
              disabled={deleteLabMutation.isPending}
              onClick={() => setIsDeleteDialogOpen(true)}
              className="h-10 gap-2 rounded-full px-5 text-[15px] font-semibold cursor-pointer"
            >
              <Trash2 className="size-4" />
              Delete Lab
            </Button>
          </div>
        </div>
      </Card>

      {/* Main 2-Column Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Instructions, Starter Files, Tests */}
        <div className="flex flex-col gap-6 lg:col-span-8">
          {/* Section 1: Lab Problem Statement & Instructions */}
          <Card className="gap-0 rounded-2xl border border-border bg-card p-6 shadow-xs">
            <div className="mb-4 flex items-center gap-3 border-b border-border/80 pb-3.5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <BookOpen className="size-4.5" />
              </div>
              <h3 className="text-base font-semibold text-foreground">
                Lab Instructions &amp; Problem Statement
              </h3>
            </div>

            {currentLab.labContent ? (
              <LabMarkdownContent content={currentLab.labContent} />
            ) : (
              <div className="py-6 text-center text-sm text-muted-foreground">
                No formal written instructions provided for this lab. Students solve according to the starter code and test specifications.
              </div>
            )}
          </Card>

          {/* Section 2: Starter Code Files */}
          <Card className="gap-0 overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
            <div className="border-b border-border/80 px-5 py-3.5 flex items-center justify-between bg-muted/20">
              <div className="flex items-center gap-2">
                <Code2 className="size-4 text-brand" />
                <h3 className="text-base font-semibold text-foreground">Starter Code &amp; Environment Files</h3>
                <Badge variant="secondary" className="text-xs font-mono px-2 py-0">
                  {starterFiles.length} {starterFiles.length === 1 ? "File" : "Files"}
                </Badge>
              </div>

              {currentFile && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleCopyStarterCode(currentFile.content ?? "")}
                  className="h-8 px-3 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground gap-1.5"
                >
                  {copiedCode ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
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
                        <span className="text-xs text-muted-foreground font-sans bg-muted px-1.5 rounded">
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
              <div className="p-8 text-center flex flex-col items-center justify-center gap-3">
                <FileCode className="size-8 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground max-w-md">
                  No starter code files configured. Students begin with a blank workspace in the target runtime.
                </p>
                <Button
                  nativeButton={false}
                  render={<Link href={`${coursesBasePath}/${encodeURIComponent(slug)}/labs/${encodeURIComponent(currentLab.labId || currentLab.lessonId || "")}/edit`} />}
                  variant="outline" className="h-10 rounded-full px-5 text-[15px] font-semibold"
                >
                    Add Starter Files
                </Button>
              </div>
            )}
          </Card>

          {/* Section 3: Test Cases & Auto-Grading Rules */}
          <Card className="gap-0 rounded-2xl border border-border bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-border/80 mb-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-brand" />
                <h3 className="text-base font-semibold text-foreground">Test Cases &amp; Evaluation Criteria</h3>
                <Badge variant="secondary" className="text-xs font-mono px-2 py-0">
                  {testCases.length} Tests
                </Badge>
              </div>
              <span className="text-xs text-muted-foreground">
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
                        <Badge variant="outline" className="text-xs font-mono font-semibold">
                          Case {tIdx + 1}
                        </Badge>
                        <span className="text-sm font-semibold text-foreground">
                          {tc.title || `Evaluation Case ${tIdx + 1}`}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {tc.isHidden ? (
                          <span className="text-xs font-semibold text-amber-700 bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300 px-2.5 py-0.5 rounded-full">
                            Hidden Test
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-sky-700 bg-sky-100 dark:bg-sky-950/60 dark:text-sky-300 px-2.5 py-0.5 rounded-full">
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
                        <span className="text-xs font-semibold text-muted-foreground">
                          Sample Input:
                        </span>
                        <div className="bg-muted/50 border border-border rounded-lg p-2.5 font-mono text-xs text-foreground overflow-x-auto max-h-24">
                          {tc.input ? (
                            <pre className="whitespace-pre-wrap">{tc.input}</pre>
                          ) : (
                            <span className="text-muted-foreground italic">None (Parameterless)</span>
                          )}
                        </div>
                      </div>

                      {/* Expected Output */}
                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-semibold text-muted-foreground">
                          Expected Output:
                        </span>
                        <div className="bg-muted/50 border border-border rounded-lg p-2.5 font-mono text-xs text-foreground overflow-x-auto max-h-24">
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
              <div className="py-6 text-center text-sm text-muted-foreground flex flex-col items-center justify-center gap-1.5">
                <Sparkles className="size-6 text-brand/50" />
                <p>No automated test cases configured.</p>
                <span className="text-xs">
                  Instructors can evaluate student code manually or attach automated test specifications.
                </span>
              </div>
            )}
          </Card>

          {/* Section 4: Attached Datasets & Handouts */}
          {attachments.length > 0 && (
            <Card className="gap-0 rounded-2xl border border-border bg-card p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-border/80 mb-3">
                <div className="flex items-center gap-2">
                  <FileText className="size-4 text-brand" />
                  <h3 className="text-base font-semibold text-foreground">Lab Reference Materials</h3>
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
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                        <FileText className="size-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-semibold text-foreground truncate">
                          {att.title}
                        </span>
                        <span className="text-xs text-muted-foreground">Reference attachment</span>
                      </div>
                    </div>

                    <a
                      href={resolveMediaUrl(att.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:border-brand/40 hover:bg-brand-soft hover:text-brand"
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
          <Card className="gap-0 rounded-2xl border border-border bg-card p-5 shadow-xs">
            <div className="mb-4 flex items-center gap-3 border-b border-border/80 pb-3.5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <Users className="size-4.5" />
              </div>
              <h4 className="text-base font-semibold text-foreground">Submissions Progress</h4>
            </div>

            <div className="flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-4 rounded-xl border border-border/70 bg-muted/25 p-3.5">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-medium text-muted-foreground">Completed Submissions</span>
                  <span className="text-sm font-bold tabular-nums text-foreground">
                    {currentLab.submittedCount} / {currentLab.totalStudentsCount || 0} Students
                  </span>
                </div>
                <ProgressRing
                  value={submissionRate}
                  size={56}
                  strokeWidth={5.5}
                  color="var(--brand)"
                  trackColor="color-mix(in srgb, var(--brand) 14%, transparent)"
                  label="Submissions Progress"
                >
                  <span className="text-xs font-extrabold tabular-nums text-brand">
                    {submissionRate}%
                  </span>
                </ProgressRing>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-border/70 bg-muted/25 p-3 text-center">
                  <span className="text-lg font-extrabold tabular-nums text-foreground">
                    {currentLab.submittedCount}
                  </span>
                  <span className="block text-xs text-muted-foreground mt-0.5">
                    Submitted
                  </span>
                </div>

                <div className="rounded-xl border border-border/70 bg-muted/25 p-3 text-center">
                  <span className="text-lg font-extrabold tabular-nums text-foreground">
                    {Math.max(0, (currentLab.totalStudentsCount || 0) - currentLab.submittedCount)}
                  </span>
                  <span className="block text-xs text-muted-foreground mt-0.5">
                    Pending
                  </span>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={() => router.push(reviewSubmissionsHref)}
                className="mt-1 w-full h-10 gap-1.5 rounded-full px-5 text-sm font-semibold"
              >
                <span>Review Student Submissions</span>
              </Button>
            </div>
          </Card>

          {/* Lab Configuration Specifications */}
          <Card className="gap-0 rounded-2xl border border-border bg-card p-5 shadow-xs">
            <div className="flex items-center gap-3 border-b border-border/80 pb-3.5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <SlidersHorizontal className="size-4.5" />
              </div>
              <h4 className="text-base font-semibold text-foreground">
                Lab Specifications
              </h4>
            </div>

            <div className="divide-y divide-border/60 text-sm">
              <div className="flex items-center justify-between gap-3 py-3">
                <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                  <FileCode className="size-3.5 text-brand" />
                  Execution Runtime
                </span>
                <span className="font-semibold text-foreground">{runtimeLanguageName}</span>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                  <Upload className="size-3.5 text-brand" />
                  Submission Type
                </span>
                <span className="font-semibold text-foreground">
                  {submissionTypeId === LabSubmissionType.Code
                    ? "Interactive Code"
                    : submissionTypeId === LabSubmissionType.File
                      ? "File Upload"
                      : "Repository Link"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                  <Trophy className="size-3.5 text-amber-500" />
                  Pass Score
                </span>
                <span className="font-semibold tabular-nums text-foreground">
                  {currentLab.passPoints ? `${currentLab.passPoints} Points` : "None"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                  <RotateCcw className="size-3.5 text-muted-foreground" />
                  Allowed Attempts
                </span>
                <span className="font-semibold text-foreground">
                  {currentLab.maxAttempts ? `${currentLab.maxAttempts} Attempts` : "Unlimited"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                  <Timer className="size-3.5 text-muted-foreground" />
                  Time Allowance
                </span>
                <span className="font-semibold text-foreground">
                  {currentLab.timeLimitMinutes ? `${currentLab.timeLimitMinutes} minutes` : "Untimed"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 pt-3">
                <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                  <Calendar className="size-3.5 text-muted-foreground" />
                  Availability
                </span>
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
