"use client";

import { useId, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AlertCircle, Check, CheckCircle2, ChevronDown, Code2, Link2, Loader2, Play, RotateCcw, Upload, X } from "lucide-react";
import { FaJava } from "react-icons/fa";
import {
  SiCplusplus,
  SiGo,
  SiJavascript,
  SiPython,
  SiTypescript,
} from "react-icons/si";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field } from "@/components/form/field";
import { Input } from "@/components/ui/input";
import { DotPill } from "@/components/shared/status-pill";
import type { RunLabSampleResult } from "@/services/learner-submissions-api";
import type { SubmissionDetail } from "../data/types";
import {
  uploadSubmissionFile,
  useRunLabSampleMutation,
  useSubmitLabMutation,
  type UploadedSubmissionFile,
} from "../hooks/use-learner-submissions";
import { attemptsLeft, triesLabel } from "../utils/submission-format";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[420px] items-center justify-center bg-[#0F1429] font-mono text-xs text-[#A7B7FF]">
      Loading code editor...
    </div>
  ),
});

function LanguageIcon({
  language,
  className = "size-4 shrink-0",
}: {
  language: string;
  className?: string;
}) {
  switch (language.toLowerCase()) {
    case "python":
    case "python3":
      return <SiPython className={`${className} text-[#FBBF24]`} aria-hidden="true" />;
    case "cpp":
    case "c++":
      return <SiCplusplus className={`${className} text-[#60A5FA]`} aria-hidden="true" />;
    case "java":
      return <FaJava className={`${className} text-[#F97316]`} aria-hidden="true" />;
    case "go":
    case "golang":
      return <SiGo className={`${className} text-[#22D3EE]`} aria-hidden="true" />;
    case "ts":
    case "typescript":
      return <SiTypescript className={`${className} text-[#3B82F6]`} aria-hidden="true" />;
    case "js":
    case "javascript":
      return <SiJavascript className={`${className} text-[#FACC15]`} aria-hidden="true" />;
    default:
      return <Code2 className={`${className} text-[#A7B7FF]`} aria-hidden="true" />;
  }
}

function toMonacoLanguage(language: string): string {
  switch (language.toLowerCase()) {
    case "python3":
    case "python":
      return "python";
    case "cpp":
    case "c++":
      return "cpp";
    case "js":
    case "javascript":
      return "javascript";
    case "ts":
    case "typescript":
      return "typescript";
    case "csharp":
    case "c#":
      return "csharp";
    case "java":
      return "java";
    case "go":
      return "go";
    case "sql":
      return "sql";
    default:
      return "python";
  }
}

const DEFAULT_LAB_LANGUAGES = ["python", "cpp", "java", "javascript"];

function getStarterCode(language: string): string {
  switch (language.toLowerCase()) {
    case "cpp":
    case "c++":
      return `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // Write your solution here\n    return 0;\n}`;
    case "java":
      return `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        // Write your solution here\n    }\n}`;
    case "javascript":
    case "js":
      return `function solve() {\n  // Write your solution here\n}\n\nsolve();`;
    case "typescript":
    case "ts":
      return `function solve(): void {\n  // Write your solution here\n}\n\nsolve();`;
    case "csharp":
    case "c#":
      return `using System;\n\npublic class Program\n{\n    public static void Main()\n    {\n        // Write your solution here\n    }\n}`;
    case "go":
      return `package main\n\nfunc main() {\n\t// Write your solution here\n}`;
    case "sql":
      return `-- Write your SQL query here\nSELECT 1;`;
    default:
      return `def solve():\n    # Write your solution here\n    pass\n\nif __name__ == "__main__":\n    solve()`;
  }
}

