"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookMarked,
  Check,
  ChevronLeft,
  Code,
  Languages,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Target,
  X,
} from "lucide-react";
import {
  SiCplusplus,
  SiPython,
  SiReact,
  SiJavascript,
  SiTypescript,
  SiNodedotjs,
  SiNextdotjs,
  SiPostgresql,
  SiGo,
  SiHtml5,
  SiGit,
  SiDocker,
  SiRust,
} from "react-icons/si";
import { FaAws, FaJava } from "react-icons/fa6";
import { FluidArrowRight } from "@/utils/fluid_arrow";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { skillsAndRoleSchema } from "../schemas/onboarding";
import {
  fetchOnboardingOptions,
  fetchTechRoles,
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
  "Docker",
  "Rust",
];

function renderSkillIcon(skill: string, isSelected: boolean) {
  const s = skill.toLowerCase().trim();
  const baseClass = "size-3.5 shrink-0 transition-colors";

  if (s.includes("c++") || s === "cpp") {
    return <SiCplusplus className={cn(baseClass, isSelected ? "text-white" : "text-[#00599C]")} />;
  }
  if (s.includes("python")) {
    return <SiPython className={cn(baseClass, isSelected ? "text-white" : "text-[#3776AB]")} />;
  }
  if (s.includes("react")) {
    return <SiReact className={cn(baseClass, isSelected ? "text-white" : "text-[#61DAFB]")} />;
  }
  if (s === "javascript" || s === "js") {
    return <SiJavascript className={cn(baseClass, isSelected ? "text-white" : "text-[#F7DF1E]")} />;
  }
  if (s === "java") {
    return <FaJava className={cn(baseClass, isSelected ? "text-white" : "text-[#E76F00]")} />;
  }
  if (s === "typescript" || s === "ts") {
    return <SiTypescript className={cn(baseClass, isSelected ? "text-white" : "text-[#3178C6]")} />;
  }
  if (s.includes("node")) {
    return <SiNodedotjs className={cn(baseClass, isSelected ? "text-white" : "text-[#5FA04E]")} />;
  }
  if (s.includes("next")) {
    return <SiNextdotjs className={cn(baseClass, isSelected ? "text-white" : "text-slate-900")} />;
  }
  if (s.includes("sql") || s.includes("postgres") || s.includes("database")) {
    return <SiPostgresql className={cn(baseClass, isSelected ? "text-white" : "text-[#4169E1]")} />;
  }
  if (s === "go" || s === "golang") {
    return <SiGo className={cn(baseClass, isSelected ? "text-white" : "text-[#00ADD8]")} />;
  }
  if (s.includes("html") || s.includes("css")) {
    return <SiHtml5 className={cn(baseClass, isSelected ? "text-white" : "text-[#E34F26]")} />;
  }
  if (s.includes("git")) {
    return <SiGit className={cn(baseClass, isSelected ? "text-white" : "text-[#F05032]")} />;
  }
  if (s.includes("docker")) {
    return <SiDocker className={cn(baseClass, isSelected ? "text-white" : "text-[#2496ED]")} />;
  }
  if (s.includes("rust")) {
    return <SiRust className={cn(baseClass, isSelected ? "text-white" : "text-[#DEA584]")} />;
  }
  if (s.includes("aws")) {
    return <FaAws className={cn(baseClass, isSelected ? "text-white" : "text-[#FF9900]")} />;
  }
  return <Code className={cn(baseClass, isSelected ? "text-white" : "text-[#2546D5]")} />;
}

