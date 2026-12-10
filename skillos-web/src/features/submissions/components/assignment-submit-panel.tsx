"use client";

import { useId, useRef, useState } from "react";
import { CheckCircle2, Download, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/form/field";
import { Input } from "@/components/ui/input";
import type { SubmissionDetail } from "../data/types";
import { formatDateTime } from "../utils/submission-format";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";

export interface PrecheckResult {
  covered: number;
  total: number;
  /** Index into the rubric of the criterion the pre-check found missing. */
  missingIndex: number;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * The "Your submission" panel for an assignment that is still open.
 *
 * MOCK: picking a file, the AI pre-check and the submit button all run in the browser only —
 * there is no upload endpoint yet, so nothing leaves the page. The toast on submit says so.
 */
export function AssignmentSubmitPanel({
  detail,
  precheck,
  onPrecheck,
}: {
  detail: SubmissionDetail;
  precheck: PrecheckResult | null;
  onPrecheck: (result: PrecheckResult | null) => void;
}) {
  const upload = detail.upload ?? { fileTypes: "PDF", maxFileMb: 20, allowsLink: true };
  const rubric = detail.rubric ?? [];
  const inputRef = useRef<HTMLInputElement>(null);
  const linkId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [link, setLink] = useState("");
  const [declared, setDeclared] = useState(false);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const accept = upload.fileTypes.toUpperCase() === "PDF" ? ".pdf,application/pdf" : undefined;
  const hasWork = !!file || /^https?:\/\/\S+$/i.test(link.trim());
  const ready = hasWork && declared;

  const pickFile = (picked: File | undefined) => {
    if (!picked) return;
    if (picked.size > upload.maxFileMb * 1024 * 1024) {
      toast.error(`That file is over ${upload.maxFileMb} MB.`);
      return;
    }
    setFile(picked);
    onPrecheck(null);
  };

  const runPrecheck = () => {
    if (!hasWork) {
      toast.info("Add a file or link first, then run the pre-check.");
      return;
    }
    const total = rubric.length || 5;
    onPrecheck({ covered: Math.max(0, total - 1), total, missingIndex: Math.min(1, total - 1) });
  };

  if (submittedAt) {
    const what = file?.name ?? link.trim();
    return (
      <section className="flex flex-col gap-2.5 rounded-2xl border border-[#16A34A] bg-[#E6F7EF] p-5">
        <div className="flex items-center gap-2.5 text-[#166534]">
          <CheckCircle2 className="size-[18px]" aria-hidden="true" />
          <h2 className="m-0 text-base font-bold">Submitted</h2>
        </div>
        <p className="m-0 text-sm leading-[22px] text-[#14532D]">
          {what} was received at {formatDateTime(submittedAt)}.
          {detail.item.dueAt && <> You can replace it until {formatDateTime(detail.item.dueAt)}.</>} Your
          latest file is the one graded.
        </p>
        <Button
          variant="outline"
          size="lg"
          onClick={() => setSubmittedAt(null)}
          className="self-start border-[#16A34A] text-[#166534] hover:text-[#14532D]"
        >
          Replace submission
        </Button>
      </section>
    );
  }

  const missing = precheck ? rubric[precheck.missingIndex]?.criterion : undefined;

  return (
    <Card className="gap-3.5 rounded-2xl p-5">
      <CardTitle>Your submission</CardTitle>

      {file ? (
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
          <div className="flex size-[38px] items-center justify-center rounded-[10px] bg-[#FEE2E2] text-[10px] font-extrabold text-[#991B1B]">
            {file.name.split(".").pop()?.toUpperCase().slice(0, 4) ?? "FILE"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-bold">{file.name}</div>
            <div className="text-xs text-slate-500">{formatBytes(file.size)}</div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setFile(null);
              onPrecheck(null);
              if (inputRef.current) inputRef.current.value = "";
            }}
            className="text-destructive hover:text-destructive"
          >
            Remove
          </Button>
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
            "flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed p-[22px] text-center",
            dragging ? "border-portal-theme-blue bg-[#E8EDFF]" : "border-[#93A6F8] bg-[#F8FAFF]",
          )}
        >
          <Download className="size-[26px] rotate-180 text-portal-theme-blue" aria-hidden="true" />
          <div className="text-[13px] text-slate-700">
            Drop your {upload.fileTypes} here, up to {upload.maxFileMb} MB
          </div>
          <Button variant="secondary" size="lg" onClick={() => inputRef.current?.click()}>
            Choose file
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => pickFile(e.target.files?.[0])}
          />
        </div>
      )}

      {upload.allowsLink && (
        <Field label="Or a link (GitHub, deployed site)" htmlFor={linkId}>
          <Input
            id={linkId}
            type="url"
            inputMode="url"
            value={link}
            onChange={(e) => {
              setLink(e.target.value);
              onPrecheck(null);
            }}
            placeholder="https://github.com/…"
            className="h-[42px] rounded-[10px] px-3 md:text-[13px]"
          />
        </Field>
      )}

      <Button
        variant="outline"
        size="lg"
        onClick={runPrecheck}
        className="border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100 hover:text-violet-800"
      >
        <Sparkles aria-hidden="true" />
        {precheck ? "Run AI pre-check again" : "Run AI pre-check (optional)"}
      </Button>

      {precheck && (
        <div
          role="status"
          className="flex flex-col gap-2 rounded-xl border border-[#E9D5FF] bg-[#FAF5FF] p-3.5 text-[13px] leading-5 text-[#3B0764]"
        >
          <div className="font-bold">AI pre-check · private to you</div>
          <div className="flex justify-between">
            <span>Rubric coverage</span>
            <span className="font-bold">
              {precheck.covered} of {precheck.total} criteria
            </span>
          </div>
          <div className="flex justify-between">
            <span>Originality</span>
            <span className="font-bold text-[#166534]">97%</span>
          </div>
          {missing && (
            <div className="rounded-[10px] bg-white p-2.5 text-[#7C2D12]">
              Nothing found for “{missing}”. Add it before you submit.
            </div>
          )}
          <div className="text-xs text-[#6B21A8]">
            The pre-check doesn&apos;t grade you or reach your instructor until you submit.
          </div>
        </div>
      )}

      <label className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-5 text-slate-700">
        <Checkbox
          checked={declared}
          onCheckedChange={(checked) => setDeclared(checked)}
          className="mt-0.5"
        />
        This is my own work. I&apos;ve cited any sources and AI help I used.
      </label>

      <Button
        size="lg"
        disabled={!ready}
        onClick={() => {
          setSubmittedAt(new Date().toISOString());
          toast.info("Preview only — nothing was uploaded.", {
            description: "Submissions aren't sent to your instructor yet.",
          });
        }}
        className="h-11 text-sm font-bold"
      >
        {ready
          ? "Submit assignment"
          : !hasWork
            ? "Add a file or link to submit"
            : "Tick the declaration to submit"}
      </Button>
    </Card>
  );
}
