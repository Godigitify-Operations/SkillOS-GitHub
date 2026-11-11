"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookMarked,
  Languages,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Target,
  X,
} from "lucide-react";
import { FluidArrowRight } from "@/utils/fluid_arrow";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { skillsAndRoleSchema } from "../schemas/onboarding";
import {
  fetchOnboardingOptions,
  getOnboardingProfile,
} from "@/services/app-onboarding-api";
import { useSaveOnboardingStepMutation } from "../data/queries";

interface OnboardingSkillsStepProps {
  onContinue?: (data: {
    preferredLanguage: string;
    targetRole: string;
    targetRoles?: string[];
    skills?: string[];
  }) => void;
  onBack?: () => void;
}

const VISIBLE_ROLE_LIMIT = 8;

const PREFERRED_LANGUAGES = [
  "English (Professional)",
  "Hinglish (Hindi + English Mix)",
  "Hindi (हिंदी)",
  "Other",
];

const INITIAL_SKILLS = [
  "C++",
  "Python",
  "React",
  "JavaScript",
  "Java",
  "TypeScript",
  "Node.js",
  "Next.js",
  "SQL",
  "Go",
  "HTML / CSS",
  "Git",
];

export function OnboardingSkillsStep({
  onContinue,
  onBack,
}: OnboardingSkillsStepProps) {
  const router = useRouter();
  const saveStepMutation = useSaveOnboardingStepMutation();

  const [selectedLanguage, setSelectedLanguage] = useState<string>("English (Professional)");
  const [customLanguage, setCustomLanguage] = useState<string>("");

  // Current Skills states
  const [skillsList, setSkillsList] = useState<string[]>(INITIAL_SKILLS);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [isAddingSkill, setIsAddingSkill] = useState(false);
  const [newSkillInput, setNewSkillInput] = useState("");

  // Target Roles states (multi-select)
  const [availableRoles, setAvailableRoles] = useState<string[]>([]);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [customRole, setCustomRole] = useState<string>("");

  // Role Search Modal state
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [roleSearch, setRoleSearch] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [rolesError, setRolesError] = useState<string | null>(null);
  const [isRetryingRoles, setIsRetryingRoles] = useState(false);

  // Close modal on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsRoleModalOpen(false);
        setIsAddingSkill(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Load options & existing profile from backend on mount
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        setIsLoading(true);
        setRolesError(null);

        const [opts, profile] = await Promise.all([
          fetchOnboardingOptions(),
          getOnboardingProfile(),
        ]);
        if (!isMounted) return;

        if (opts?.targetRoles?.length) {
          setAvailableRoles(opts.targetRoles);
          setRolesError(null);
        } else {
          setRolesError("Unable to load target roles. Please check your connection or try again.");
        }

        if (profile?.language) {
          if (PREFERRED_LANGUAGES.includes(profile.language)) {
            setSelectedLanguage(profile.language);
          } else {
            setSelectedLanguage("Other");
            setCustomLanguage(profile.language);
          }
        }

        if (profile?.skills && Array.isArray(profile.skills)) {
          setSelectedSkills(profile.skills);
          setSkillsList((prev) => Array.from(new Set([...prev, ...profile.skills!])));
        }

        // Restore target roles if present
        if (profile?.targetRoles && Array.isArray(profile.targetRoles) && profile.targetRoles.length > 0) {
          setSelectedRoles(profile.targetRoles);
        } else if (profile?.targetRole) {
          const splitRoles = profile.targetRole
            .split(",")
            .map((r) => r.trim())
            .filter(Boolean);
          if (splitRoles.length > 0) {
            setSelectedRoles(splitRoles);
          }
        }
      } catch (err) {
        console.warn("Could not load onboarding draft, using defaults:", err);
        if (isMounted) {
          setRolesError("Unable to load target roles. Please check your connection or try again.");
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleRetryRoles = async () => {
    setIsRetryingRoles(true);
    try {
      const opts = await fetchOnboardingOptions();
      if (opts?.targetRoles?.length) {
        setAvailableRoles(opts.targetRoles);
        setRolesError(null);
      } else {
        setRolesError("Unable to load target roles. Please check your connection or try again.");
      }
    } catch (err) {
      console.warn("Could not reload target roles:", err);
      setRolesError("Unable to load target roles. Please check your connection or try again.");
    } finally {
      setIsRetryingRoles(false);
    }
  };

  const handleLanguageClick = (lang: string) => {
    setSelectedLanguage(lang);
    if (lang !== "Other") setCustomLanguage("");

    if (!lang.startsWith("English")) {
      toast.info("Language availability will be available soon");
    }
  };

  const handleToggleSkill = (skill: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const handleAddSkill = () => {
    const trimmed = newSkillInput.trim();
    if (!trimmed) {
      setIsAddingSkill(false);
      return;
    }
    if (!skillsList.includes(trimmed)) {
      setSkillsList((prev) => [...prev, trimmed]);
    }
    if (!selectedSkills.includes(trimmed)) {
      setSelectedSkills((prev) => [...prev, trimmed]);
    }
    setNewSkillInput("");
    setIsAddingSkill(false);
  };

  const handleToggleRole = (role: string) => {
    setSelectedRoles((prev) => {
      if (prev.includes(role)) {
        return prev.filter((r) => r !== role);
      } else {
        return [...prev, role];
      }
    });
  };

  const handleContinue = async () => {
    const finalLanguage = selectedLanguage === "Other" ? customLanguage.trim() : selectedLanguage;

    // Resolve selected roles, substituting customRole if "Other" was selected
    const resolvedRoles = selectedRoles
      .map((r) => (r === "Other" ? customRole.trim() : r))
      .filter((r) => r.length > 0);

    const uniqueRoles = Array.from(new Set(resolvedRoles));

    if (uniqueRoles.length === 0) {
      toast.error("Please select at least one target tech role");
      return;
    }

    const combinedRole = uniqueRoles.join(", ");
    const primaryRole = uniqueRoles[0];
    const backendTargetRole = combinedRole.length <= 200 ? combinedRole : primaryRole;

    const validation = skillsAndRoleSchema.safeParse({
      language: finalLanguage,
      targetRole: backendTargetRole,
      targetRoles: uniqueRoles,
      skills: selectedSkills,
    });

    if (!validation.success) {
      const firstError = validation.error.issues[0]?.message || "Please complete all required fields.";
      toast.error(firstError);
      return;
    }

    setIsSaving(true);
    try {
      await saveStepMutation.mutateAsync({
        language: finalLanguage,
        targetRole: backendTargetRole,
        targetRoles: uniqueRoles,
        skills: selectedSkills,
      });

      toast.success("Learning preferences saved successfully!");

      if (onContinue) {
        onContinue({
          preferredLanguage: finalLanguage,
          targetRole: backendTargetRole,
          targetRoles: uniqueRoles,
          skills: selectedSkills,
        });
      } else {
        router.push("/onboarding?step=ready");
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to save profile. Please retry.";
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      router.push("/onboarding?step=education");
    }
  };

  // Derive visible roles: top VISIBLE_ROLE_LIMIT roles plus any selected roles
  const visibleRoles = (() => {
    const standardRoles = availableRoles.filter((r) => r !== "Other");
    const base = standardRoles.slice(0, VISIBLE_ROLE_LIMIT);
    const extraSelected = selectedRoles.filter(
      (r) => r !== "Other" && !base.includes(r)
    );
    if (selectedRoles.includes("Other")) {
      return [...base, ...extraSelected, "Other"];
    }
    return [...base, ...extraSelected];
  })();

  const remainingRolesCount = Math.max(
    0,
    availableRoles.filter((r) => r !== "Other").length -
      visibleRoles.filter((r) => r !== "Other").length
  );

  // Filtered roles for search modal
  const filteredRoles = availableRoles
    .filter((r) => r !== "Other")
    .filter((r) => r.toLowerCase().includes(roleSearch.trim().toLowerCase()));

  return (
    <div className="relative mx-auto flex w-full max-w-[1040px] lg:max-w-[1120px] min-w-0 flex-col items-center rounded-3xl border border-slate-100 bg-white p-5 sm:p-7 shadow-[0_8px_30px_rgb(0,0,0,0.04)] animate-in fade-in-50 duration-200">
      {/* Title */}
      <h1 className="text-center text-2xl font-bold tracking-tight text-[#0C1017] sm:text-3xl">
        Tell us about your Learning language and Skills
      </h1>
      <p className="mt-1 text-center text-xs text-slate-500 sm:text-sm">
        Customize your curriculum language and target career specialization.
      </p>

      {/* Main Options Group */}
      <div className="mt-5 sm:mt-6 flex w-full flex-col gap-5 sm:gap-6">
        {/* 1. Preferred Learning Language & Medium (Chips) */}
        <div className="flex w-full flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-lg bg-indigo-50 text-[#3148D5]">
              <Languages className="size-3.5" />
            </span>
            <h2 className="text-sm font-semibold text-slate-900 sm:text-[15px]">
              Preferred Learning Language & Medium
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {PREFERRED_LANGUAGES.map((lang) => {
              const isSelected = selectedLanguage === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => handleLanguageClick(lang)}
                  className={cn(
                    "flex items-center rounded-full px-4 py-2 text-xs font-normal transition-all duration-200 active:scale-95 sm:text-[13px] cursor-pointer",
                    isSelected
                      ? "border border-[#B6C2F7] bg-[#E2E8FC] font-medium text-[#3B4DD5] shadow-xs"
                      : "border border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/80"
                  )}
                >
                  <span>{lang}</span>
                </button>
              );
            })}
          </div>

          {/* Inline Custom Language Input if 'Other' is chosen */}
          {selectedLanguage === "Other" && (
            <div className="mt-1 animate-in fade-in-50 duration-200">
              <input
                type="text"
                placeholder="Enter your preferred language"
                value={customLanguage}
                onChange={(e) => setCustomLanguage(e.target.value)}
                autoFocus
                className="h-9.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 shadow-2xs focus:border-[#3148D5] focus:outline-none focus:ring-2 focus:ring-[#3148D5]/20"
              />
            </div>
          )}
        </div>

        {/* 2. Current Skills Section */}
        <div className="flex w-full flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB]">
              <BookMarked className="size-3.5" />
            </span>
            <h2 className="text-sm font-semibold text-slate-900 sm:text-[15px]">
              Current Skills
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {skillsList.map((skill) => {
              const isSelected = selectedSkills.includes(skill);
              return (
                <button
                  key={skill}
                  type="button"
                  onClick={() => handleToggleSkill(skill)}
                  className={cn(
                    "flex items-center rounded-full px-4 py-2 text-xs font-normal transition-all duration-200 active:scale-95 sm:text-[13px] cursor-pointer",
                    isSelected
                      ? "border border-[#B6C2F7] bg-[#E2E8FC] font-medium text-[#3B4DD5] shadow-xs"
                      : "border border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/80"
                  )}
                >
                  <span>{skill}</span>
                </button>
              );
            })}

            {/* Add More button or inline input */}
            {isAddingSkill ? (
              <div className="flex items-center gap-1.5 animate-in fade-in-50 duration-150">
                <input
                  type="text"
                  placeholder="e.g. Docker, Rust, Flutter..."
                  value={newSkillInput}
                  onChange={(e) => setNewSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddSkill();
                    } else if (e.key === "Escape") {
                      setIsAddingSkill(false);
                      setNewSkillInput("");
                    }
                  }}
                  autoFocus
                  className="h-8.5 w-36 sm:w-44 rounded-full border border-slate-300 bg-white px-3 text-xs text-slate-800 placeholder-slate-400 focus:border-[#435EEA] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="flex h-8.5 items-center rounded-full bg-[#2546D5] px-3.5 text-xs font-semibold text-white hover:bg-[#1E3ABF] active:scale-95 cursor-pointer"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingSkill(false);
                    setNewSkillInput("");
                  }}
                  className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Cancel"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsAddingSkill(true)}
                className="flex items-center rounded-full border border-slate-200/90 bg-white px-4 py-2 text-xs font-normal text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-50/80 active:scale-95 sm:text-[13px] cursor-pointer"
              >
                <span>Add More</span>
              </button>
            )}
          </div>
        </div>

        {/* 3. What is your target role in tech? (Multiple Select Chips + Modal) */}
        <div className="flex w-full flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB]">
                <Target className="size-3.5" />
              </span>
              <h2 className="text-sm font-semibold text-slate-900 sm:text-[15px]">
                What is your target role in tech?
              </h2>
            </div>
            {selectedRoles.length > 0 && (
              <span className="text-xs font-medium text-slate-500">
                {selectedRoles.length} selected
              </span>
            )}
          </div>

          {isLoading && availableRoles.length === 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="h-8 w-36 rounded-full bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : rolesError && availableRoles.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200/90 bg-rose-50/70 p-3 sm:px-4 sm:py-2.5 text-xs text-rose-800">
              <div className="flex items-center gap-2">
                <AlertCircle className="size-4 shrink-0 text-rose-600" />
                <span>{rolesError}</span>
              </div>
              <button
                type="button"
                onClick={handleRetryRoles}
                disabled={isRetryingRoles}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 shadow-2xs transition-colors hover:bg-rose-50 active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={cn("size-3.5", isRetryingRoles && "animate-spin")} />
                <span>{isRetryingRoles ? "Retrying..." : "Retry"}</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {visibleRoles.map((role) => {
                const isSelected = selectedRoles.includes(role);
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => handleToggleRole(role)}
                    className={cn(
                      "flex items-center rounded-full px-3.5 py-1.5 text-xs font-normal transition-all duration-200 active:scale-95 sm:text-[13px] cursor-pointer",
                      isSelected
                        ? "border border-[#B6C2F7] bg-[#E2E8FC] font-medium text-[#3B4DD5] shadow-xs"
                        : "border border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/80"
                    )}
                  >
                    <span>{role}</span>
                  </button>
                );
              })}

              {/* +X more chip button */}
              {remainingRolesCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setRoleSearch("");
                    setIsRoleModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#2546D5]/40 bg-[#EEF2FF]/60 px-3.5 py-1.5 text-xs font-semibold text-[#2546D5] transition-all hover:border-[#2546D5] hover:bg-[#EEF2FF] active:scale-95 cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  <span>{remainingRolesCount} more</span>
                </button>
              )}
            </div>
          )}

          {/* Inline Custom Role Input if 'Other' is chosen */}
          {selectedRoles.includes("Other") && (
            <div className="mt-1 animate-in fade-in-50 duration-200">
              <input
                type="text"
                placeholder="Enter your target tech role"
                value={customRole}
                onChange={(e) => setCustomRole(e.target.value)}
                autoFocus
                className="h-9.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 shadow-2xs focus:border-[#3148D5] focus:outline-none focus:ring-2 focus:ring-[#3148D5]/20"
              />
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons: In one row with reduced border radius */}
      <div className="mt-6 flex w-full max-w-[420px] items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleBack}
          className="flex h-10.5 flex-1 items-center justify-center rounded-lg border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700 shadow-2xs transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.99] cursor-pointer"
        >
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={handleContinue}
          disabled={
            isLoading ||
            isSaving ||
            isRetryingRoles ||
            Boolean(rolesError) ||
            availableRoles.length === 0
          }
          className="group flex h-10.5 flex-1 items-center justify-center gap-2 rounded-lg bg-[#2546D5] text-xs sm:text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(37,70,213,0.4)] transition-all duration-200 hover:bg-[#1E3ABF] active:scale-[0.99] cursor-pointer disabled:opacity-60"
        >
          {isSaving ? (
            <Loader2 className="size-4 animate-spin text-white" />
          ) : (
            <>
              <span>Continue</span>
              <FluidArrowRight
                size={16}
                strokeWidth={2.5}
                className="transition-transform duration-200 group-hover:translate-x-1"
              />
            </>
          )}
        </button>
      </div>

      {/* ============================================================ */}
      {/* Target Role Multi-Selection Popup Modal                       */}
      {/* ============================================================ */}
      {isRoleModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsRoleModalOpen(false);
          }}
        >
          <div className="relative flex w-full max-w-[660px] max-h-[85vh] flex-col rounded-3xl border border-slate-100 bg-white p-5 sm:p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                  <Target className="size-4" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                    Select Target Tech Roles
                  </h3>
                  <p className="text-xs text-slate-500">
                    Select one or more specialized engineering tracks ({selectedRoles.length} selected)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRoleModalOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="size-4.5" />
              </button>
            </div>

            {/* Search Input */}
            <div className="relative mt-3.5">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Search roles (e.g. SDE, Frontend, DevOps, ML, SDET, Mobile)..."
                value={roleSearch}
                onChange={(e) => setRoleSearch(e.target.value)}
                autoFocus
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-9 text-xs sm:text-sm text-slate-800 placeholder-slate-400 transition-colors focus:border-[#3148D5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3148D5]/20"
              />
              {roleSearch && (
                <button
                  type="button"
                  onClick={() => setRoleSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {/* Scrollable Roles Chips List */}
            <div className="mt-3.5 flex flex-wrap gap-2 overflow-y-auto max-h-[42vh] pr-1 py-1">
              {filteredRoles.length > 0 ? (
                filteredRoles.map((role) => {
                  const isSelected = selectedRoles.includes(role);
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => handleToggleRole(role)}
                      className={cn(
                        "flex items-center rounded-full px-3.5 py-1.5 text-xs font-normal transition-all duration-200 active:scale-95 sm:text-[13px] cursor-pointer",
                        isSelected
                          ? "border border-[#B6C2F7] bg-[#E2E8FC] font-medium text-[#3B4DD5] shadow-xs"
                          : "border border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/80"
                      )}
                    >
                      <span>{role}</span>
                    </button>
                  );
                })
              ) : (
                <div className="w-full py-6 text-center text-xs text-slate-400">
                  No roles found matching &quot;{roleSearch}&quot;. You can specify a custom role below.
                </div>
              )}
            </div>

            {/* Option for Others */}
            <div className="mt-3.5 border-t border-slate-100 pt-3.5">
              <button
                type="button"
                onClick={() => handleToggleRole("Other")}
                className={cn(
                  "flex items-center rounded-full px-4 py-2 text-xs font-normal transition-all duration-200 active:scale-95 sm:text-[13px] cursor-pointer",
                  selectedRoles.includes("Other")
                    ? "border border-[#B6C2F7] bg-[#E2E8FC] font-medium text-[#3B4DD5] shadow-xs"
                    : "border border-dashed border-slate-300 bg-slate-50/70 text-slate-700 hover:border-slate-400 hover:bg-slate-100"
                )}
              >
                <span>Other (Specify custom tech role)</span>
              </button>

              {selectedRoles.includes("Other") && (
                <div className="mt-3 flex items-center gap-2 animate-in fade-in-50 duration-150">
                  <input
                    type="text"
                    placeholder="e.g. Quantitative Developer, Blockchain Architect, Core Embedded..."
                    value={customRole}
                    onChange={(e) => setCustomRole(e.target.value)}
                    autoFocus
                    className="h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:border-[#3148D5] focus:outline-none focus:ring-2 focus:ring-[#3148D5]/20"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (customRole.trim()) {
                        setIsRoleModalOpen(false);
                      } else {
                        toast.error("Please enter a custom role name");
                      }
                    }}
                    className="h-10 rounded-lg bg-[#2546D5] px-4 text-xs font-semibold text-white hover:bg-[#1E3ABF] active:scale-98 transition-all cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
              )}
            </div>

            {/* Modal Footer with Done button */}
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="text-xs text-slate-500">
                {selectedRoles.length === 0
                  ? "No roles selected yet"
                  : `${selectedRoles.length} role${selectedRoles.length > 1 ? "s" : ""} selected`}
              </span>
              <button
                type="button"
                onClick={() => setIsRoleModalOpen(false)}
                className="h-9 rounded-lg bg-[#2546D5] px-5 text-xs font-semibold text-white hover:bg-[#1E3ABF] active:scale-98 transition-all cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
