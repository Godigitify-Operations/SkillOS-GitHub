"use client";

import { Button } from "@/components/ui/button";

interface UnsavedChangesBarProps {
  onDiscard: () => void;
  onSave: () => void;
  saving?: boolean;
  message?: string;
}

/**
 * Sticky "You have unsaved changes" bar for an edit-in-place form: render it only while the form is
 * dirty. Sits at the bottom of the scroll area so Save is reachable from anywhere in a long form.
 */
export function UnsavedChangesBar({
  onDiscard,
  onSave,
  saving,
  message = "You have unsaved changes",
}: UnsavedChangesBarProps) {
  return (
    <div
      role="region"
      aria-label="Unsaved changes"
      className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-2xl bg-slate-900 px-5 py-3.5 text-white shadow-[0_12px_32px_rgba(15,23,42,.25)]"
    >
      <span className="flex-1 text-sm font-semibold">{message}</span>
      <Button variant="ghost" size="lg" onClick={onDiscard} disabled={saving} className="text-slate-200 hover:bg-white/10 hover:text-white">
        Discard
      </Button>
      <Button variant="outline" size="lg" onClick={onSave} disabled={saving} className="font-semibold text-slate-900">
        {saving ? "Saving…" : "Save changes"}
      </Button>
    </div>
  );
}
