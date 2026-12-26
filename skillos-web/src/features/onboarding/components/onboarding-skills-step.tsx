"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookMarked,
  Check,
  ChevronDown,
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { skillsAndRoleSchema } from "../schemas/onboarding";
import {
  useOnboardingOptions,
  useOnboardingProfile,
  useSaveOnboardingStepMutation,
} from "../data/queries";

interface OnboardingSkillsStepProps {
  onContinue?: (data: {
    preferredLanguage: string;
    targetRole: string;
    targetRoles?: string[];
    skills?: string[];
  }) => void;
  onBack?: () => void;
}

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
  const {
    data: opts,
    isLoading,
    isError: isOptsError,
    refetch,
    isFetching,
  } = useOnboardingOptions();
  const { data: profile } = useOnboardingProfile();
  const saveStepMutation = useSaveOnboardingStepMutation();

  const [selectedLanguage, setSelectedLanguage] = useState<string>("English (Professional)");
  const [customLanguage, setCustomLanguage] = useState<string>("");

  // Current Skills states
  const [customSkills, setCustomSkills] = useState<string[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [isAddingSkill, setIsAddingSkill] = useState(false);
  const [newSkillInput, setNewSkillInput] = useState("");

  // Target Roles states (multi-select)
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [customRole, setCustomRole] = useState<string>("");
  const [isAddingCustomRole, setIsAddingCustomRole] = useState(false);

  // Role Search Dropdown state
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const [roleSearch, setRoleSearch] = useState("");
  const roleDropdownRef = useRef<HTMLDivElement>(null);

  const [isSaving, setIsSaving] = useState(false);

  // Close dropdown / inline inputs on Escape or outside click
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsRoleDropdownOpen(false);
        setIsAddingSkill(false);
        setIsAddingCustomRole(false);
      }
    };
    const handleClickOutside = (event: MouseEvent) => {
      if (roleDropdownRef.current && !roleDropdownRef.current.contains(event.target as Node)) {
        setIsRoleDropdownOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Prepopulate from the existing profile whenever it (or the options it is checked against) changes.
  // Done during render rather than in an effect, so the prefilled form is the first one painted
  // instead of a second render after an empty one.
  const [prefilledFrom, setPrefilledFrom] = useState<{ profile: typeof profile; opts: typeof opts }>({
    profile: undefined,
    opts: undefined,
  });
  const [hasUserEdited, setHasUserEdited] = useState(false);
  if (profile && opts && !hasUserEdited && (prefilledFrom.profile !== profile || prefilledFrom.opts !== opts)) {
    setPrefilledFrom({ profile, opts });

    if (profile.language) {
      if (opts.learningLanguages && !opts.learningLanguages.includes(profile.language)) {
        setSelectedLanguage("Other");
        setCustomLanguage(profile.language);
      } else {
        setSelectedLanguage(profile.language);
      }
    }

    if (profile.skills && Array.isArray(profile.skills) && profile.skills.length > 0) {
      setSelectedSkills(profile.skills);
    }

    if (profile.targetRoles && Array.isArray(profile.targetRoles) && profile.targetRoles.length > 0) {
      setSelectedRoles(profile.targetRoles);
    } else if (profile.targetRole) {
      const splitRoles = profile.targetRole
        .split(",")
        .map((r) => r.trim())
        .filter(Boolean);
      if (splitRoles.length > 0) {
        setSelectedRoles(splitRoles);
      }
    }
  }

  // Derived lists directly from API options
  const learningLanguages = opts?.learningLanguages || [];
  const skillsList = Array.from(
    new Set([...(opts?.skills || []), ...customSkills, ...selectedSkills])
  );
  const availableRoles = opts?.targetRoles || [];
  const rolesError =
    isOptsError || (!isLoading && availableRoles.length === 0)
      ? "Unable to load target roles. Please check your connection or try again."
      : null;

  const handleLanguageClick = (lang: string) => {
    setHasUserEdited(true);
    setSelectedLanguage(lang);
    if (lang !== "Other") setCustomLanguage("");

    if (!lang.startsWith("English")) {
      toast.info("Language availability will be available soon");
    }
  };

  const MAX_SKILLS = 20;
  const MAX_TARGET_ROLES = 10;

  const handleToggleSkill = (skill: string) => {
    setHasUserEdited(true);
    if (selectedSkills.includes(skill)) {
      setSelectedSkills((prev) => prev.filter((s) => s !== skill));
      return;
    }
    if (selectedSkills.length >= MAX_SKILLS) {
      toast.error(`You can select up to ${MAX_SKILLS} skills`);
      return;
    }
    setSelectedSkills((prev) => [...prev, skill]);
  };

  const handleAddSkill = () => {
    const trimmed = newSkillInput.trim();
    if (!trimmed) {
      setIsAddingSkill(false);
      return;
    }
    if (!selectedSkills.includes(trimmed) && selectedSkills.length >= MAX_SKILLS) {
      toast.error(`You can select up to ${MAX_SKILLS} skills`);
      return;
    }
    setHasUserEdited(true);
    if (!customSkills.includes(trimmed)) {
      setCustomSkills((prev) => [...prev, trimmed]);
    }
    if (!selectedSkills.includes(trimmed)) {
      setSelectedSkills((prev) => [...prev, trimmed]);
    }
    setNewSkillInput("");
    setIsAddingSkill(false);
  };

  const handleToggleRole = (role: string) => {
    setHasUserEdited(true);
    if (selectedRoles.includes(role)) {
      setSelectedRoles((prev) => prev.filter((r) => r !== role));
      return;
    }
    const activeCount = selectedRoles.filter((r) => r !== "Other").length;
    if (role !== "Other" && activeCount >= MAX_TARGET_ROLES) {
      toast.error(`You can select up to ${MAX_TARGET_ROLES} target roles`);
      return;
    }
    setSelectedRoles((prev) => [...prev, role]);
  };

  const handleContinue = async () => {
    const finalLanguage = selectedLanguage === "Other" ? customLanguage.trim() : selectedLanguage;

    const pendingSkill = isAddingSkill ? newSkillInput.trim() : "";
    const finalSkills = pendingSkill && !selectedSkills.includes(pendingSkill)
      ? [...selectedSkills, pendingSkill]
      : selectedSkills;
    if (finalSkills.length > MAX_SKILLS) {
      toast.error(`You can select up to ${MAX_SKILLS} skills`);
      return;
    }

    // Resolve selected roles, including any pending customRole typed without pressing Enter
    const pendingCustomRole = isAddingCustomRole ? customRole.trim() : "";
    const resolvedRoles = [
      ...selectedRoles
        .map((r) => (r === "Other" ? customRole.trim() : r))
        .filter((r) => r.length > 0),
      ...(pendingCustomRole ? [pendingCustomRole] : []),
    ];

    const uniqueRoles = Array.from(new Set(resolvedRoles));

    if (uniqueRoles.length === 0) {
      toast.error("Please select at least one target tech role");
      return;
    }
    if (uniqueRoles.length > MAX_TARGET_ROLES) {
      toast.error(`You can select up to ${MAX_TARGET_ROLES} target roles`);
      return;
    }

    const primaryRole = uniqueRoles[0];

    const validation = skillsAndRoleSchema.safeParse({
      language: finalLanguage,
      targetRole: primaryRole,
      targetRoles: uniqueRoles,
      skills: finalSkills,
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
        targetRole: primaryRole,
        targetRoles: uniqueRoles,
        skills: finalSkills,
      });

      toast.success("Learning preferences saved successfully!");

      if (onContinue) {
        onContinue({
          preferredLanguage: finalLanguage,
          targetRole: primaryRole,
          targetRoles: uniqueRoles,
          skills: finalSkills,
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

  const standardRoles = availableRoles.filter((r) => r.toLowerCase() !== "other");
  const suggestedRoles = standardRoles
    .filter((r) => !selectedRoles.includes(r))
    .slice(0, 4);
  const activeSelectedRoles = selectedRoles.filter((r) => r !== "Other");
  const filteredRoles = standardRoles.filter((r) =>
    r.toLowerCase().includes(roleSearch.trim().toLowerCase()),
  );

  const handleSaveCustomRole = () => {
    const trimmed = customRole.trim();
    if (!trimmed) {
      toast.error("Please enter a custom role name");
      return;
    }
    const alreadyExists = selectedRoles.some((r) => r.toLowerCase() === trimmed.toLowerCase());
    const activeCount = selectedRoles.filter((r) => r !== "Other").length;
    if (!alreadyExists && activeCount >= MAX_TARGET_ROLES) {
      toast.error(`You can select up to ${MAX_TARGET_ROLES} target roles`);
      return;
    }
    setHasUserEdited(true);
    setSelectedRoles((prev) =>
      prev.some((r) => r.toLowerCase() === trimmed.toLowerCase())
        ? prev.filter((r) => r !== "Other")
        : [...prev.filter((r) => r !== "Other"), trimmed],
    );
    setCustomRole("");
    setIsAddingCustomRole(false);
    setIsRoleDropdownOpen(false);
  };

  return (
    <div className="w-full max-w-[1040px] xl:max-w-[1120px] 2xl:max-w-[1180px] mx-auto py-1 sm:py-3 px-1 sm:px-6 lg:px-8">
      {/* 2-Column Layout: Column 1 = Image (Desktop), Column 2 = Language, Skills, Role, Action */}
      <div className="grid grid-cols-1 lg:grid-cols-[310px_1fr] xl:grid-cols-[360px_1fr] 2xl:grid-cols-[380px_1fr] gap-3.5 sm:gap-4 xl:gap-5 items-stretch min-w-0 lg:min-h-[500px] xl:min-h-[535px] 2xl:min-h-[565px]">

        {/* ======================================================== */}
        {/* Column 1: Onboarding.svg Hero Illustration (Desktop)     */}
        {/* ======================================================== */}
        <div className="hidden lg:flex w-full h-full items-center justify-center min-w-0 min-h-0">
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
        <div className="flex flex-col gap-2.5 xl:gap-3 justify-between min-w-0 lg:min-h-0 lg:h-full">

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
              {isLoading && learningLanguages.length === 0 ? (
                [1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-8 w-24 rounded-full bg-slate-100 animate-pulse" />
                ))
              ) : (
                learningLanguages.map((lang) => {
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
                })
              )}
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
              {isLoading && skillsList.length === 0 ? (
                [1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <div key={i} className="h-8 w-24 rounded-full bg-slate-100 animate-pulse" />
                ))
              ) : (
                skillsList.map((skill) => {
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
                })
              )}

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
          <div className="lg:flex-1 lg:min-h-0 rounded-2xl border border-slate-200/90 bg-white p-3 xl:p-3.5 shadow-xs transition-all hover:shadow-sm flex flex-col justify-between">
            <div className="flex flex-col">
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
                <div className="h-10 w-full rounded-xl bg-slate-100 animate-pulse" />
              ) : rolesError && availableRoles.length === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200/90 bg-rose-50/70 p-2.5 text-xs text-rose-800">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="size-4 shrink-0 text-rose-600" />
                    <span>{rolesError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => refetch()}
                    disabled={isFetching}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
                  >
                    <RefreshCw className={cn("size-3", isFetching && "animate-spin")} />
                    <span>{isFetching ? "Retrying..." : "Retry"}</span>
                  </button>
                </div>
              ) : (
                <>
                  {/* Searchable Target Role Multi-Select Input with Chips */}
                  <div ref={roleDropdownRef} className="relative">
                    <div
                      onClick={() => setIsRoleDropdownOpen(true)}
                      className="flex min-h-10 max-h-20 overflow-y-auto scrollbar-thin w-full flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white pl-9 pr-9 py-1.5 transition-all focus-within:border-[#2546D5] focus-within:ring-1 focus-within:ring-[#2546D5]/20 cursor-text"
                    >
                      <Search className="absolute left-3 top-3 size-4 text-slate-400 pointer-events-none" />
                      <TooltipProvider>
                        {activeSelectedRoles.map((role) => (
                          <Tooltip key={role}>
                            <TooltipTrigger
                              render={
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#2546D5] px-2.5 sm:px-3 py-1 text-xs font-medium text-white shadow-2xs max-w-full">
                                  <span className="max-w-[140px] sm:max-w-[180px] truncate">{role}</span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleToggleRole(role);
                                    }}
                                    aria-label={`Remove ${role}`}
                                    className="rounded-full p-0.5 text-white/80 hover:bg-white/20 hover:text-white cursor-pointer"
                                  >
                                    <X className="size-3 stroke-[2.5]" />
                                  </button>
                                </span>
                              }
                            />
                            <TooltipContent>{role}</TooltipContent>
                          </Tooltip>
                        ))}
                      </TooltipProvider>
                      <input
                        type="text"
                        value={roleSearch}
                        onFocus={() => setIsRoleDropdownOpen(true)}
                        onChange={(e) => {
                          setRoleSearch(e.target.value);
                          setIsRoleDropdownOpen(true);
                        }}
                        placeholder={
                          activeSelectedRoles.length === 0
                            ? "Search target role..."
                            : "Add another role..."
                        }
                        className="min-w-[120px] flex-1 bg-transparent text-xs sm:text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsRoleDropdownOpen((open) => !open);
                        }}
                        aria-label="Toggle target role dropdown"
                        className="absolute right-3 top-3 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <ChevronDown className={cn("size-4 transition-transform", isRoleDropdownOpen && "rotate-180")} />
                      </button>
                    </div>

                    {isRoleDropdownOpen && (
                      <div className="absolute left-0 right-0 top-full mt-1.5 z-50 max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xl scrollbar-thin animate-in fade-in zoom-in-95 duration-150">
                        {filteredRoles.length > 0 ? (
                          <>
                            <div className="px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                              Matching Roles
                            </div>
                            {filteredRoles.map((role) => {
                              const isSelected = selectedRoles.includes(role);
                              return (
                                <button
                                  key={role}
                                  type="button"
                                  onClick={() => {
                                    handleToggleRole(role);
                                    setRoleSearch("");
                                  }}
                                  className={cn(
                                    "w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs sm:text-[13px] transition-colors cursor-pointer",
                                    isSelected
                                      ? "bg-blue-50 font-semibold text-[#2546D5]"
                                      : "text-slate-700 hover:bg-slate-50"
                                  )}
                                >
                                  <span className="truncate">{role}</span>
                                  {isSelected && <Check className="size-3.5 shrink-0 stroke-[2.5]" />}
                                </button>
                              );
                            })}
                          </>
                        ) : (
                          <div className="px-3 py-2.5 text-xs text-slate-500">
                            No matching roles found.
                          </div>
                        )}

                        <div className="my-1 border-t border-slate-100" />
                        <button
                          type="button"
                          onClick={() => {
                            setIsAddingCustomRole(true);
                            setIsRoleDropdownOpen(false);
                          }}
                          className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-left text-xs sm:text-[13px] font-medium text-[#2546D5] hover:bg-blue-50/70 transition-colors cursor-pointer"
                        >
                          <Plus className="size-3.5 stroke-[2.5]" />
                          <span>Other (Enter custom role)</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Suggested Role Pills (max 2 unselected, no Other pill) */}
                  {!isAddingCustomRole && suggestedRoles.length > 0 && (
                    <div className="mt-2">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                        Suggested Roles
                      </p>
                      <TooltipProvider>
                        <div className="flex flex-wrap gap-1.5">
                          {suggestedRoles.map((role) => (
                            <Tooltip key={role}>
                              <TooltipTrigger
                                render={
                                  <button
                                    type="button"
                                    onClick={() => handleToggleRole(role)}
                                    className="inline-flex max-w-full sm:max-w-[260px] items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-50 cursor-pointer select-none active:scale-95"
                                  >
                                    <span className="truncate">{role}</span>
                                  </button>
                                }
                              />
                              <TooltipContent>{role}</TooltipContent>
                            </Tooltip>
                          ))}
                        </div>
                      </TooltipProvider>
                    </div>
                  )}

                  {isAddingCustomRole && (
                    <div className="mt-2.5 pt-0.5 shrink-0 animate-in fade-in-50 duration-150">
                      <input
                        type="text"
                        placeholder="Type your target role and press Enter..."
                        value={customRole}
                        onChange={(e) => setCustomRole(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleSaveCustomRole();
                          }
                        }}
                        autoFocus
                        className="w-full h-9.5 rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-[#2546D5] focus:outline-hidden focus:ring-1 focus:ring-[#2546D5]/20"
                      />
                      <p className="mt-1 text-[11px] text-slate-400">
                        Press <kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[10px] text-slate-600">Enter</kbd> to save your custom role.
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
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
                isFetching ||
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

    </div>
  );
}