function formatLanguageLabel(lang: string): string {
  switch (lang.toLowerCase()) {
    case "python":
    case "python3":
      return "Python 3";
    case "cpp":
    case "c++":
      return "C++";
    case "java":
      return "Java";
    case "js":
    case "javascript":
      return "JavaScript";
    case "ts":
    case "typescript":
      return "TypeScript";
    case "csharp":
    case "c#":
      return "C# (.NET)";
    case "go":
      return "Go";
    case "sql":
      return "SQL";
    default:
      return lang;
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function LabSubmitPanel({
  detail,
  onSubmitted,
  onCancel,
}: {
  detail: SubmissionDetail;
  onSubmitted?: () => void;
  onCancel?: () => void;
}) {
  const submissionType = detail.submissionType ?? "Code";
  const starterFiles = useMemo(() => detail.starterFiles ?? [], [detail.starterFiles]);
  const editableStarter = useMemo(
    () => starterFiles.find((f) => !f.isReadOnly) ?? starterFiles[0] ?? null,
    [starterFiles],
  );
  const availableLanguages = useMemo(() => {
    if (detail.allowedLanguages && detail.allowedLanguages.length > 0) {
      return detail.allowedLanguages;
    }
    if (detail.language) {
      return [detail.language.toLowerCase()];
    }
    return DEFAULT_LAB_LANGUAGES;
  }, [detail.allowedLanguages, detail.language]);

  const resolveStarterCode = (lang: string): string => {
    const templates = detail.starterTemplates;
    if (templates) {
      const exact = templates[lang];
      if (typeof exact === "string" && exact.length > 0) return exact;
      const lower = templates[lang.toLowerCase()];
      if (typeof lower === "string" && lower.length > 0) return lower;
    }
    return getStarterCode(lang);
  };

  const previousLanguage = detail.code?.language?.toLowerCase();
  const matchedPreviousLanguage = previousLanguage
    ? availableLanguages.find((l) => l.toLowerCase() === previousLanguage)
    : undefined;
  const defaultLanguage = matchedPreviousLanguage ?? availableLanguages[0] ?? "python";
  const initialSource = detail.code?.source ?? editableStarter?.content ?? resolveStarterCode(defaultLanguage);

  const [language, setLanguage] = useState(defaultLanguage);
  const [sourceCode, setSourceCode] = useState(initialSource);
  const [activeStarterId, setActiveStarterId] = useState<string | null>(starterFiles[0]?.id ?? null);
  const [file, setFile] = useState<File | null>(null);
  const [uploadedFile, setUploadedFile] = useState<UploadedSubmissionFile | null>(null);
  const [uploadStatus, setUploadStatus] = useState<"idle" | "uploading" | "uploaded" | "error">("idle");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [link, setLink] = useState("");
  const [declared, setDeclared] = useState(false);
  const [sampleResult, setSampleResult] = useState<RunLabSampleResult | null>(null);
  const [sampleError, setSampleError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const uploadSeqRef = useRef(0);
  const linkId = useId();
  const submitMutation = useSubmitLabMutation(detail.item.id);
  const runSampleMutation = useRunLabSampleMutation(detail.item.id);

  const upload = detail.upload ?? { fileTypes: "Documents, media, archives, or code files", maxFileMb: 100, allowsLink: false };
  const left = attemptsLeft(detail.item);
  const noAttemptsLeft = left !== null && left <= 0;
  const nextAttemptNumber = (detail.item.attemptsUsed ?? 0) + 1;

  const hasWork =
    submissionType === "Code"
      ? sourceCode.trim().length > 0
      : submissionType === "File"
        ? !!file && uploadStatus === "uploaded" && !!uploadedFile
        : /^https?:\/\/\S+$/i.test(link.trim());

  const ready = hasWork && declared && !noAttemptsLeft;

  const startUpload = async (targetFile: File) => {
    const seq = ++uploadSeqRef.current;
    setUploadedFile(null);
    setUploadStatus("uploading");
    setUploadError(null);
    try {
      const result = await uploadSubmissionFile(detail.item.id, targetFile);
      if (uploadSeqRef.current !== seq) return;
      setUploadedFile(result);
      setUploadStatus("uploaded");
    } catch (err) {
      if (uploadSeqRef.current !== seq) return;
      const msg = err instanceof Error ? err.message : "Failed to upload file.";
      setUploadStatus("error");
      setUploadError(msg);
      toast.error(msg);
    }
  };

  const pickFile = (picked: File | undefined) => {
    if (!picked) return;
    if (picked.size > upload.maxFileMb * 1024 * 1024) {
      toast.error(`That file is over ${upload.maxFileMb} MB.`);
      return;
    }
    setFile(picked);
    void startUpload(picked);
  };

  const clearFile = () => {
    uploadSeqRef.current++;
    setFile(null);
    setUploadedFile(null);
    setUploadStatus("idle");
    setUploadError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const activeStarter = starterFiles.find((f) => f.id === activeStarterId) ?? null;

  const HeaderIcon = submissionType === "File" ? Upload : submissionType === "Link" ? Link2 : Code2;

  return (
    <Card className="gap-5 rounded-2xl border-slate-200 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-50 text-portal-theme-blue">
            <HeaderIcon className="size-4" aria-hidden="true" />
          </span>
          <div>
            <CardTitle className="text-base">Lab workspace</CardTitle>
            <div className="text-xs text-slate-500">Attempt {nextAttemptNumber}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <DotPill tone="neutral" dot={false} label={triesLabel(detail.item)} />
          {onCancel && (
            <Button variant="ghost" size="sm" onClick={onCancel}>
              Cancel
            </Button>
          )}
        </div>
      </div>

      {submissionType === "Code" && (
        <div className="flex flex-col gap-3">
          {starterFiles.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600">Starter files</span>
                {editableStarter?.content != null && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1.5 text-xs"
                    onClick={() => setSourceCode(editableStarter.content ?? "")}
                  >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    Reset to starter code
                  </Button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {starterFiles.map((f) => (
                  <Button
                    key={f.id}
                    type="button"
                    size="sm"
                    variant={activeStarter?.id === f.id ? "secondary" : "outline"}
                    className="h-7 font-mono text-xs"
                    onClick={() => setActiveStarterId(f.id)}
                  >
                    {f.fileName}
                    {f.isReadOnly ? " (read-only)" : ""}
                  </Button>
                ))}
              </div>
              {activeStarter && activeStarter.isReadOnly && activeStarter.content && (
                <pre className="mt-2 max-h-48 overflow-auto rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs text-slate-800">
                  <code>{activeStarter.content}</code>
                </pre>
              )}
            </div>
          )}

          {detail.testCases && detail.testCases.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Sample Test Cases
              </div>
              <div className="space-y-2">
                {detail.testCases.map((tc) => (
                  <div key={tc.title} className="rounded-xl border border-slate-200 bg-white p-3 text-xs space-y-2">
                    <div className="flex items-center justify-between font-semibold text-slate-800">
                      <span>{tc.title}</span>
                      <span className="text-slate-500">{tc.pointsWeight} pts</span>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                          Input
                        </div>
                        <pre className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-800 overflow-x-auto">
                          {tc.input || "—"}
                        </pre>
                      </div>
                      <div>
                        <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                          Expected Output
                        </div>
                        <pre className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-800 overflow-x-auto">
                          {tc.expectedOutput}
                        </pre>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Contest-style Dark Monaco Editor */}
          <div className="flex flex-col overflow-hidden rounded-[12px] border border-[#1E293B] bg-[#0F1429]">
            <div className="flex h-[52px] shrink-0 items-center justify-between border-b border-[#1E293B] bg-[#0A0F24] px-3.5">
              <div className="flex items-center gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label="Select programming language"
                    className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-[#64748B]/40 bg-[#0F1429] px-3 text-[13px] font-medium leading-[18px] text-white transition-colors hover:border-[#3546CA] focus:outline-none cursor-pointer"
                  >
                    <LanguageIcon language={language} />
                    <span>{formatLanguageLabel(language)}</span>
                    <ChevronDown className="ml-1 size-3.5 text-[#94A3B8]" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="start"
                    sideOffset={6}
                    className="min-w-[180px] rounded-[10px] border border-[#2D365A] bg-[#141A33] p-1 text-white shadow-xl"
                  >
                    {availableLanguages.map((lang) => {
                      const isSelected = lang === language;
                      return (
                        <DropdownMenuItem
                          key={lang}
                          onClick={() => {
                            const prevLang = language;
                            setLanguage(lang);
                            if (!sourceCode.trim() || sourceCode.trim() === resolveStarterCode(prevLang).trim()) {
                              setSourceCode(resolveStarterCode(lang));
                            }
                          }}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-[7px] px-2.5 py-2 text-[13px] font-medium transition-colors focus:bg-[#232B4D] focus:text-white ${isSelected
                              ? "bg-[#3546CA]/25 text-white"
                              : "text-[#CBD5E1] hover:bg-[#232B4D]"
                            }`}
                        >
                          <span className="flex items-center gap-2">
                            <LanguageIcon language={lang} />
                            <span>{formatLanguageLabel(lang)}</span>
                          </span>
                          {isSelected && <Check className="size-3.5 text-[#60A5FA]" />}
                        </DropdownMenuItem>
                      );
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>

                {!editableStarter && (
                  <button
                    type="button"
                    onClick={() => setSourceCode(resolveStarterCode(language))}
                    title="Reset to starter template"
                    className="inline-flex h-8 items-center gap-1.5 rounded-[7px] px-2.5 text-xs font-medium text-[#94A3B8] transition-colors hover:bg-[#1E293B] hover:text-white"
                  >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    Reset
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {detail.testCases && detail.testCases.length > 0 && (
                  <button
                    type="button"
                    disabled={!sourceCode.trim() || runSampleMutation.isPending || submitMutation.isPending}
                    onClick={async () => {
                      setSampleError(null);
                      try {
                        const res = await runSampleMutation.mutateAsync({
                          language,
                          sourceCode,
                        });
                        setSampleResult(res);
                        if (res.passedCount === res.totalCount) {
                          toast.success(
                            `${res.verdict}: ${res.passedCount}/${res.totalCount} sample test cases passed (${res.maxRuntimeMs} ms).`,
                          );
                        } else {
                          toast.error(
                            `${res.verdict}: ${res.passedCount}/${res.totalCount} sample test cases passed.`,
                          );
                        }
                      } catch (err) {
                        const msg = err instanceof Error ? err.message : "Unable to run sample test cases.";
                        setSampleError(msg);
                        toast.error(msg);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-[7px] bg-[#475569]/40 px-3 py-1.5 text-[13px] font-medium leading-[18px] text-white transition-colors hover:bg-[#475569]/60 disabled:opacity-60"
                  >
                    {runSampleMutation.isPending ? (
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Play className="size-3.5" aria-hidden="true" />
                    )}
                    {runSampleMutation.isPending ? "Running..." : "Run Code"}
                  </button>
                )}

                <button
                  type="button"
                  disabled={!hasWork || noAttemptsLeft || runSampleMutation.isPending || submitMutation.isPending}
                  onClick={async () => {
                    if (!declared) {
                      toast.error("Please tick the academic integrity declaration below before submitting.");
                      return;
                    }
                    try {
                      await submitMutation.mutateAsync({
                        language,
                        sourceCode,
                        file: null,
                        uploaded: null,
                        externalUrl: null,
                        academicIntegrityDeclared: declared,
                      });
                      toast.success("Lab attempt submitted.");
                      onSubmitted?.();
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : "Failed to submit lab.");
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-[7px] bg-[#3546CA] px-4 py-1.5 text-[13px] font-medium leading-[18px] text-white transition-colors hover:bg-[#2c3bb0] disabled:opacity-60"
                >
                  {submitMutation.isPending ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <img
                      src="/contests/workspace/icon-submit.svg"
                      alt=""
                      className="size-3 object-contain"
                    />
                  )}
                  {submitMutation.isPending ? "Submitting..." : "Submit"}
                </button>
              </div>
            </div>

            <div className={cn("relative min-h-0", isExpanded ? "h-[600px]" : "h-[400px]")}>
              <MonacoEditor
                height="100%"
                language={toMonacoLanguage(language)}
                theme="skillos-dark"
                beforeMount={(monaco) => {
                  monaco.editor.defineTheme("skillos-dark", {
                    base: "vs-dark",
                    inherit: true,
                    rules: [],
                    colors: {
                      "editor.background": "#0F1429",
                      "editorGutter.background": "#0F1429",
                      "editorLineNumber.foreground": "#475569",
                      "editorLineNumber.activeForeground": "#CBD5E1",
                      "editor.lineHighlightBackground": "#1B213A66",
                    },
                  });
                }}
                value={sourceCode}
                onChange={(value) => setSourceCode(value ?? "")}
                options={{
                  ariaLabel: "Solution code",
                  minimap: { enabled: false },
                  fontSize: 13.5,
                  lineHeight: 22,
                  fontFamily: "'JetBrains Mono', monospace",
                  fontLigatures: true,
                  tabSize: 4,
                  bracketPairColorization: { enabled: true },
                  smoothScrolling: true,
                  scrollBeyondLastLine: false,
                  padding: { top: 16, bottom: 16 },
                  automaticLayout: true,
                }}
              />

              <button
                type="button"
                onClick={() => setIsExpanded((v) => !v)}
                aria-label={isExpanded ? "Collapse editor" : "Expand editor"}
                className="absolute bottom-3 right-3 z-10 rounded bg-[#1B213A]/90 p-1.5 text-[#64748B] transition-colors hover:text-white"
              >
                <img
                  src="/contests/workspace/icon-expand.svg"
                  alt=""
                  className="size-4 object-contain"
                />
              </button>
            </div>

            {(sampleResult || sampleError) && (
              <div className="max-h-[200px] shrink-0 overflow-y-auto border-t border-[#1E293B] bg-[#0B1020] px-4 py-3 text-white">
                {sampleError ? (
                  <div className="flex items-start justify-between gap-2 rounded-[8px] border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12.5px] text-red-300">
                    <span>{sampleError}</span>
                    <button
                      type="button"
                      onClick={() => setSampleError(null)}
                      aria-label="Close output"
                      className="shrink-0 text-red-300/70 hover:text-red-200"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ) : (
                  (() => {
                    const allPassed =
                      sampleResult!.passedCount === sampleResult!.totalCount &&
                      sampleResult!.totalCount > 0;
                    return (
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${allPassed
                                  ? "bg-emerald-500/15 text-emerald-300"
                                  : "bg-red-500/15 text-red-300"
                                }`}
                            >
                              {sampleResult!.verdict}
                            </span>
                            <span className="text-[12.5px] text-[#CBD5E1]">
                              {sampleResult!.passedCount}/{sampleResult!.totalCount}{" "}
                              sample cases passed
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[12px] text-[#94A3B8]">
                              {sampleResult!.maxRuntimeMs} ms
                            </span>
                            <button
                              type="button"
                              onClick={() => setSampleResult(null)}
                              aria-label="Close output"
                              className="rounded p-0.5 text-[#94A3B8] hover:bg-[#1E293B] hover:text-white"
                            >
                              <X className="size-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {sampleResult!.cases.map((tc) => (
                            <div
                              key={tc.testCaseId}
                              className={`rounded-[8px] border p-2.5 text-[12px] ${tc.passed
                                  ? "border-emerald-500/30 bg-emerald-500/5"
                                  : "border-red-500/30 bg-red-500/5"
                                }`}
                            >
                              <div className="mb-1 flex items-center justify-between gap-2">
                                <span className="font-medium text-white">{tc.title}</span>
                                <span className={tc.passed ? "text-emerald-300" : "text-red-300"}>
                                  {tc.verdict} ({tc.runtimeMs} ms)
                                </span>
                              </div>
                              {tc.errorOutput ? (
                                <pre className="mt-1 overflow-x-auto rounded bg-[#0F172A] p-1.5 font-mono text-[11px] text-red-300">
                                  {tc.errorOutput}
                                </pre>
                              ) : (
                                <div className="space-y-0.5 font-mono text-[11px] text-[#CBD5E1]">
                                  {tc.input && <div>In: {tc.input}</div>}
                                  <div>Expected: {tc.expectedOutput}</div>
                                  <div>Actual: {tc.actualOutput}</div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {submissionType === "File" && (
        file ? (
          <div
            className={cn(
              "flex items-center gap-3 rounded-xl border p-3.5",
              uploadStatus === "error"
                ? "border-rose-200 bg-rose-50/50"
                : uploadStatus === "uploaded"
                  ? "border-emerald-200 bg-emerald-50/40"
                  : "border-slate-200 bg-slate-50/50",
            )}
          >
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-[11px] font-bold text-portal-theme-blue">
              {file.name.split(".").pop()?.toUpperCase().slice(0, 4) ?? "FILE"}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-slate-900">{file.name}</div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>{formatBytes(file.size)}</span>
                <span aria-hidden="true">·</span>
                {uploadStatus === "uploading" && (
                  <span className="inline-flex items-center gap-1 font-medium text-portal-theme-blue">
                    <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                    Uploading…
                  </span>
                )}
                {uploadStatus === "uploaded" && (
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                    <CheckCircle2 className="size-3" aria-hidden="true" />
                    Uploaded
                  </span>
                )}
                {uploadStatus === "error" && (
                  <span className="inline-flex items-center gap-1 font-medium text-rose-700">
                    <AlertCircle className="size-3" aria-hidden="true" />
                    {uploadError ?? "Upload failed"}
                  </span>
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {uploadStatus === "error" && (
                <Button type="button" variant="outline" size="sm" onClick={() => void startUpload(file)}>
                  Retry
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearFile}
                className="text-destructive hover:text-destructive"
              >
                Remove
              </Button>
            </div>
          </div>
        ) : (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              pickFile(e.dataTransfer.files?.[0]);
            }}
            className={cn(
              "flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-8 text-center transition-colors",
              dragging
                ? "border-portal-theme-blue bg-indigo-50/70"
                : "border-slate-300 bg-slate-50/60 hover:border-slate-400 hover:bg-slate-50",
            )}
          >
            <div className="flex size-11 items-center justify-center rounded-full bg-white text-portal-theme-blue shadow-xs ring-1 ring-slate-200">
              <Upload className="size-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <div className="text-sm font-medium text-slate-800">
                Drop your file here, or{" "}
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="font-semibold text-portal-theme-blue underline-offset-4 hover:underline"
                >
                  browse
                </button>
              </div>
              <p className="m-0 text-xs text-slate-500">
                {upload.fileTypes} · Up to {upload.maxFileMb} MB
              </p>
            </div>
            <input
              ref={inputRef}
              type="file"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => pickFile(e.target.files?.[0])}
            />
          </div>
        )
      )}

      {submissionType === "Link" && (
        <Field label="Submission link (GitHub repository, Colab, or deployed URL)" htmlFor={linkId}>
          <Input
            id={linkId}
            type="url"
            inputMode="url"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://github.com/…"
            className="h-[42px] rounded-[10px] px-3 md:text-[13px]"
          />
        </Field>
      )}

      <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-[13px] leading-5 text-slate-700">
        <Checkbox
          checked={declared}
          onCheckedChange={(checked) => setDeclared(checked)}
          className="mt-0.5"
        />
        <span>This is my own work. I&apos;ve cited any sources and AI help I used.</span>
      </label>

      <Button
        size="lg"
        disabled={!ready || submitMutation.isPending}
        onClick={async () => {
          try {
            await submitMutation.mutateAsync({
              language: submissionType === "Code" ? language : null,
              sourceCode: submissionType === "Code" ? sourceCode : null,
              file: submissionType === "File" ? file : null,
              uploaded: submissionType === "File" ? uploadedFile : null,
              externalUrl: submissionType === "Link" ? link : null,
              academicIntegrityDeclared: declared,
            });
            toast.success("Lab attempt submitted.");
            onSubmitted?.();
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to submit lab.");
          }
        }}
        className="h-11 text-sm font-bold"
      >
        {submitMutation.isPending
          ? "Submitting..."
          : noAttemptsLeft
            ? "No attempts remaining"
            : uploadStatus === "uploading"
              ? "Uploading file..."
              : uploadStatus === "error"
                ? "Fix file upload to submit"
                : ready
                  ? `Submit lab (Attempt ${nextAttemptNumber})`
                  : !hasWork
                    ? submissionType === "Code"
                      ? "Write code to submit"
                      : submissionType === "File"
                        ? "Choose a file to submit"
                        : "Add a valid link to submit"
                    : "Tick the declaration to submit"}
      </Button>
    </Card>
  );
}
