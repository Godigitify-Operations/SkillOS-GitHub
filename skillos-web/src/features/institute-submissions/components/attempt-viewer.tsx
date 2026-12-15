"use client";

import { useState } from "react";
import { CheckCircle2, Code2, Download, ExternalLink, FileText, Link2, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { InstituteSubmissionAttemptDto } from "@/services/types/institute-submissions";
import { useDownloadInstituteAttemptMutation } from "../hooks/use-institute-submissions";
import { formatFileSize, formatUtcDateTime } from "../utils/submission-format";

interface AttemptViewerProps {
  submissionId: string;
  attempt: InstituteSubmissionAttemptDto | null;
}

export function AttemptViewer({ submissionId, attempt }: AttemptViewerProps) {
  const downloadMutation = useDownloadInstituteAttemptMutation(submissionId);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  if (!attempt) {
    return (
      <section className="rounded-2xl border bg-card p-8 text-center">
        <p className="font-medium">No submission attempt available</p>
        <p className="mt-1 text-sm text-muted-foreground">
          This record does not have an active attempt to inspect.
        </p>
      </section>
    );
  }

  const showCode = attempt.kind === "Code" || Boolean(attempt.sourceCode);
  const showFile = attempt.kind === "File" || attempt.kind === "FileAndLink" || Boolean(attempt.fileName);
  const showLink = attempt.kind === "Link" || attempt.kind === "FileAndLink" || Boolean(attempt.externalUrl);

  async function handleDownloadFile() {
    if (!attempt) return;
    setDownloadError(null);
    try {
      const result = await downloadMutation.mutateAsync(attempt.attemptId);
      window.open(result.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : "Unable to generate a download link right now. Please try again.";
      setDownloadError(message);
      toast.error(message);
    }
  }

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-2xl border bg-card shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
          <div className="flex items-center gap-2">
            {showCode ? (
              <Code2 className="size-4 text-brand" />
            ) : showLink && !showFile ? (
              <Link2 className="size-4 text-brand" />
            ) : (
              <FileText className="size-4 text-brand" />
            )}
            <h2 className="font-semibold">Submitted work</h2>
            <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              Attempt {attempt.attemptNumber}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {attempt.language && (
              <span className="rounded-md bg-muted px-2 py-0.5 font-medium text-foreground">
                {attempt.language}
              </span>
            )}
            {showCode && attempt.sourceCode && (
              <span className="tabular-nums">{attempt.sourceCode.split("\n").length} lines</span>
            )}
            <span>· {formatUtcDateTime(attempt.submittedAt)}</span>
          </div>
        </div>

        {showCode && (
          <div className="overflow-x-auto bg-brand-deep py-5 text-indigo-100">
            {attempt.sourceCode ? (
              <pre className="min-w-max font-mono text-[13px] leading-7">
                <code>
                  {attempt.sourceCode.split("\n").map((line, index) => (
                    <span key={index} className="block pr-6">
                      <span
                        aria-hidden="true"
                        className="mr-5 inline-block w-12 border-r border-white/10 pr-4 text-right text-indigo-300/50 select-none"
                      >
                        {index + 1}
                      </span>
                      {line || " "}
                      {"\n"}
                    </span>
                  ))}
                </code>
              </pre>
            ) : (
              <p className="px-5 text-sm text-indigo-200/80">No source code was recorded for this attempt.</p>
            )}
          </div>
        )}

        {(showFile || showLink) && (
          <div className={cn("space-y-3 p-5", showCode && "border-t")}>
            {showFile && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/25 p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                    <FileText className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {attempt.fileName ?? "Submitted file"}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {[formatFileSize(attempt.fileSizeBytes), attempt.contentType]
                        .filter(Boolean)
                        .join(" · ") || "Uploaded file"}
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={downloadMutation.isPending}
                  onClick={handleDownloadFile}
                  className="gap-2"
                >
                  {downloadMutation.isPending ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Download className="size-3.5" />
                  )}
                  Download file
                </Button>
              </div>
            )}

            {showLink && attempt.externalUrl && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/25 p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                    <Link2 className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted-foreground">External link</p>
                    <p className="truncate text-sm font-medium">{attempt.externalUrl}</p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  render={
                    <a
                      href={attempt.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    />
                  }
                  className="gap-2"
                >
                  <ExternalLink className="size-3.5" />
                  Open link
                </Button>
              </div>
            )}

            {downloadError && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {downloadError}
              </p>
            )}
          </div>
        )}

        <div className="border-t bg-muted/20 px-5 py-3 text-xs text-muted-foreground">
          Read-only submission evidence · Code is never executed in the browser
        </div>
      </section>

      {showCode && (
        <section className="rounded-2xl border bg-card p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Automated test evidence</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                JudgeBox auto-evaluation is advisory evidence and does not set the final manual score.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {attempt.executionTimeMs != null && (
                <span className="rounded-lg bg-muted px-2.5 py-1 font-medium tabular-nums">
                  {attempt.executionTimeMs} ms
                </span>
              )}
              {attempt.autoScore != null && (
                <span className="rounded-lg bg-brand/10 px-2.5 py-1 font-semibold text-brand tabular-nums">
                  Auto-score: {attempt.autoScore}
                </span>
              )}
            </div>
          </div>

          {attempt.testResults === null ? (
            <div className="mt-4 rounded-xl border border-dashed bg-muted/20 p-4 text-sm text-muted-foreground">
              Not evaluated — no automated test results were recorded for this attempt. You can still review and grade manually.
            </div>
          ) : attempt.testResults.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed bg-muted/20 p-4 text-sm text-muted-foreground">
              Evaluated with 0 test cases reported ({attempt.testsPassed ?? 0} / {attempt.testsTotal ?? 0} passed).
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                {attempt.testsPassed ?? attempt.testResults.filter((t) => t.passed).length} of{" "}
                {attempt.testsTotal ?? attempt.testResults.length} test cases passed
              </p>
              <div className="divide-y rounded-xl border">
                {attempt.testResults.map((test, index) => (
                  <div key={`${test.name}-${index}`} className="flex items-start justify-between gap-3 p-3.5 text-sm">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {test.passed ? (
                          <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                        ) : (
                          <XCircle className="size-4 shrink-0 text-destructive" />
                        )}
                        <span className="font-medium">{test.name}</span>
                        {test.isHidden && (
                          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                            Hidden
                          </span>
                        )}
                      </div>
                      {test.details && (
                        <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-muted/40 p-2 font-mono text-xs text-muted-foreground">
                          {test.details}
                        </pre>
                      )}
                    </div>
                    <div className="shrink-0 text-right text-xs">
                      {test.verdict && (
                        <span
                          className={cn(
                            "inline-block rounded-full px-2 py-0.5 font-medium",
                            test.passed
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : "bg-destructive/10 text-destructive",
                          )}
                        >
                          {test.verdict}
                        </span>
                      )}
                      {test.runtimeMs != null && (
                        <p className="mt-1 text-muted-foreground tabular-nums">{test.runtimeMs} ms</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
