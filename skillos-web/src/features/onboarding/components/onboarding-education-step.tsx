"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Building2,
  Check,
  ChevronDown,
  GraduationCap,
  Loader2,
  Plus,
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
  const { data: optionsData, isLoading: isOptionsLoading } = useOnboardingOptions();
  const { data: existingProfile } = useOnboardingProfile();
  const saveStepMutation = useSaveOnboardingStepMutation();

  // State: Stage
  const [selectedStage, setSelectedStage] = useState<string>("Undergraduate");
  const [customStage, setCustomStage] = useState<string>("");
  const [isCustomStage, setIsCustomStage] = useState(false);

  // State: University / Institution (Optional)
  const [institution, setInstitution] = useState<string>("");
  const [customInstitution, setCustomInstitution] = useState<string>("");
  const [isCustomInstitution, setIsCustomInstitution] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // State: Course
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [courseSearch, setCourseSearch] = useState<string>("");
  const [customCourse, setCustomCourse] = useState<string>("");
  const [savedCustomCourses, setSavedCustomCourses] = useState<string[]>([]);
  const [isCustomCourse, setIsCustomCourse] = useState(false);
  const [isCourseDropdownOpen, setIsCourseDropdownOpen] = useState(false);
  const courseDropdownRef = useRef<HTMLDivElement>(null);

  // Dynamic courses query when stage changes
  const { data: dynamicCourses, isLoading: isCoursesLoading } = useCoursesForStage(selectedStage);

  // Dynamic stages from backend options (memoized to prevent infinite effect triggers)
  const availableStages = useMemo(
    () => (optionsData?.educationStages || []).filter((s) => s.toLowerCase() !== "other"),
    [optionsData?.educationStages]
  );

  // Institution search state & debouncing via shared hook (min 2 chars to avoid full scans)
  const debouncedInstitution = useDebouncedValue(institution.trim(), 250);

  const { data: backendInstitutions, isLoading: isInstitutionsLoading } = useInstitutions(
    debouncedInstitution.length >= 2 ? debouncedInstitution : undefined
  );

  // Submitting
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Track whether we've prepopulated or user already edited to avoid overwriting user edits
  const isInitializedRef = useRef(false);
  const hasUserEditedRef = useRef(false);

  // Prepopulate from existing profile if available (runs only once on initial data load)
  useEffect(() => {
    if (!existingProfile || isInitializedRef.current || hasUserEditedRef.current) return;
    if (!optionsData?.educationStages && availableStages.length === 0) return;

    isInitializedRef.current = true;

    const timer = setTimeout(() => {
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
        setSelectedCourse(existingProfile.course);
        setCourseSearch(existingProfile.course);
        const profileStage = existingProfile.stage || "Undergraduate";
        const stageCourses = optionsData?.coursesByStage?.[profileStage] || [];
        if (!stageCourses.some((c) => c.toLowerCase() === existingProfile.course!.toLowerCase())) {
          setSavedCustomCourses((prev) =>
            prev.some((c) => c.toLowerCase() === existingProfile.course!.toLowerCase())
              ? prev
              : [existingProfile.course!, ...prev],
          );
        }
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [existingProfile, availableStages, optionsData]);

  // Close university and course dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
      if (courseDropdownRef.current && !courseDropdownRef.current.contains(event.target as Node)) {
        setIsCourseDropdownOpen(false);
        setCourseSearch(selectedCourse);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [selectedCourse]);

  // Compute available courses from API
  const currentCourses =
    dynamicCourses && dynamicCourses.length > 0
      ? dynamicCourses
      : optionsData?.coursesByStage?.[selectedStage] || [];

  // Filter out duplicate 'other' from course options and include any saved custom courses
  const displayedCourses = Array.from(
    new Set([
      ...currentCourses.filter((c) => c.toLowerCase() !== "other"),
      ...savedCustomCourses,
    ]),
  );

  const filteredCourses = displayedCourses.filter((c) =>
    c.toLowerCase().includes(courseSearch.trim().toLowerCase()),
  );

  // Active selected course derivation (never auto-selects a default course)
  const activeCourse = isCustomCourse ? "" : selectedCourse;

  const suggestedCourses = displayedCourses.slice(0, 5);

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
    hasUserEditedRef.current = true;
    setSelectedStage(stage);
    setIsCustomStage(false);
    setIsCustomCourse(false);
    setCustomStage("");
    setCustomCourse("");
    setSelectedCourse("");
    setCourseSearch("");
  };

  // Handle course change
  const handleSelectCourse = (course: string) => {
    hasUserEditedRef.current = true;
    setSelectedCourse(course);
    setCourseSearch(course);
    setIsCustomCourse(false);
    setIsCourseDropdownOpen(false);
  };

  const handleSaveCustomCourse = () => {
    const trimmed = customCourse.trim();
    if (!trimmed) {
      toast.error("Please enter your course name.");
      return;
    }
    hasUserEditedRef.current = true;
    setSavedCustomCourses((prev) =>
      prev.some((c) => c.toLowerCase() === trimmed.toLowerCase()) ? prev : [trimmed, ...prev],
    );
    setSelectedCourse(trimmed);
    setCourseSearch(trimmed);
    setCustomCourse("");
    setIsCustomCourse(false);
    setIsCourseDropdownOpen(false);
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
    if (isOtherChosen && !customInstitution.trim() && institution.trim().toLowerCase() === "other") {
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
        institution: institutionFinal,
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

  return (
    <div className="w-full max-w-[1240px] xl:max-w-[1320px] 2xl:max-w-[1380px] mx-auto py-1 sm:py-3 px-1 sm:px-6 lg:px-8">
      {/* Responsive Grid: 1 col mobile, 2 cols tablet, 3 cols desktop (Image + wider form col + slightly narrower university col) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[310px_1.15fr_0.85fr] xl:grid-cols-[350px_1.15fr_0.85fr] 2xl:grid-cols-[370px_1.15fr_0.85fr] gap-3.5 sm:gap-4 xl:gap-5 items-stretch min-w-0 min-h-0 lg:min-h-[500px] xl:min-h-[535px] 2xl:min-h-[565px]">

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
        {/* Column 2: Current Education / Career Stage & Course Name */}
        {/* ======================================================== */}
        <div className="flex flex-col gap-3 xl:gap-3.5 justify-between min-w-0 min-h-0 h-full">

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
              {isOptionsLoading && availableStages.length === 0 ? (
                [1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-8.5 w-28 rounded-full bg-slate-100 animate-pulse" />
                ))
              ) : (
                availableStages.map((stage) => {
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
                })
              )}

              <button
                type="button"
                onClick={() => {
                  hasUserEditedRef.current = true;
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
                  onChange={(e) => {
                    hasUserEditedRef.current = true;
                    setCustomStage(e.target.value);
                  }}
                  placeholder="Enter your custom education stage..."
                  className="w-full h-10 sm:h-10.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs sm:text-[13.5px] text-slate-800 placeholder:text-slate-400 focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary/20"
                />
              </div>
            )}
          </div>

          {/* Card 2: Course Name */}
          <div className="flex-1 min-h-0 rounded-2xl border border-slate-200/90 bg-white p-3.5 xl:p-4 shadow-xs transition-all hover:shadow-sm flex flex-col justify-between">
            <div className="flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-1.5 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-primary">
                    <BookOpen className="size-4.5 stroke-[2.2]" />
                  </div>
                  <h3 className="text-[13.5px] sm:text-[14.5px] font-semibold text-slate-800">
                    Course Name
                  </h3>
                </div>
                {isCoursesLoading ? (
                  <div className="flex items-center gap-1 text-[11px] font-medium text-blue-600 animate-pulse">
                    <Loader2 className="size-3 animate-spin" />
                    <span>Loading...</span>
                  </div>
                ) : (activeCourse || isCustomCourse) && (
                  <button
                    type="button"
                    onClick={() => {
                      hasUserEditedRef.current = true;
                      setSelectedCourse("");
                      setCourseSearch("");
                      setCustomCourse("");
                      setIsCustomCourse(false);
                      setIsCourseDropdownOpen(true);
                    }}
                    className="text-xs text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <p className="text-xs sm:text-[12.5px] text-slate-500 mb-3">
                Search and select your course, or choose Other to add your own.
              </p>

              {/* Searchable Course Dropdown */}
              <div ref={courseDropdownRef} className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={isCourseDropdownOpen ? courseSearch : activeCourse}
                  onFocus={() => {
                    setCourseSearch("");
                    setIsCourseDropdownOpen(true);
                  }}
                  onChange={(e) => {
                    hasUserEditedRef.current = true;
                    setCourseSearch(e.target.value);
                    setIsCustomCourse(false);
                    setIsCourseDropdownOpen(true);
                  }}
                  placeholder={activeCourse || "Search course name..."}
                  className="w-full h-10.5 sm:h-11 rounded-xl border border-slate-200 bg-white pl-10 pr-9 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (isCourseDropdownOpen) {
                      setCourseSearch(selectedCourse);
                    } else {
                      setCourseSearch("");
                    }
                    setIsCourseDropdownOpen((open) => !open);
                  }}
                  aria-label="Toggle course dropdown"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <ChevronDown className={cn("size-4 transition-transform", isCourseDropdownOpen && "rotate-180")} />
                </button>

                {isCourseDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-50 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xl scrollbar-thin animate-in fade-in zoom-in-95 duration-150">
                    {isCoursesLoading || isOptionsLoading ? (
                      <div className="p-3.5 flex items-center justify-center gap-2 text-xs text-slate-500">
                        <Loader2 className="size-3.5 animate-spin text-primary" />
                        <span>Loading courses...</span>
                      </div>
                    ) : (
                      <>
                        {filteredCourses.length > 0 ? (
                          <>
                            <div className="px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                              Matching Courses
                            </div>
                            {filteredCourses.map((course) => {
                              const isSelected = activeCourse === course && !isCustomCourse;
                              return (
                                <button
                                  key={course}
                                  type="button"
                                  onClick={() => handleSelectCourse(course)}
                                  className={cn(
                                    "w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs sm:text-[13px] transition-colors cursor-pointer",
                                    isSelected
                                      ? "bg-brand-tint font-semibold text-primary"
                                      : "text-slate-700 hover:bg-slate-50"
                                  )}
                                >
                                  <span className="truncate">{course}</span>
                                  {isSelected && <Check className="size-3.5 shrink-0 stroke-[2.5]" />}
                                </button>
                              );
                            })}
                          </>
                        ) : (
                          <div className="px-3 py-2.5 text-xs text-slate-500">
                            No matching courses found.
                          </div>
                        )}

                        <div className="my-1 border-t border-slate-100" />
                        <button
                          type="button"
                          onClick={() => {
                            hasUserEditedRef.current = true;
                            setIsCustomCourse(true);
                            setSelectedCourse("");
                            setIsCourseDropdownOpen(false);
                          }}
                          className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-left text-xs sm:text-[13px] font-medium text-primary hover:bg-brand-tint/60 transition-colors cursor-pointer"
                        >
                          <Plus className="size-3.5 stroke-[2.5]" />
                          <span>Other (Enter custom course)</span>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>

              {!isCustomCourse && (
                <div className="mt-3">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Suggested Courses
                  </p>
                  <div className="flex flex-wrap gap-1.5 sm:gap-2">
                    {activeCourse && !suggestedCourses.includes(activeCourse) && (
                      <button
                        type="button"
                        onClick={() => handleSelectCourse(activeCourse)}
                        className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground shadow-xs cursor-pointer"
                      >
                        <Check className="size-3 stroke-[3]" />
                        <span>{activeCourse}</span>
                      </button>
                    )}

                    {suggestedCourses.map((course) => {
                      const isSelected = activeCourse === course;
                      return (
                        <button
                          key={course}
                          type="button"
                          title={course}
                          onClick={() => handleSelectCourse(course)}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-all cursor-pointer select-none active:scale-95",
                            isSelected
                              ? "bg-primary text-primary-foreground shadow-xs border border-transparent"
                              : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                          )}
                        >
                          {isSelected && <Check className="size-3 stroke-[3]" />}
                          <span>{course}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {isCustomCourse && (
                <div className="mt-3 pt-0.5 shrink-0">
                  <input
                    type="text"
                    value={customCourse}
                    onChange={(e) => setCustomCourse(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleSaveCustomCourse();
                      }
                    }}
                    placeholder="Type your course name and press Enter..."
                    autoFocus
                    className="w-full h-10 sm:h-10.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs sm:text-[13.5px] text-slate-800 placeholder:text-slate-400 focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary/20"
                  />
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    Press <kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[10px] text-slate-600">Enter</kbd> to save your custom course.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* Column 3: University / Institution & Continue Button     */}
        {/* ======================================================== */}
        <div className="flex flex-col gap-3 xl:gap-3.5 justify-between min-w-0 min-h-0 h-full">

          {/* Card 3: Institution (Optional) */}
          <div className="flex-1 min-h-0 rounded-2xl border border-slate-200/90 bg-white p-3.5 xl:p-4 shadow-xs transition-all hover:shadow-sm flex flex-col justify-between">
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
                      hasUserEditedRef.current = true;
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
                    hasUserEditedRef.current = true;
                    setInstitution(val);
                    if (val.trim().toLowerCase() === "other") {
                      setIsCustomInstitution(true);
                    } else {
                      setIsCustomInstitution(false);
                      setCustomInstitution("");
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
                      hasUserEditedRef.current = true;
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
                              hasUserEditedRef.current = true;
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
                        hasUserEditedRef.current = true;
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
                              hasUserEditedRef.current = true;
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
                        hasUserEditedRef.current = true;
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
              disabled={isSubmitting}
              className="group flex w-full h-11 sm:h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm sm:text-[15px] font-semibold text-primary-foreground shadow-md transition-all duration-200 hover:bg-primary/90 active:scale-[0.99] cursor-pointer disabled:opacity-60"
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