export function OnboardingSkillsStep({
  onContinue,
  onBack,
}: OnboardingSkillsStepProps) {
  const router = useRouter();
  const saveStepMutation = useSaveOnboardingStepMutation();

  const [selectedLanguage, setSelectedLanguage] = useState<string>("English (Professional)");
  const [customLanguage, setCustomLanguage] = useState<string>("");
  const [availableLanguages, setAvailableLanguages] = useState<string[]>(PREFERRED_LANGUAGES);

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

        if (opts?.learningLanguages?.length) {
          const filtered = opts.learningLanguages.filter((l) =>
            ["english", "hinglish", "hindi", "other"].some((allowed) =>
              l.toLowerCase().includes(allowed)
            )
          );
          setAvailableLanguages(filtered.length > 0 ? filtered : PREFERRED_LANGUAGES);
        } else {
          setAvailableLanguages(PREFERRED_LANGUAGES);
        }

        if (opts?.skills?.length) {
          setSkillsList((prev) => Array.from(new Set([...opts.skills!, ...prev])));
        }

        if (opts?.targetRoles?.length) {
          setAvailableRoles(opts.targetRoles);
          setRolesError(null);
        } else {
          // Fallback to fetchTechRoles endpoint
          const techRoles = await fetchTechRoles();
          if (techRoles && techRoles.length > 0) {
            setAvailableRoles(techRoles);
            setRolesError(null);
          } else {
            setRolesError("Unable to load target roles. Please check your connection or try again.");
          }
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
      if (opts?.learningLanguages?.length) {
        const filtered = opts.learningLanguages.filter((l) =>
          ["english", "hinglish", "hindi", "other"].some((allowed) =>
            l.toLowerCase().includes(allowed)
          )
        );
        setAvailableLanguages(filtered.length > 0 ? filtered : PREFERRED_LANGUAGES);
      }

      if (opts?.skills?.length) {
        setSkillsList((prev) => Array.from(new Set([...opts.skills!, ...prev])));
      }

      if (opts?.targetRoles?.length) {
        setAvailableRoles(opts.targetRoles);
        setRolesError(null);
      } else {
        const techRoles = await fetchTechRoles();
        if (techRoles && techRoles.length > 0) {
          setAvailableRoles(techRoles);
          setRolesError(null);
        } else {
          setRolesError("Unable to load target roles. Please check your connection or try again.");
        }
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
    <div className="w-full max-w-[1040px] xl:max-w-[1120px] 2xl:max-w-[1180px] mx-auto py-2 sm:py-3 px-4 sm:px-6 lg:px-8">
      {/* 2-Column Layout: Column 1 = Image, Column 2 = Language, Skills, Role, Action */}
      <div className="grid grid-cols-1 lg:grid-cols-[330px_1fr] xl:grid-cols-[360px_1fr] 2xl:grid-cols-[380px_1fr] gap-4 xl:gap-5 items-stretch min-w-0 min-h-0 lg:h-[500px] xl:h-[535px] 2xl:h-[565px] lg:max-h-[calc(100vh-140px)]">
        
        {/* ======================================================== */}
        {/* Column 1: Onboarding.svg Hero Illustration               */}
        {/* ======================================================== */}
        <div className="flex w-full h-full items-center justify-center min-w-0 min-h-0">
          <div className="relative w-full h-full flex items-center justify-center">
            <Image
              src="/onboarding/Onboarding.svg"
              alt="Elevate your Career"
              width={503}
              height={754}
              priority
              className="h-full w-auto max-w-full object-contain drop-shadow-xl select-none rounded-[28px] transition-transform duration-300"
            />
          </div>
        </div>

        {/* ======================================================== */}
        {/* Column 2: Language, Skills, Target Role & Action Area    */}
        {/* ======================================================== */}
        <div className="flex flex-col gap-2.5 xl:gap-3 justify-between min-w-0 min-h-0 h-full">
          
          {/* Card 1: Preferred Learning Language & Medium */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-3 xl:p-3.5 shadow-xs transition-all hover:shadow-sm shrink-0">
            <div className="flex items-center gap-2 mb-2">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                <Languages className="size-4.5 stroke-[2.2]" />
              </div>
              <h3 className="text-[13px] sm:text-[14px] font-semibold text-slate-800">
                Preferred Learning Language & Medium
              </h3>
            </div>

            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {availableLanguages.map((lang) => {
                const isSelected = selectedLanguage === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => handleLanguageClick(lang)}
                    className={cn(
                      "inline-flex items-center rounded-full px-3 py-1.5 text-xs sm:text-[12.5px] font-medium transition-all cursor-pointer select-none active:scale-95",
                      isSelected
                        ? "bg-[#2546D5] text-white shadow-xs gap-1 border border-transparent"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    )}
                  >
                    {isSelected && <Check className="size-3 stroke-[3]" />}
                    <span>{lang}</span>
                  </button>
                );
              })}
            </div>

            {selectedLanguage === "Other" && (
              <div className="mt-2.5 animate-in fade-in-50 duration-200">
                <input
                  type="text"
                  placeholder="Enter your preferred language..."
                  value={customLanguage}
                  onChange={(e) => setCustomLanguage(e.target.value)}
                  autoFocus
                  className="w-full h-9 sm:h-9.5 rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-[#2546D5] focus:outline-hidden focus:ring-1 focus:ring-[#2546D5]/20"
                />
              </div>
            )}
          </div>

          {/* Card 2: Current Skills */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-3 xl:p-3.5 shadow-xs transition-all hover:shadow-sm shrink-0">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <div className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                  <BookMarked className="size-4.5 stroke-[2.2]" />
                </div>
                <h3 className="text-[13px] sm:text-[14px] font-semibold text-slate-800">
                  Current Skills
                </h3>
              </div>
              <span className="text-[11px] text-slate-400 font-normal hidden sm:inline">
                Select languages & tools you know
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {skillsList.map((skill) => {
                const isSelected = selectedSkills.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => handleToggleSkill(skill)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs sm:text-[12.5px] font-medium transition-all cursor-pointer select-none active:scale-95",
                      isSelected
                        ? "bg-[#2546D5] text-white shadow-xs border border-transparent"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    )}
                  >
                    {renderSkillIcon(skill, isSelected)}
                    <span>{skill}</span>
                    {isSelected && <Check className="size-3 stroke-[3] text-white shrink-0 ml-0.5" />}
                  </button>
                );
              })}

              {isAddingSkill ? (
                <div className="flex items-center gap-1.5 animate-in fade-in-50 duration-150">
                  <input
                    type="text"
                    placeholder="e.g. Docker, Rust..."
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
                    className="h-7.5 w-32 sm:w-36 rounded-full border border-slate-300 bg-white px-3 text-xs text-slate-800 placeholder-slate-400 focus:border-[#2546D5] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddSkill}
                    className="flex h-7.5 items-center rounded-full bg-[#2546D5] px-3 text-xs font-semibold text-white hover:bg-[#1E3ABF] active:scale-95 cursor-pointer"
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
                    <X className="size-3" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAddingSkill(true)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-[12.5px] font-medium text-slate-600 hover:border-[#2546D5] hover:text-[#2546D5] active:scale-95 cursor-pointer"
                >
                  <Plus className="size-3 stroke-[2.5]" />
                  <span>Add More</span>
                </button>
              )}
            </div>
          </div>

          {/* Card 3: What is your target role in tech? */}
          <div className="flex-1 min-h-0 rounded-2xl border border-slate-200/90 bg-white p-3 xl:p-3.5 shadow-xs transition-all hover:shadow-sm flex flex-col justify-between overflow-hidden">
            <div className="flex-1 min-h-0 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-2 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                    <Target className="size-4.5 stroke-[2.2]" />
                  </div>
                  <h3 className="text-[13px] sm:text-[14px] font-semibold text-slate-800">
                    What is your target role in tech?
                  </h3>
                </div>
                {selectedRoles.length > 0 && (
                  <span className="text-[11px] font-semibold text-[#2546D5] bg-blue-50 border border-blue-100/80 px-2 py-0.5 rounded-full shrink-0">
                    {selectedRoles.length} selected
                  </span>
                )}
              </div>

              {isLoading && availableRoles.length === 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="h-7 w-28 rounded-full bg-slate-100 animate-pulse" />
                  ))}
                </div>
              ) : rolesError && availableRoles.length === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200/90 bg-rose-50/70 p-2.5 text-xs text-rose-800">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="size-4 shrink-0 text-rose-600" />
                    <span>{rolesError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRetryRoles}
                    disabled={isRetryingRoles}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
                  >
                    <RefreshCw className={cn("size-3", isRetryingRoles && "animate-spin")} />
                    <span>{isRetryingRoles ? "Retrying..." : "Retry"}</span>
                  </button>
                </div>
              ) : (
                <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin flex flex-wrap content-start gap-2 pr-1">
                  {visibleRoles.map((role) => {
                    const isSelected = selectedRoles.includes(role);
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => handleToggleRole(role)}
                        className={cn(
                          "inline-flex items-center rounded-full px-3 sm:px-3.5 py-1.5 text-xs sm:text-[12.5px] font-medium transition-all cursor-pointer select-none active:scale-95",
                          isSelected
                            ? "bg-[#2546D5] text-white shadow-xs gap-1 border border-transparent"
                            : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                        )}
                      >
                        {isSelected && <Check className="size-3 stroke-[3]" />}
                        <span>{role}</span>
                      </button>
                    );
                  })}

                  {remainingRolesCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setRoleSearch("");
                        setIsRoleModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#2546D5]/40 bg-[#EEF2FF]/60 px-3 py-1.5 text-xs sm:text-[12.5px] font-semibold text-[#2546D5] hover:border-[#2546D5] hover:bg-[#EEF2FF] active:scale-95 cursor-pointer"
                    >
                      <Plus className="size-3" />
                      <span>{remainingRolesCount} more</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {selectedRoles.includes("Other") && (
              <div className="mt-2.5 pt-0.5 shrink-0 animate-in fade-in-50 duration-150">
                <input
                  type="text"
                  placeholder="Enter your target tech role..."
                  value={customRole}
                  onChange={(e) => setCustomRole(e.target.value)}
                  autoFocus
                  className="w-full h-9 sm:h-9.5 rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-[#2546D5] focus:outline-hidden focus:ring-1 focus:ring-[#2546D5]/20"
                />
              </div>
            )}
          </div>

          {/* Action Area: Back and Continue Buttons */}
          <div className="shrink-0 flex items-center gap-2.5 pt-0.5">
            <button
              type="button"
              onClick={handleBack}
              className="flex h-11 sm:h-12 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-600 transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-98 cursor-pointer shrink-0 shadow-2xs"
            >
              <ChevronLeft className="size-4.5 stroke-[2.5]" />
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
              className="group flex flex-1 h-11 sm:h-12 items-center justify-center gap-2 rounded-xl bg-[#2546D5] px-6 text-sm sm:text-[15px] font-semibold text-white shadow-[0_4px_14px_-2px_rgba(37,70,213,0.38)] transition-all duration-200 hover:bg-[#1E3ABF] active:scale-[0.99] cursor-pointer disabled:opacity-60"
            >
              {isSaving ? (
                <Loader2 className="size-4 animate-spin text-white" />
              ) : (
                <>
                  <span>Continue</span>
                  <FluidArrowRight
                    size={20}
                    strokeWidth={2.5}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                </>
              )}
            </button>
          </div>
        </div>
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
