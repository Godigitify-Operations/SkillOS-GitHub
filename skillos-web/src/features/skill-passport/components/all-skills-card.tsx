"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Code, Loader2, Plus, Sparkles, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { cn } from "@/lib/utils";
import type { SkillPassportSkillCategoryDto } from "@/services/types/skill-passport-types";
import { useSkillSuggestions } from "../data/queries";
import { SkillChipIcon } from "./skill-chip-icon";

export const MAX_PASSPORT_SKILLS = 60;

interface AllSkillsCardProps {
  categories: SkillPassportSkillCategoryDto[];
  searchQuery?: string;
  onSyncSkills?: (skills: string[]) => Promise<void>;
  onRemoveSkill?: (skillId: string) => Promise<void>;
  isSaving?: boolean;
  removingSkillId?: string | null;
  readOnly?: boolean;
}

const CATEGORY_STYLES: Record<string, string> = {
  "Programming Languages": "border-violet-300 bg-violet-100 text-violet-900",
  "Frontend & Web": "border-blue-300 bg-blue-100 text-blue-900",
  "Backend & APIs": "border-indigo-300 bg-indigo-100 text-indigo-900",
  Mobile: "border-sky-300 bg-sky-100 text-sky-900",
  "Data & Databases": "border-emerald-300 bg-emerald-100 text-emerald-900",
  "AI & Data Science": "border-pink-300 bg-pink-100 text-pink-900",
  "DevOps, Cloud & Tools": "border-orange-300 bg-orange-100 text-orange-900",
  "Core CS": "border-indigo-300 bg-indigo-50 text-indigo-800",
};

