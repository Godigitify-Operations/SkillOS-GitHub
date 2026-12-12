"use client";

import { useId, useMemo, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Code2, Link2, Loader2, RotateCcw, Upload } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/form/field";
import { Input } from "@/components/ui/input";
import { DotPill } from "@/components/shared/status-pill";
import type { SubmissionDetail } from "../data/types";
import { uploadSubmissionFile, useSubmitLabMutation, type UploadedSubmissionFile } from "../hooks/use-learner-submissions";
import { attemptsLeft, triesLabel } from "../utils/submission-format";

const LAB_LANGUAGES = ["Python", "JavaScript", "TypeScript", "CSharp", "Java", "Cpp", "Sql", "Go"];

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
  const initialSource = detail.code?.source ?? editableStarter?.content ?? "";

  const [language, setLanguage] = useState(detail.language || LAB_LANGUAGES[0]);
  const [sourceCode, setSourceCode] = useState(initialSource);
  const [activeStarterId, setActiveStarterId] = useState<string | null>(starterFiles[0]?.id ?? null);
  const [file, setFile] = useState<File | null>(null);
  const [uploadedFile, setUploadedFile] = useState<UploadedSubmissionFile | null>(null);
  const [uploadStatus, setUploadStatus] = useState<"idle" | "uploading" | "uploaded" | "error">("idle");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [link, setLink] = useState("");
  const [declared, setDeclared] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const uploadSeqRef = useRef(0);
  const linkId = useId();
  const langId = useId();
  const codeId = useId();
  const submitMutation = useSubmitLabMutation(detail.item.id);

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

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label htmlFor={langId} className="text-xs font-semibold text-slate-600">
              Runtime language
            </label>
            <select
              id={langId}
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              disabled={!!detail.language}
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 disabled:bg-slate-50 disabled:text-slate-600"
            >
              {!LAB_LANGUAGES.includes(language) && <option value={language}>{language}</option>}
              {LAB_LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#211E3F] bg-[#121025]">
            <div className="flex items-center justify-between bg-[#16132D] px-4 py-2.5 text-xs text-slate-300">
              <label htmlFor={codeId} className="font-mono font-semibold">
                {editableStarter?.fileName ?? "solution"}
              </label>
              <span>{sourceCode.split("\n").length} lines</span>
            </div>
            <textarea
              id={codeId}
              value={sourceCode}
              onChange={(e) => setSourceCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Tab") {
                  e.preventDefault();
                  const start = e.currentTarget.selectionStart;
                  const end = e.currentTarget.selectionEnd;
                  const next = `${sourceCode.slice(0, start)}  ${sourceCode.slice(end)}`;
                  setSourceCode(next);
                  requestAnimationFrame(() => {
                    e.currentTarget.selectionStart = start + 2;
                    e.currentTarget.selectionEnd = start + 2;
                  });
                }
              }}
              rows={14}
              spellCheck={false}
              placeholder="Write your solution here..."
              className="w-full resize-y border-0 bg-transparent p-4 font-mono text-[13px] leading-5 text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          {detail.testCases && detail.testCases.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="mb-2 text-xs font-bold text-slate-700">Sample test cases</div>
              <div className="space-y-2">
                {detail.testCases.map((tc) => (
                  <div key={tc.title} className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs">
                    <div className="flex items-center justify-between font-semibold text-slate-800">
                      <span>{tc.title}</span>
                      <span className="text-slate-500">{tc.pointsWeight} pts</span>
                    </div>
                    {tc.input && (
                      <div className="mt-1 font-mono text-[11px] text-slate-600">
                        Input: <span className="text-slate-900">{tc.input}</span>
                      </div>
                    )}
                    <div className="mt-0.5 font-mono text-[11px] text-slate-600">
                      Expected: <span className="text-slate-900">{tc.expectedOutput}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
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
