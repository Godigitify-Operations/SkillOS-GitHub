"use client";

import { useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cohortName?: string;
}

const EXAMPLE_EMAILS = ["john@university.edu", "alex@university.edu"];

function parseEmails(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[\s,;]+/)
        .map((s) => s.trim())
        .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)),
    ),
  );
}

export function InviteMentorModal({ open, onOpenChange, cohortName }: Props) {
  const [rawText, setRawText] = useState("");
  const emails = parseEmails(rawText);

  const handleAddExample = (email: string) => {
    setRawText((prev) => (prev.trim() ? `${prev.trim()}\n${email}` : email));
  };

  const handleSubmit = () => {
    if (emails.length === 0) return;
    toast.success(`Invited ${emails.length} mentor${emails.length > 1 ? "s" : ""}${cohortName ? ` to ${cohortName}` : ""}.`);
    setRawText("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full sm:max-w-[512px] rounded-2xl p-8 bg-white border border-slate-200 shadow-2xl">
        <div className="flex flex-col gap-5">
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Invite Mentor</h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Add all the mentors required for {cohortName ? cohortName : "the batch"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs italic font-medium text-slate-500 pr-1">Examples:</span>
            {EXAMPLE_EMAILS.map((email) => (
              <button
                key={email}
                type="button"
                onClick={() => handleAddExample(email)}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-tint px-3 py-1 text-xs font-medium text-slate-600 hover:bg-indigo-100 cursor-pointer"
              >
                <span>{email}</span>
                <X className="size-3 text-slate-500" />
              </button>
            ))}
          </div>

          <Textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            rows={6}
            placeholder="Enter mentor email addresses separated by commas or new lines..."
            className="rounded-2xl border-[1.5px] border-brand bg-slate-50/80 p-4 text-sm focus-visible:ring-brand"
          />

          <div className="flex justify-end">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="size-3.5" />
              {emails.length} {emails.length === 1 ? "mentor" : "mentors"} ready to invite
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-full px-5"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={emails.length === 0}
              onClick={handleSubmit}
              className="rounded-full bg-brand px-6 text-white shadow-md hover:bg-brand/90 cursor-pointer"
            >
              Invite {emails.length || ""} Mentor{emails.length === 1 ? "" : "s"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