export function AllSkillsCard({
  categories,
  searchQuery = "",
  onSyncSkills,
  onRemoveSkill,
  isSaving = false,
  removingSkillId = null,
  readOnly = false,
}: AllSkillsCardProps) {
  const listboxId = useId();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [stagedSkills, setStagedSkills] = useState<Array<{ name: string; isVerified: boolean }>>([]);
  const [skillInput, setSkillInput] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const comboboxRef = useRef<HTMLDivElement>(null);

  const debouncedQuery = useDebouncedValue(skillInput, 200);
  const trimmedDebounced = debouncedQuery.trim();
  const trimmedInput = skillInput.trim();
  const isDebouncing = trimmedInput !== trimmedDebounced;

  const { data: quickPickRaw = [] } = useSkillSuggestions(
    "",
    undefined,
    dialogOpen,
  );

  const { data: apiSuggestions = [], isFetching: isSearching, isError: isSuggestionsError } = useSkillSuggestions(
    trimmedDebounced,
    undefined,
    dialogOpen && trimmedDebounced.length > 0,
  );

  const stagedNameSet = useMemo(
    () => new Set(stagedSkills.map((s) => s.name.toLowerCase())),
    [stagedSkills],
  );

  const atSkillLimit = stagedSkills.length >= MAX_PASSPORT_SKILLS;

  const filteredQuickPicks = useMemo(
    () => quickPickRaw.filter((item) => !stagedNameSet.has(item.name.toLowerCase())).slice(0, 10),
    [quickPickRaw, stagedNameSet],
  );

  const filteredDropdownItems = useMemo(
    () => apiSuggestions.filter((item) => !stagedNameSet.has(item.name.toLowerCase())),
    [apiSuggestions, stagedNameSet],
  );

  const hasExactMatch = filteredDropdownItems.some(
    (s) => s.name.toLowerCase() === trimmedInput.toLowerCase()
  ) || stagedNameSet.has(trimmedInput.toLowerCase());

  const showCustomOption = Boolean(trimmedInput) && !hasExactMatch && !atSkillLimit;
  const totalOptions = filteredDropdownItems.length + (showCustomOption ? 1 : 0);
  const showDropdown = dropdownOpen && trimmedInput.length > 0 && !atSkillLimit;
  const effectiveActiveIndex = activeIndex >= 0 && activeIndex < totalOptions ? activeIndex : -1;

  const handleOpenModal = () => {
    const initial = categories.flatMap((group) =>
      group.skills.map((s) => ({ name: s.name, isVerified: s.isVerified }))
    );
    setStagedSkills(initial);
    setSkillInput("");
    setDropdownOpen(false);
    setActiveIndex(-1);
    setDialogOpen(true);
  };

  const handleAddStagedSkill = (name: string) => {
    const clean = name.trim().slice(0, 80);
    if (!clean || stagedNameSet.has(clean.toLowerCase())) return;
    if (stagedSkills.length >= MAX_PASSPORT_SKILLS) return;
    setStagedSkills((prev) => [...prev, { name: clean, isVerified: false }]);
    setSkillInput("");
    setDropdownOpen(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const handleRemoveStagedSkill = (name: string) => {
    setStagedSkills((prev) =>
      prev.filter((s) => s.isVerified || s.name.toLowerCase() !== name.toLowerCase())
    );
  };

  const handleSave = async () => {
    if (!onSyncSkills) return;
    try {
      await onSyncSkills(stagedSkills.map((s) => s.name));
      setDialogOpen(false);
    } catch {
      // Error toast already shown by caller; keep dialog open so staged edits are preserved.
    }
  };

  const normalizedPageSearch = searchQuery.trim().toLowerCase();
  const visibleGroups = normalizedPageSearch
    ? categories
        .map((group) => ({
          ...group,
          skills: group.skills.filter(
            (s) =>
              s.name.toLowerCase().includes(normalizedPageSearch) ||
              group.category.toLowerCase().includes(normalizedPageSearch),
          ),
        }))
        .filter((group) => group.skills.length > 0)
    : categories;

  return (
    <>
      <section
        aria-label="All My Skills"
        className="rounded-2xl border border-violet-200/80 bg-gradient-to-b from-tint-lavender/60 via-violet-50/40 to-card p-5 sm:p-6 shadow-xs"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white shadow-2xs">
              <Code className="size-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-brand-deep">All My Skills</h2>
              <p className="text-xs text-ink-secondary">
                Technical skills and tools across your stack.
              </p>
            </div>
          </div>

          {!readOnly && onSyncSkills && (
            <button
              type="button"
              onClick={handleOpenModal}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-xs font-semibold text-brand-deep shadow-2xs transition-colors hover:bg-muted/60 cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Add Skills</span>
            </button>
          )}
        </div>

        {/* Category Rows */}
        <div className="mt-6 space-y-4">
          {visibleGroups.length > 0 ? (
            visibleGroups.map((group) => {
              const pillStyle =
                CATEGORY_STYLES[group.category] ??
                "border-slate-300 bg-slate-100 text-slate-800";

              return (
                <div
                  key={group.category}
                  className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5"
                >
                  <div className="w-[172px] shrink-0">
                    <span
                      className={cn(
                        "inline-flex h-8 w-full items-center justify-center rounded-lg border px-3 text-xs font-bold shadow-2xs",
                        pillStyle
                      )}
                    >
                      {group.category}
                    </span>
                  </div>

                  <div className="relative flex flex-1 flex-wrap items-center gap-3 sm:gap-4">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-1/2 hidden h-px -translate-y-1/2 border-t border-dashed border-slate-300/80 sm:block"
                    />

                    {group.skills.length > 0 ? (
                      group.skills.map((skill) => {
                        const isRemoving = removingSkillId === skill.id;
                        return (
                          <div
                            key={skill.id}
                            className="group relative z-10 inline-flex h-8 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-xs font-bold text-brand-deep shadow-2xs transition-all hover:border-brand-soft-50"
                          >
                            <SkillChipIcon name={skill.name} iconKey={skill.iconKey} />
                            <span>{skill.name}</span>

                            {!readOnly && !skill.isVerified && onRemoveSkill && (
                              <button
                                type="button"
                                disabled={isRemoving}
                                onClick={() => onRemoveSkill(skill.id)}
                                aria-label={`Remove ${skill.name}`}
                                className="ml-0.5 rounded p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
                              >
                                <X className="size-3" />
                              </button>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <span className="relative z-10 rounded-lg bg-card/85 px-3 py-1 text-xs text-muted-foreground">
                        No skills added yet
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="rounded-xl border border-dashed border-border bg-card/70 p-6 text-center text-xs text-muted-foreground">
              No skills match &quot;{searchQuery.trim()}&quot;.
            </div>
          )}
        </div>
      </section>

      {/* Key Skills Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="w-[calc(100%-2rem)] sm:max-w-[740px] rounded-3xl p-7 sm:p-9 gap-6 overflow-visible">
          <DialogHeader className="space-y-1.5 pr-8">
            <DialogTitle className="text-xl font-bold tracking-tight text-brand-deep">
              Key skills
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Add skills that best define your expertise, for e.g. Java, React, ASP.NET, PostgreSQL, etc.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            {/* Staged Skills Chip List */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-foreground">Skills</span>
                <span className={cn("text-xs font-medium", atSkillLimit ? "text-destructive" : "text-muted-foreground")}>
                  {stagedSkills.length}/{MAX_PASSPORT_SKILLS}
                </span>
              </div>
              <div className="flex max-h-48 flex-wrap gap-2.5 overflow-y-auto pt-1">
                {stagedSkills.length > 0 ? (
                  stagedSkills.map((skill) => (
                    <span
                      key={skill.name}
                      className="inline-flex items-center gap-2 rounded-full border border-border bg-muted px-3.5 py-1.5 text-sm font-medium text-foreground"
                    >
                      <span>{skill.name}</span>
                      {!skill.isVerified && (
                        <button
                          type="button"
                          onClick={() => handleRemoveStagedSkill(skill.name)}
                          aria-label={`Remove ${skill.name}`}
                          className="rounded-full p-0.5 text-muted-foreground hover:bg-border hover:text-foreground cursor-pointer"
                        >
                          <X className="size-3.5" />
                        </button>
                      )}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-muted-foreground">
                    No skills added yet. Start typing below or pick from suggested skills.
                  </span>
                )}
              </div>
            </div>

            {/* Autocomplete Input + Floating Suggestions Dropdown */}
            <div
              ref={comboboxRef}
              className="relative"
              onBlur={(e) => {
                if (!comboboxRef.current?.contains(e.relatedTarget as Node | null)) {
                  setDropdownOpen(false);
                  setActiveIndex(-1);
                }
              }}
            >
              <div className="relative">
                <input
                  ref={inputRef}
                  type="text"
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={showDropdown}
                  aria-controls={listboxId}
                  aria-activedescendant={
                    effectiveActiveIndex >= 0 ? `${listboxId}-option-${effectiveActiveIndex}` : undefined
                  }
                  maxLength={80}
                  disabled={atSkillLimit}
                  value={skillInput}
                  onFocus={() => setDropdownOpen(true)}
                  onChange={(e) => {
                    setSkillInput(e.target.value);
                    setDropdownOpen(true);
                    setActiveIndex(-1);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      if (!showDropdown || totalOptions === 0) return;
                      e.preventDefault();
                      setActiveIndex((prev) => (prev + 1) % totalOptions);
                    } else if (e.key === "ArrowUp") {
                      if (!showDropdown || totalOptions === 0) return;
                      e.preventDefault();
                      setActiveIndex((prev) => (prev <= 0 ? totalOptions - 1 : prev - 1));
                    } else if (e.key === "Enter") {
                      e.preventDefault();
                      if (atSkillLimit) return;

                      if (effectiveActiveIndex >= 0) {
                        if (effectiveActiveIndex < filteredDropdownItems.length) {
                          handleAddStagedSkill(filteredDropdownItems[effectiveActiveIndex].name);
                        } else if (showCustomOption && trimmedInput) {
                          handleAddStagedSkill(trimmedInput);
                        }
                        return;
                      }

                      // Wait for debounced suggestions to settle so pressing Enter fast doesn't
                      // accidentally submit partial typed text (e.g. "rea") as a custom skill.
                      if (isDebouncing || isSearching) {
                        return;
                      }

                      if (filteredDropdownItems.length > 0) {
                        handleAddStagedSkill(filteredDropdownItems[0].name);
                      } else if (trimmedInput) {
                        handleAddStagedSkill(trimmedInput);
                      }
                    } else if (e.key === "Escape") {
                      setDropdownOpen(false);
                      setActiveIndex(-1);
                    }
                  }}
                  placeholder={atSkillLimit ? `Maximum ${MAX_PASSPORT_SKILLS} skills reached` : "Add skills"}
                  autoFocus
                  className="h-12 w-full rounded-xl border border-input bg-card px-4 pr-10 text-base sm:text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-portal-theme-blue focus:ring-2 focus:ring-portal-theme-blue/15 focus:outline-hidden disabled:cursor-not-allowed disabled:opacity-60"
                />
                {(isSearching || isDebouncing) && trimmedInput.length > 0 && (
                  <Loader2 className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                )}
              </div>

              {atSkillLimit && (
                <p className="mt-1.5 text-xs text-destructive">
                  You can keep up to {MAX_PASSPORT_SKILLS} skills on your Skill Passport. Remove one before adding more.
                </p>
              )}

              {/* Floating Autocomplete Dropdown (opens as you type) */}
              {showDropdown && (
                <div
                  id={listboxId}
                  role="listbox"
                  aria-label="Skill suggestions"
                  className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-60 overflow-y-auto rounded-2xl border border-border bg-popover py-1.5 shadow-xl"
                >
                  {filteredDropdownItems.map((item, idx) => (
                    <button
                      key={`${item.category}:${item.name}`}
                      id={`${listboxId}-option-${idx}`}
                      role="option"
                      aria-selected={effectiveActiveIndex === idx}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleAddStagedSkill(item.name);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between px-4 py-2.5 text-left text-sm text-foreground transition-colors hover:bg-muted/60 cursor-pointer",
                        effectiveActiveIndex === idx && "bg-muted",
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="font-medium text-foreground">{item.name}</span>
                        {item.isRecommended && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
                            <Sparkles className="size-3" />
                            Recommended
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">{item.category}</span>
                    </button>
                  ))}

                  {showCustomOption && (
                    <button
                      id={`${listboxId}-option-${filteredDropdownItems.length}`}
                      role="option"
                      aria-selected={effectiveActiveIndex === filteredDropdownItems.length}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleAddStagedSkill(trimmedInput);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-left text-sm font-semibold text-portal-theme-blue hover:bg-brand-soft/60 cursor-pointer",
                        effectiveActiveIndex === filteredDropdownItems.length && "bg-brand-soft/60",
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <Plus className="size-4 shrink-0" />
                        <span>Add &quot;{trimmedInput}&quot;</span>
                      </span>
                      <span className="text-xs font-medium text-muted-foreground">
                        Custom skill (unverified)
                      </span>
                    </button>
                  )}

                  {isSuggestionsError && (
                    <div className="px-4 py-2 text-xs text-destructive">
                      Unable to load catalog suggestions right now.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Suggested Skills Quick-Pick Chips */}
            {filteredQuickPicks.length > 0 && (
              <div className="space-y-3 pt-1">
                <p className="text-sm font-semibold text-foreground">
                  Or you can select from the suggested set of skills
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {filteredQuickPicks.map((item) => (
                    <button
                      key={`suggest:${item.name}`}
                      type="button"
                      disabled={atSkillLimit}
                      onClick={() => handleAddStagedSkill(item.name)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-medium text-foreground transition-colors hover:border-portal-theme-blue hover:bg-brand-soft/60 hover:text-portal-theme-blue disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
                    >
                      <span>{item.name}</span>
                      <Plus className="size-3.5 text-muted-foreground" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="pt-2 gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDialogOpen(false)}
              className="px-5 text-sm font-semibold text-portal-theme-blue hover:text-portal-theme-blue-hover"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isSaving}
              onClick={handleSave}
              className="h-10 rounded-full bg-portal-theme-blue px-8 text-sm font-semibold hover:bg-portal-theme-blue-hover"
            >
              {isSaving ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
