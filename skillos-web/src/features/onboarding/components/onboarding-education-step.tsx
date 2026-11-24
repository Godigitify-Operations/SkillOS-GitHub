"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  Building2,
  Check,
  GraduationCap,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { FluidArrowRight } from "@/utils/fluid_arrow";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import type { EducationStage } from "../schemas/onboarding";
import {
  useCoursesForStage,
  useInstitutions,
  useOnboardingOptions,
  useOnboardingProfile,
  useSaveOnboardingStepMutation,
} from "../data/queries";

export function OnboardingEducationStep() {
  const router = useRouter();
  const {
    data: optionsData,
    isLoading: isOptionsLoading,
    isError: isOptionsError,
    refetch: refetchOptions,
  } = useOnboardingOptions();
  const {
    data: existingProfile,
    isLoading: isProfileLoading,
    isError: isProfileError,
    refetch: refetchProfile,
  } = useOnboardingProfile();
  const saveStepMutation = useSaveOnboardingStepMutation();

  // State: Stage (unselected by default for new users)
  const [selectedStage, setSelectedStage] = useState<string>("");
  const [customStage, setCustomStage] = useState<string>("");
  const [isCustomStage, setIsCustomStage] = useState(false);

  // State: University / Institution (Optional)
  const [institution, setInstitution] = useState<string>("");
  const [customInstitution, setCustomInstitution] = useState<string>("");
  const [isCustomInstitution, setIsCustomInstitution] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // State: Course (unselected by default for new users)
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [customCourse, setCustomCourse] = useState<string>("");
  const [isCustomCourse, setIsCustomCourse] = useState(false);

  // Dynamic stages from backend options - memoized so reference remains stable across renders
  const availableStages = useMemo(() => {
    return (optionsData?.educationStages || []).filter(
      (s) => s.toLowerCase() !== "other"
    );
  }, [optionsData?.educationStages]);

  // Dynamic courses query when stage changes
  const { data: dynamicCourses, isLoading: isCoursesLoading } = useCoursesForStage(selectedStage);

  // Institution search state & debouncing via shared hook (min 2 chars to avoid full scans)
  const debouncedInstitution = useDebouncedValue(institution.trim(), 250);

  const { data: backendInstitutions, isLoading: isInstitutionsLoading } = useInstitutions(
    debouncedInstitution.length >= 2 ? debouncedInstitution : undefined
  );

  // Submitting
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Compute available courses from API
  const currentCourses = useMemo(() => {
    const stage = selectedStage || existingProfile?.stage || "";
    return dynamicCourses && dynamicCourses.length > 0
      ? dynamicCourses
      : (stage ? optionsData?.coursesByStage?.[stage] : undefined) || [];
  }, [dynamicCourses, optionsData?.coursesByStage, selectedStage, existingProfile?.stage]);

  // Filter out duplicate 'other' from course options
  const displayedCourses = useMemo(() => {
    return currentCourses.filter((c) => c.toLowerCase() !== "other");
  }, [currentCourses]);

  // Prepopulate from the existing profile whenever it (or the options it is checked against) changes.
  // Done during render rather than in an effect, avoiding cascading renders and react-hooks/set-state-in-effect error.
  const [prefilledFrom, setPrefilledFrom] = useState<{
    profile: typeof existingProfile;
    options: typeof optionsData;
  }>({
    profile: undefined,
    options: undefined,
  });

  if (
    existingProfile &&
    optionsData &&
    !isOptionsLoading &&
    (prefilledFrom.profile !== existingProfile || prefilledFrom.options !== optionsData)
  ) {
    setPrefilledFrom({ profile: existingProfile, options: optionsData });

    if (existingProfile.stage) {
      if (existingProfile.stage === "Other") {
        setSelectedStage("Other");
        setCustomStage(existingProfile.customStage || "");
        setIsCustomStage(true);
      } else if (availableStages.length === 0 || availableStages.includes(existingProfile.stage)) {
        setSelectedStage(existingProfile.stage);
        setIsCustomStage(false);
        setCustomStage("");
      } else {
        setSelectedStage("Other");
        setCustomStage(existingProfile.customStage || existingProfile.stage);
        setIsCustomStage(true);
      }
    }
    if (existingProfile.institution) {
      setInstitution(existingProfile.institution);
    }
    if (existingProfile.course) {
      if (displayedCourses.length > 0 && !displayedCourses.includes(existingProfile.course)) {
        setIsCustomCourse(true);
        setCustomCourse(existingProfile.course);
        setSelectedCourse("");
      } else {
        setSelectedCourse(existingProfile.course);
      }
    }
  }

  // Close university dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Active selected course derivation
  const activeCourse = isCustomCourse
    ? ""
    : displayedCourses.includes(selectedCourse)
      ? selectedCourse
      : "";

  // Dynamic Popular Institutions from backend options
  const popularInstitutions = (optionsData?.topInstitutions || [])
    .filter((u) => u.toLowerCase() !== "other")
    .slice(0, 7);

  // Filtered/live searched universities for autocomplete dropdown
  const searchInputLower = institution.trim().toLowerCase();

  const backendMatches = (backendInstitutions || [])
    .filter((u) => u.toLowerCase() !== "other")
    .filter((u) => u.toLowerCase().includes(searchInputLower));

  const localMatches = (optionsData?.topInstitutions || [])
    .filter((u) => u.toLowerCase() !== "other")
    .filter((u) => u.toLowerCase().includes(searchInputLower));

  const combinedInstitutions = Array.from(new Set([...backendMatches, ...localMatches]));

  // Sort so institutions whose short name or full name begins with query rank first
  const filteredUniversities = combinedInstitutions.sort((a, b) => {
    if (!searchInputLower) return 0;
    const aShort = a.includes(" (") ? a.split(" (")[0].toLowerCase() : a.toLowerCase();
    const bShort = b.includes(" (") ? b.split(" (")[0].toLowerCase() : b.toLowerCase();
    const aFull = a.toLowerCase();
    const bFull = b.toLowerCase();

    const aStarts = aShort.startsWith(searchInputLower) || aFull.startsWith(searchInputLower);
    const bStarts = bShort.startsWith(searchInputLower) || bFull.startsWith(searchInputLower);

    if (aStarts && !bStarts) return -1;
    if (!aStarts && bStarts) return 1;
    return a.localeCompare(b);
  });

  // Handle stage change
  const handleSelectStage = (stage: string) => {
    setSelectedStage(stage);
    setIsCustomStage(false);
    setIsCustomCourse(false);
    setSelectedCourse("");
  };

  // Handle course change
  const handleSelectCourse = (course: string) => {
    setSelectedCourse(course);
    setIsCustomCourse(false);
  };

  // Submit Step 1 -> Navigate to Step 2 (Skills)
  const handleSubmit = async () => {
    if (isCustomStage && !customStage.trim()) {
      toast.error("Please enter your custom education stage.");
      return;
    }
    const stageFinal = isCustomStage ? "Other" : selectedStage;
    const customStageFinal = isCustomStage ? customStage.trim() : undefined;

    const isCustomCourseChosen = isCustomCourse || selectedCourse.toLowerCase() === "other";
    if (isCustomCourseChosen && !customCourse.trim()) {
      toast.error("Please enter your course name.");
      return;
    }
    const courseFinal = isCustomCourseChosen ? customCourse.trim() : activeCourse;

    const isOtherChosen = isCustomInstitution || institution.trim().toLowerCase() === "other";
    if (isOtherChosen && !customInstitution.trim()) {
      toast.error("Please enter your institution name.");
      return;
    }
    const institutionFinal = isOtherChosen ? customInstitution.trim() : institution.trim();

    if (!stageFinal) {
      toast.error("Please select your current education or career stage.");
      return;
    }
    if (!courseFinal) {
      toast.error("Please select or specify your course name.");
      return;
    }

    try {
      setIsSubmitting(true);
      await saveStepMutation.mutateAsync({
        stage: stageFinal as EducationStage,
        customStage: customStageFinal,
        institution: institutionFinal || undefined,
        course: courseFinal,
        isComplete: false,
      });

      toast.success("Education details saved!");
      router.push("/onboarding?step=skills");
    } catch (error) {
      console.error("Failed to save education details:", error);
      toast.error("Failed to save details. Please check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const stageFinal = isCustomStage ? (customStage.trim() ? "Other" : "") : selectedStage;
  const isCustomCourseChosen = isCustomCourse || selectedCourse.toLowerCase() === "other";
  const courseFinal = isCustomCourseChosen ? customCourse.trim() : activeCourse;
  const isOtherInstitutionChosen = isCustomInstitution || institution.trim().toLowerCase() === "other";

  const isContinueDisabled =
    isSubmitting ||
    !stageFinal ||
    !courseFinal ||
    (isOtherInstitutionChosen && !customInstitution.trim()) ||
    isOptionsLoading ||
    isProfileLoading ||
    isOptionsError ||
    isProfileError;

  return (
    <div className="w-full max-w-[1360px] xl:max-w-[1440px] 2xl:max-w-[1520px] mx-auto py-2 sm:py-3 px-4 sm:px-6 lg:px-8">
      {/* 3-Column Layout: Column 1 = Image, Column 2 = Education & Course, Column 3 = Institution & Continue */}
      <div className="grid grid-cols-1 lg:grid-cols-[330px_1fr_1fr] xl:grid-cols-[360px_1fr_1fr] 2xl:grid-cols-[380px_1fr_1fr] gap-4 xl:gap-5 items-stretch min-w-0 min-h-0 lg:h-[500px] xl:h-[535px] 2xl:h-[565px] lg:max-h-[calc(100vh-140px)]">
        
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
        {/* Column 2: Current Education / Career Stage & Course Name */}
        {/* ======================================================== */}
        <div className="flex flex-col gap-3 xl:gap-3.5 justify-between min-w-0 min-h-0 h-full">
          {(isOptionsError || isProfileError) && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 flex items-center justify-between text-xs text-red-700 shrink-0">
              <div className="flex items-center gap-2">
                <AlertCircle className="size-4 shrink-0 text-red-600" />
                <span>Failed to load profile data or options.</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (isOptionsError) refetchOptions();
                  if (isProfileError) refetchProfile();
                }}
                className="inline-flex items-center gap-1 font-semibold text-red-800 hover:underline cursor-pointer ml-2"
              >
                <RefreshCw className="size-3" /> Retry
              </button>
            </div>
          )}
          
          {/* Card 1: Current Education / Career Stage */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 xl:p-4 shadow-xs transition-all hover:shadow-sm shrink-0">
            <div className="flex items-center gap-2 mb-2">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-primary">
                <GraduationCap className="size-4.5 stroke-[2.2]" />
              </div>
              <h3 className="text-[13.5px] sm:text-[14.5px] font-semibold text-slate-800">
                Current Education / Career Stage
              </h3>
            </div>

            <div className="flex flex-wrap gap-2">
              {availableStages.map((stage) => {
                const isSelected = selectedStage === stage && !isCustomStage;
                return (
                  <button
                    key={stage}
                    type="button"
                    onClick={() => handleSelectStage(stage)}
                    className={cn(
                      "inline-flex items-center rounded-full px-3.5 py-2 text-xs sm:text-[13px] font-medium transition-all cursor-pointer select-none active:scale-95",
                      isSelected
                        ? "bg-primary text-primary-foreground shadow-xs gap-1 border border-transparent"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    )}
                  >
                    {isSelected && <Check className="size-3.5 stroke-[3]" />}
                    <span>{stage}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setIsCustomStage(true);
                  setSelectedStage("Other");
                }}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs sm:text-[13px] font-medium transition-all cursor-pointer select-none active:scale-95",
                  isCustomStage
                    ? "bg-primary text-primary-foreground shadow-xs border border-transparent"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-primary hover:text-primary"
                )}
              >
                {isCustomStage ? (
                  <Check className="size-3.5 stroke-[3]" />
                ) : (
                  <Plus className="size-3.5 stroke-[2.5]" />
                )}
                <span>Other</span>
              </button>
            </div>

            {isCustomStage && (
              <div className="mt-3">
                <input
                  type="text"
                  value={customStage}
                  onChange={(e) => setCustomStage(e.target.value)}
                  placeholder="Enter your custom education stage..."
                  className="w-full h-10 sm:h-10.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs sm:text-[13.5px] text-slate-800 placeholder:text-slate-400 focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary/20"
                />
              </div>
            )}
          </div>

          {/* Card 2: Course Name */}
          <div className="flex-1 min-h-0 rounded-2xl border border-slate-200/90 bg-white p-3.5 xl:p-4 shadow-xs transition-all hover:shadow-sm flex flex-col justify-between overflow-hidden">
            <div className="flex-1 min-h-0 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-2 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-primary">
                    <BookOpen className="size-4.5 stroke-[2.2]" />
                  </div>
                  <h3 className="text-[13.5px] sm:text-[14.5px] font-semibold text-slate-800">
                    Course Name
                  </h3>
                </div>
                {isCoursesLoading && (
                  <div className="flex items-center gap-1 text-[11px] font-medium text-blue-600 animate-pulse">
                    <Loader2 className="size-3 animate-spin" />
                    <span>Loading...</span>
                  </div>
                )}
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin flex flex-wrap content-start gap-2 pr-1">
                {!selectedStage && !isCustomStage ? (
                  <div className="h-full w-full flex flex-col items-center justify-center text-center p-4">
                    <p className="text-xs sm:text-[13px] text-slate-500">
                      Please select your education or career stage above to view available courses.
                    </p>
                  </div>
                ) : (
                  <>
                    {displayedCourses.map((course) => {
                      const isSelected = activeCourse === course && !isCustomCourse;
                      return (
                        <button
                          key={course}
                          type="button"
                          onClick={() => handleSelectCourse(course)}
                          className={cn(
                            "inline-flex items-center rounded-full px-3 sm:px-3.5 py-1.5 text-xs sm:text-[13px] font-medium transition-all cursor-pointer select-none active:scale-95",
                            isSelected
                              ? "bg-primary text-primary-foreground shadow-xs gap-1 border border-transparent"
                              : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                          )}
                        >
                          {isSelected && <Check className="size-3 stroke-[3]" />}
                          <span>{course}</span>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomCourse(true);
                        setSelectedCourse("");
                      }}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-3 sm:px-3.5 py-1.5 text-xs sm:text-[13px] font-medium transition-all cursor-pointer select-none active:scale-95",
                        isCustomCourse
                          ? "bg-primary text-primary-foreground shadow-xs border border-transparent"
                          : "border border-slate-200 bg-white text-slate-600 hover:border-primary hover:text-primary"
                      )}
                    >
                      <Plus className="size-3.5 stroke-[2.5]" />
                      <span>Other</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {isCustomCourse && (
              <div className="mt-3 pt-0.5 shrink-0">
                <input
                  type="text"
                  value={customCourse}
                  onChange={(e) => setCustomCourse(e.target.value)}
                  placeholder="Enter your course name..."
                  autoFocus
                  className="w-full h-10 sm:h-10.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs sm:text-[13.5px] text-slate-800 placeholder:text-slate-400 focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary/20"
                />
              </div>
            )}
          </div>
        </div>

        {/* ======================================================== */}
        {/* Column 3: University / Institution & Continue Button     */}
        {/* ======================================================== */}
        <div className="flex flex-col gap-3 xl:gap-3.5 justify-between min-w-0 min-h-0 h-full">
          
          {/* Card 3: Institution (Optional) */}
          <div className="flex-1 min-h-0 rounded-2xl border border-slate-200/90 bg-white p-3.5 xl:p-4 shadow-xs transition-all hover:shadow-sm flex flex-col justify-between overflow-hidden">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-primary">
                    <Building2 className="size-4.5 stroke-[2.2]" />
                  </div>
                  <h3 className="text-[13.5px] sm:text-[14.5px] font-semibold text-slate-800">
                    University / Institution{" "}
                    <span className="text-slate-400 font-normal text-xs">(Optional)</span>
                  </h3>
                </div>
                {(institution || isCustomInstitution) && (
                  <button
                    type="button"
                    onClick={() => {
                      setInstitution("");
                      setCustomInstitution("");
                      setIsCustomInstitution(false);
                      setIsDropdownOpen(false);
                    }}
                    className="text-xs text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <p className="text-xs sm:text-[12.5px] text-slate-500 mb-3">
                Search across 10,000+ colleges or enter your own.
              </p>

              {/* Search Input with Popover Dropdown on typing */}
              <div ref={dropdownRef} className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4.5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={institution}
                  onChange={(e) => {
                    const val = e.target.value;
                    setInstitution(val);
                    if (val.trim().toLowerCase() === "other") {
                      setIsCustomInstitution(true);
                    }
                    setIsDropdownOpen(val.trim().length > 0);
                  }}
                  onFocus={() => {
                    if (institution.trim().length > 0) {
                      setIsDropdownOpen(true);
                    }
                  }}
                  placeholder="Search college or university..."
                  className="w-full h-10.5 sm:h-11 rounded-xl border border-slate-200 bg-white pl-10 pr-9 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary/20 transition-all"
                />
                {(institution || isCustomInstitution) && (
                  <button
                    type="button"
                    onClick={() => {
                      setInstitution("");
                      setCustomInstitution("");
                      setIsCustomInstitution(false);
                      setIsDropdownOpen(false);
                    }}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="size-4" />
                  </button>
                )}

                {/* Autocomplete Dropdown - ONLY appears as typing starts */}
                {isDropdownOpen && institution.trim().length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-50 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xl scrollbar-thin animate-in fade-in zoom-in-95 duration-150">
                    {isInstitutionsLoading ? (
                      <div className="p-3.5 flex items-center justify-center gap-2 text-xs text-slate-500">
                        <Loader2 className="size-3.5 animate-spin text-primary" />
                        <span>Searching institutions...</span>
                      </div>
                    ) : filteredUniversities.length > 0 ? (
                      <>
                        <div className="px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                          Matching Institutions
                        </div>
                        {filteredUniversities.slice(0, 8).map((uni) => (
                          <button
                            key={uni}
                            type="button"
                            onClick={() => {
                              if (uni.toLowerCase() === "other") {
                                setIsCustomInstitution(true);
                                setInstitution("Other");
                              } else {
                                setInstitution(uni);
                                setIsCustomInstitution(false);
                                setCustomInstitution("");
                              }
                              setIsDropdownOpen(false);
                            }}
                            className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs sm:text-[13px] text-slate-700 hover:bg-brand-tint hover:text-primary transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5 truncate">
                              <Building2 className="size-4 text-slate-400 shrink-0" />
                              <span className="truncate">{uni}</span>
                            </div>
                            {institution.trim().toLowerCase() === uni.toLowerCase() && (
                              <Check className="size-3.5 text-primary shrink-0 stroke-[3]" />
                            )}
                          </button>
                        ))}
                      </>
                    ) : (
                      <div className="p-3 text-center text-xs text-slate-500">
                        No matches found.
                      </div>
                    )}

                    {/* Quick Manual Entry Option inside Dropdown */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomInstitution(true);
                        setCustomInstitution(institution.trim().toLowerCase() === "other" ? "" : institution);
                        setInstitution("Other");
                        setIsDropdownOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs sm:text-[12.5px] text-primary hover:bg-brand-tint font-medium transition-colors cursor-pointer border-t border-slate-100 mt-1"
                    >
                      <Plus className="size-3.5 stroke-[2.5]" />
                      <span>Enter college name manually</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Quick Select Popular Tags when not typing */}
              {!isDropdownOpen && (
                <div className="mt-3">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Popular Institutions
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {popularInstitutions
                      .filter((uni) => uni.toLowerCase() !== "other")
                      .map((uni) => {
                        const cleanLabel = uni.includes(" (") ? uni.split(" (")[0] : uni;
                        const isSelected =
                          !isCustomInstitution &&
                          institution.trim().toLowerCase() !== "other" &&
                          (institution.trim().toLowerCase() === uni.toLowerCase() ||
                            institution.trim().toLowerCase() === cleanLabel.toLowerCase());
                        return (
                          <button
                            key={uni}
                            type="button"
                            onClick={() => {
                              setInstitution(uni);
                              setIsCustomInstitution(false);
                              setCustomInstitution("");
                              setIsDropdownOpen(false);
                            }}
                            className={cn(
                              "inline-flex items-center rounded-lg px-3 py-1.5 text-xs sm:text-[12.5px] transition-all cursor-pointer",
                              isSelected
                                ? "bg-primary text-primary-foreground font-medium shadow-2xs"
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
                            )}
                          >
                            {isSelected && <Check className="size-3 mr-1 stroke-[3]" />}
                            {cleanLabel}
                          </button>
                        );
                      })}

                    {/* + Other button for Institution */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomInstitution(true);
                        setInstitution("Other");
                        setIsDropdownOpen(false);
                      }}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs sm:text-[12.5px] font-medium transition-all cursor-pointer",
                        isCustomInstitution || institution.trim().toLowerCase() === "other"
                          ? "bg-primary text-primary-foreground shadow-2xs border border-transparent"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900 border border-transparent"
                      )}
                    >
                      {(isCustomInstitution || institution.trim().toLowerCase() === "other") ? (
                        <Check className="size-3 stroke-[3]" />
                      ) : (
                        <Plus className="size-3.5 stroke-[2.5]" />
                      )}
                      <span>Other</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Text box to manually write the college/university name when "Other" is chosen */}
              {(isCustomInstitution || institution.trim().toLowerCase() === "other") && (
                <div className="mt-3 pt-0.5 shrink-0 animate-in fade-in-50 duration-150">
                  <label className="block text-[11.5px] font-semibold text-slate-700 mb-1.5">
                    Specify your College / University Name
                  </label>
                  <input
                    type="text"
                    value={customInstitution}
                    onChange={(e) => setCustomInstitution(e.target.value)}
                    placeholder="Enter your college or university name..."
                    autoFocus
                    className="w-full h-10 sm:h-10.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs sm:text-[13.5px] text-slate-800 placeholder:text-slate-400 focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary/20 shadow-xs transition-all"
                  />
                </div>
              )}
            </div>

            {/* Why add your institution? info banner */}
            <div className="mt-auto pt-3 shrink-0">
              <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3">
                <div className="flex items-start gap-2.5">
                  <Sparkles className="size-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-semibold text-slate-800">Why add your institution?</h4>
                    <p className="text-[11.5px] text-slate-600 leading-relaxed mt-0.5">
                      Adding your college connects you with peers from your college and tailors assignments to your syllabus. You can also skip this and add it later.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Action Area: Continue Button */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isContinueDisabled}
              className="group flex w-full h-11 sm:h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm sm:text-[15px] font-semibold text-primary-foreground shadow-md transition-all duration-200 hover:bg-primary/90 active:scale-[0.99] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <Loader2 className="size-4 animate-spin" />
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
