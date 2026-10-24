"use client";

import { useId, useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface TagsInputProps {
  value: string[];
  onChange: (tags: string[]) => void;
  /** Most entries allowed; typing past it is ignored. */
  max?: number;
  /** Longest single entry, in characters. */
  maxLength?: number;
  placeholder?: string;
  /**
   * "brand" chips use the website's brand tint token (`bg-brand-tint text-brand`);
   * "neutral" uses the muted grey palette.
   */
  variant?: "brand" | "neutral";
  ariaLabel: string;
  disabled?: boolean;
  id?: string;
}

/**
 * A chip input: Enter or a comma commits what was typed, ✕ or Backspace on an empty field removes one.
 * Entries are trimmed, lower-cased and de-duplicated on the way in, the same normalisation the API applies, so
 * what the author sees is what is stored.
 */
export function TagsInput({
  value, onChange, max = 10, maxLength = 40, placeholder = "Add tags…", variant = "neutral", ariaLabel, disabled, id,
}: TagsInputProps) {
  const generatedId = useId();
  const [draft, setDraft] = useState("");

  function commit(raw: string) {
    const next = raw.trim().toLowerCase().slice(0, maxLength);
    setDraft("");
    if (!next || value.includes(next) || value.length >= max) return;
    onChange([...value, next]);
  }

  const isNeutral = variant === "neutral";

  return (
    <div
      className={cn(
        "flex min-h-11 w-full flex-wrap items-center gap-2 rounded-xl border border-input bg-card px-2.5 py-2 transition-colors",
        "focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      {value.map((tag) => (
        <span
          key={tag}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs sm:text-sm font-semibold transition-colors",
            isNeutral
              ? "border-border bg-muted text-foreground"
              : "border-brand/30 bg-brand-tint text-brand shadow-2xs",
          )}
        >
          {tag}
          <button
            type="button"
            aria-label={`Remove ${tag}`}
            disabled={disabled}
            onClick={() => onChange(value.filter((existing) => existing !== tag))}
            className={cn(
              "rounded-xs p-0.5 transition-colors focus-visible:outline-2 cursor-pointer",
              isNeutral
                ? "text-muted-foreground hover:text-foreground"
                : "text-brand/70 hover:text-destructive hover:bg-destructive/10 focus-visible:outline-brand",
            )}
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </span>
      ))}
      <input
        id={id ?? generatedId}
        aria-label={ariaLabel}
        value={draft}
        disabled={disabled || value.length >= max}
        placeholder={value.length >= max ? `Limit of ${max} reached` : placeholder}
        onChange={(event) => {
          // A pasted or typed comma commits, so "a, b, c" becomes three chips.
          const text = event.target.value;
          if (text.includes(",")) {
            const parts = text.split(",");
            parts.slice(0, -1).forEach(commit);
            setDraft(parts[parts.length - 1]);
          } else setDraft(text);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            commit(draft);
          } else if (event.key === "Backspace" && !draft && value.length > 0) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={() => draft && commit(draft)}
        className="min-w-32 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
      />
    </div>
  );
}
