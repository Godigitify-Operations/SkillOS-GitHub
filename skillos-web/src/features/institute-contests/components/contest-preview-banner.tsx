"use client";

import { FlaskConical } from "lucide-react";

export function ContestPreviewBanner() {
  return (
    <div
      role="status"
      className="relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-brand/25 bg-gradient-to-r from-brand-tint via-muted/30 to-white px-4 py-3.5 shadow-[0px_2px_10px_0px_rgba(51,70,201,0.06)] sm:flex-row sm:items-center sm:justify-between sm:px-5"
    >
      <div className="flex items-start gap-3.5 sm:items-center">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand text-white shadow-xs">
          <FlaskConical className="size-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-foreground">
              Contests UI Preview
            </span>
            <span className="inline-flex items-center rounded-full border border-brand/30 bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand">
              Coming Soon
            </span>
          </div>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            Contests are coming very soon. You can preview the contest creation wizard below; any local preview actions will reset on reload until the backend API is connected.
          </p>
        </div>
      </div>
    </div>
  );
}
