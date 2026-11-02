"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Languages,
  Loader2,
  Plus,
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
  saveOnboardingStep,
} from "@/services/app-onboarding-api";
interface OnboardingSkillsStepProps {
  onContinue?: (data: { preferredLanguage: string; targetRole: string }) => void;
  onBack?: () => void;
}

const VISIBLE_ROLE_LIMIT = 8;

export function OnboardingSkillsStep({
  onContinue,
  onBack,
}: OnboardingSkillsStepProps) {
  const router = useRouter();

  const [languages, setLanguages] = useState<string[]>([]);
  const [selectedLanguage, setSelectedLanguage] = useState<string>("");
  const [customLanguage, setCustomLanguage] = useState<string>("");

  const [availableRoles, setAvailableRoles] = useState<string[]>([]);
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [customRole, setCustomRole] = useState<string>("");

  // Role Search Modal state
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [roleSearch, setRoleSearch] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Close modal on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsRoleModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Load options & existing profile from backend
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        setIsLoading(true);
        const [opts, profile] = await Promise.all([
          fetchOnboardingOptions(),
          getOnboardingProfile(),
        ]);
        if (!isMounted) return;

        if (opts?.learningLanguages?.length) {
          setLanguages(opts.learningLanguages);
        }

        if (opts?.targetRoles?.length) {
          setAvailableRoles(opts.targetRoles);
        }

        if (profile?.language) {
          const validLangs = opts?.learningLanguages || [];
          if (validLangs.includes(profile.language)) {
            setSelectedLanguage(profile.language);
          } else {
            setSelectedLanguage("Other");
            setCustomLanguage(profile.language);
          }
        } else if (opts?.learningLanguages?.length) {
          setSelectedLanguage(opts.learningLanguages[0]);
        }

        if (profile?.targetRole) {
          const validRoles = opts?.targetRoles || [];
          if (validRoles.includes(profile.targetRole)) {
            setSelectedRole(profile.targetRole);
          } else {
            setSelectedRole("Other");
            setCustomRole(profile.targetRole);
          }
        } else if (opts?.targetRoles?.length) {
          setSelectedRole(opts.targetRoles[0]);
        }
      } catch (err) {
        console.warn("Could not load onboarding draft, using defaults:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleContinue = async () => {
    const finalLanguage = selectedLanguage === "Other" ? customLanguage.trim() : selectedLanguage;
    const finalRole = selectedRole === "Other" ? customRole.trim() : selectedRole;

    const validation = skillsAndRoleSchema.safeParse({
      language: finalLanguage,
      targetRole: finalRole,
    });

    if (!validation.success) {
      const firstError = validation.error.issues[0]?.message || "Please complete all required fields.";
      toast.error(firstError);
      return;
    }

    setIsSaving(true);
    try {
      await saveOnboardingStep({
        language: finalLanguage,
        targetRole: finalRole,
      });

      toast.success("Learning preferences saved successfully!");

      if (onContinue) {
        onContinue({
          preferredLanguage: finalLanguage,
          targetRole: finalRole,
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

  // Derive visible roles: top VISIBLE_ROLE_LIMIT roles with selectedRole guaranteed visible
  const visibleRoles = (() => {
    const standardRoles = availableRoles.filter((r) => r !== "Other");
    const base = standardRoles.slice(0, VISIBLE_ROLE_LIMIT);
    if (selectedRole && selectedRole !== "Other" && !base.includes(selectedRole)) {
      return [...standardRoles.slice(0, VISIBLE_ROLE_LIMIT - 1), selectedRole];
    }
    if (selectedRole === "Other") {
      return [...standardRoles.slice(0, VISIBLE_ROLE_LIMIT - 1), "Other"];
    }
    return base;
  })();

  const remainingRolesCount = Math.max(
    0,
    availableRoles.length - visibleRoles.filter((r) => r !== "Other").length
  );

  // Filtered roles for search modal
  const filteredRoles = availableRoles
    .filter((r) => r !== "Other")
    .filter((r) => r.toLowerCase().includes(roleSearch.trim().toLowerCase()));

  return (
    <div className="relative mx-auto flex w-full max-w-[920px] min-w-0 flex-col items-center rounded-3xl border border-slate-100 bg-white p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] animate-in fade-in-50 duration-200">
      {/* Title */}
      <h1 className="text-center text-2xl font-bold tracking-tight text-[#0C1017] sm:text-3xl">
        Tell us about your Learning language and Skills
      </h1>
      <p className="mt-1.5 text-center text-xs text-slate-500 sm:text-sm">
        Customize your curriculum language and target career specialization.
      </p>

      {/* Main Options Group */}
      <div className="mt-6 sm:mt-7 flex w-full flex-col gap-6">
        {/* 1. Preferred Learning Language & Medium (Chips) */}
        <div className="flex w-full flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-lg bg-indigo-50 text-[#3148D5]">
              <Languages className="size-3.5" />
            </span>
            <h2 className="text-sm font-semibold text-slate-900 sm:text-[15px]">
              Preferred Learning Language & Medium
            </h2>
          </div>

          <div className="flex flex-wrap gap-2 sm:gap-2.5">
            {isLoading && languages.length === 0 ? (
              [1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-8 w-24 rounded-full bg-slate-100 animate-pulse" />
              ))
            ) : (
              languages.map((lang) => {
                const isSelected = selectedLanguage === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      setSelectedLanguage(lang);
                      if (lang !== "Other") setCustomLanguage("");
                    }}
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
              })
            )}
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
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 shadow-2xs focus:border-[#3148D5] focus:outline-none focus:ring-2 focus:ring-[#3148D5]/20"
              />
            </div>
          )}
        </div>

        {/* 2. What is your target role in tech? (Chips + Modal) */}
        <div className="flex w-full flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB]">
                <Target className="size-3.5" />
              </span>
              <h2 className="text-sm font-semibold text-slate-900 sm:text-[15px]">
                What is your target role in tech?
              </h2>
            </div>
            {remainingRolesCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setRoleSearch("");
                  setIsRoleModalOpen(true);
                }}
                className="text-xs font-medium text-[#2546D5] hover:underline cursor-pointer"
              >
                View all ({availableRoles.length})
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {isLoading && availableRoles.length === 0 ? (
              [1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="h-8 w-36 rounded-full bg-slate-100 animate-pulse" />
              ))
            ) : (
              visibleRoles.map((role) => {
                const isSelected = selectedRole === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => {
                      setSelectedRole(role);
                      if (role !== "Other") setCustomRole("");
                    }}
                    className={cn(
                      "flex items-center rounded-full px-4 py-2 text-xs font-normal transition-all duration-200 active:scale-95 sm:text-[13px] cursor-pointer",
                      isSelected
                        ? "border border-[#B6C2F7] bg-[#E2E8FC] font-medium text-[#3B4DD5] shadow-xs"
                        : "border border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/80"
                    )}
                  >
                    <span>{role}</span>
                  </button>
                );
              })
            )}

            {/* +X more chip button */}
            {remainingRolesCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setRoleSearch("");
                  setIsRoleModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#2546D5]/40 bg-[#EEF2FF]/60 px-4 py-2 text-xs font-semibold text-[#2546D5] transition-all hover:border-[#2546D5] hover:bg-[#EEF2FF] active:scale-95 cursor-pointer"
              >
                <Plus className="size-3.5" />
                <span>{remainingRolesCount} more</span>
              </button>
            )}
          </div>

          {/* Inline Custom Role Input if 'Other' is chosen */}
          {selectedRole === "Other" && (
            <div className="mt-1 animate-in fade-in-50 duration-200">
              <input
                type="text"
                placeholder="Enter your target tech role"
                value={customRole}
                onChange={(e) => setCustomRole(e.target.value)}
                autoFocus
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 shadow-2xs focus:border-[#3148D5] focus:outline-none focus:ring-2 focus:ring-[#3148D5]/20"
              />
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons: In one row with reduced border radius */}
      <div className="mt-8 flex w-full max-w-[420px] items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleBack}
          className="flex h-11 flex-1 items-center justify-center rounded-lg border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700 shadow-2xs transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.99] cursor-pointer"
        >
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={handleContinue}
          disabled={isLoading || isSaving}
          className="group flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#2546D5] text-xs sm:text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(37,70,213,0.4)] transition-all duration-200 hover:bg-[#1E3ABF] active:scale-[0.99] cursor-pointer disabled:opacity-60"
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
      {/* Target Role Selection Popup Modal                            */}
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
                    Select Target Tech Role
                  </h3>
                  <p className="text-xs text-slate-500">
                    Browse all {availableRoles.length} specialized engineering tracks across Software, AI, Cloud & QA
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
                  const isSelected = selectedRole === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => {
                        setSelectedRole(role);
                        if (role !== "Other") {
                          setCustomRole("");
                          setIsRoleModalOpen(false);
                        }
                      }}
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
                onClick={() => {
                  setSelectedRole("Other");
                }}
                className={cn(
                  "flex items-center rounded-full px-4 py-2 text-xs font-normal transition-all duration-200 active:scale-95 sm:text-[13px] cursor-pointer",
                  selectedRole === "Other"
                    ? "border border-[#B6C2F7] bg-[#E2E8FC] font-medium text-[#3B4DD5] shadow-xs"
                    : "border border-dashed border-slate-300 bg-slate-50/70 text-slate-700 hover:border-slate-400 hover:bg-slate-100"
                )}
              >
                <span>Other (Specify custom tech role)</span>
              </button>

              {selectedRole === "Other" && (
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
          </div>
        </div>
      )}
    </div>
  );
}
