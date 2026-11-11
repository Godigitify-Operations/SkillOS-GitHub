"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronDown,
  GraduationCap,
  Loader2,
  Plus,
  RefreshCw,
  School,
  Search,
  X,
} from "lucide-react";
import { FluidArrowRight } from "@/utils/fluid_arrow";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { educationBackgroundSchema, type EducationStage } from "../schemas/onboarding";
import {
  fetchCoursesForStage,
  fetchInstitutions,
  fetchOnboardingOptions,
  getOnboardingProfile,
} from "@/services/app-onboarding-api";
import { useSaveOnboardingStepMutation } from "../data/queries";

interface OnboardingBackgroundStepProps {
  onContinue?: (data: { course: string; stage: string; institution?: string }) => void;
  onBack?: () => void;
}

const POPULAR_INSTITUTIONS = [
  "IIT Delhi",
  "IIT Bombay",
  "IIT Madras",
  "BITS Pilani",
  "NIT Trichy",
  "VIT Vellore",
  "Other",
];

export function OnboardingBackgroundStep({
  onContinue,
  onBack,
}: OnboardingBackgroundStepProps) {
  const router = useRouter();
  const saveStepMutation = useSaveOnboardingStepMutation();

  const [stages, setStages] = useState<string[]>([]);
  const [selectedStage, setSelectedStage] = useState<string>("School");
  const [customStage, setCustomStage] = useState<string>("");

  const [availableCourses, setAvailableCourses] = useState<string[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [customCourse, setCustomCourse] = useState<string>("");

  // Course popup modal states (opened when "+X more" is clicked)
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [courseSearch, setCourseSearch] = useState("");

  // Institution (Optional) states
  const [topInstitutions, setTopInstitutions] = useState<string[]>([]);
  const [institution, setInstitution] = useState<string>("");
  const [customInstitution, setCustomInstitution] = useState<string>("");
  const [institutionSearch, setInstitutionSearch] = useState<string>("");
  const [searchedInstitutions, setSearchedInstitutions] = useState<string[]>([]);
  const [isSearchingInstitutions, setIsSearchingInstitutions] = useState(false);
  const [isInstitutionDropdownOpen, setIsInstitutionDropdownOpen] = useState(false);
  const institutionDropdownRef = useRef<HTMLDivElement>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [coursesError, setCoursesError] = useState<string | null>(null);
  const [isRetryingOptions, setIsRetryingOptions] = useState(false);
  const [isRetryingCourses, setIsRetryingCourses] = useState(false);
  const courseRequestId = useRef(0);

  // Close modals on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsCourseModalOpen(false);
        setIsInstitutionDropdownOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Click outside to close institution dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        institutionDropdownRef.current &&
        !institutionDropdownRef.current.contains(event.target as Node)
      ) {
        setIsInstitutionDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Live dynamic search for institutions across all 10,828 scrapped institutions in DB
  useEffect(() => {
    const query = institutionSearch.trim();
    if (!query) {
      const timer = setTimeout(() => {
        setSearchedInstitutions([]);
        setIsSearchingInstitutions(false);
      }, 0);
      return () => clearTimeout(timer);
    }

    const timer = setTimeout(async () => {
      setIsSearchingInstitutions(true);
      try {
        const results = await fetchInstitutions(query);
        setSearchedInstitutions(results);
      } catch (err) {
        console.error("Institution live search failed:", err);
      } finally {
        setIsSearchingInstitutions(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [institutionSearch]);

  // Initial Load: Fetch master options & user saved draft from backend
  useEffect(() => {
    let isMounted = true;

    async function loadInitialData() {
      try {
        setIsLoading(true);
        setOptionsError(null);
        setCoursesError(null);

        const [opts, profile] = await Promise.all([
          fetchOnboardingOptions(),
          getOnboardingProfile(),
        ]);

        if (!isMounted) return;

        if (!opts || !opts.educationStages || opts.educationStages.length === 0) {
          setOptionsError("Unable to load education stages and courses. Please check your connection or try again.");
        } else {
          setOptionsError(null);
          setStages(opts.educationStages);
          if (opts.topInstitutions?.length) {
            setTopInstitutions(opts.topInstitutions);
          }
        }

        if (profile?.institution) {
          if (opts?.topInstitutions?.includes(profile.institution)) {
            setInstitution(profile.institution);
          } else {
            setInstitution("Other");
            setCustomInstitution(profile.institution);
          }
        }

        const backendStages = opts?.educationStages?.length ? opts.educationStages : [];
        const initialStage =
          profile?.stage ||
          (backendStages.includes("School") ? "School" : backendStages[0]) ||
          "School";
        setSelectedStage(initialStage);
        if (profile?.stage === "Other" && profile?.customStage) {
          setCustomStage(profile.customStage);
        }

        // Fetch courses for the initial stage from backend
        let stageCourses: string[] = [];
        if (initialStage === "Other") {
          stageCourses = ["Other"];
        } else if (initialStage) {
          if (opts?.coursesByStage?.[initialStage]?.length) {
            stageCourses = opts.coursesByStage[initialStage];
          } else {
            try {
              stageCourses = await fetchCoursesForStage(initialStage);
            } catch {
              if (isMounted) {
                setCoursesError(`Unable to load courses for ${initialStage}. Please try again.`);
              }
            }
          }
        }

        if (!isMounted) return;

        if (stageCourses && stageCourses.length > 0) {
          const list = stageCourses.includes("Other") ? stageCourses : [...stageCourses, "Other"];
          setAvailableCourses(list);
          setCoursesError(null);

          if (profile?.course) {
            if (list.includes(profile.course)) {
              setSelectedCourse(profile.course);
            } else {
              setSelectedCourse("Other");
              setCustomCourse(profile.course);
            }
          } else {
            setSelectedCourse("");
          }
        } else if (initialStage) {
          setCoursesError(`Unable to load courses for ${initialStage}. Please try again.`);
        }
      } catch (err) {
        console.warn("Could not load dynamic onboarding options, using defaults:", err);
        if (isMounted) {
          setOptionsError("Unable to load education stages and courses. Please check your connection or try again.");
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadInitialData();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleRetryOptions = async () => {
    setIsRetryingOptions(true);
    try {
      const opts = await fetchOnboardingOptions();
      if (!opts || !opts.educationStages || opts.educationStages.length === 0) {
        setOptionsError("Unable to load education stages and courses. Please check your connection or try again.");
        return;
      }
      setOptionsError(null);
      setStages(opts.educationStages);
      if (opts.topInstitutions?.length) {
        setTopInstitutions(opts.topInstitutions);
      }

      const currentStage = selectedStage || (opts.educationStages.includes("School") ? "School" : opts.educationStages[0]);
      if (!selectedStage) {
        setSelectedStage(currentStage);
      }

      if (currentStage && currentStage !== "Other") {
        if (opts.coursesByStage?.[currentStage]?.length) {
          const list = opts.coursesByStage[currentStage];
          setAvailableCourses(list.includes("Other") ? list : [...list, "Other"]);
          setCoursesError(null);
        } else {
          try {
            const stageCourses = await fetchCoursesForStage(currentStage);
            if (stageCourses && stageCourses.length > 0) {
              setAvailableCourses(stageCourses.includes("Other") ? stageCourses : [...stageCourses, "Other"]);
              setCoursesError(null);
            } else {
              setCoursesError(`Unable to load courses for ${currentStage}. Please try again.`);
            }
          } catch {
            setCoursesError(`Unable to load courses for ${currentStage}. Please try again.`);
          }
        }
      } else if (currentStage === "Other") {
        setAvailableCourses(["Other"]);
        setCoursesError(null);
      }
    } catch (err) {
      console.warn("Could not reload onboarding options:", err);
      setOptionsError("Unable to load education stages and courses. Please check your connection or try again.");
    } finally {
      setIsRetryingOptions(false);
    }
  };

  const handleRetryCourses = async () => {
    if (!selectedStage || selectedStage === "Other") return;
    setIsRetryingCourses(true);
    try {
      const stageCourses = await fetchCoursesForStage(selectedStage);
      if (stageCourses && stageCourses.length > 0) {
        setAvailableCourses(stageCourses.includes("Other") ? stageCourses : [...stageCourses, "Other"]);
        setCoursesError(null);
      } else {
        setCoursesError(`Unable to load courses for ${selectedStage}. Please try again.`);
      }
    } catch {
      setCoursesError(`Unable to load courses for ${selectedStage}. Please try again.`);
    } finally {
      setIsRetryingCourses(false);
    }
  };

  const handleStageSelect = async (stage: string) => {
    const requestId = ++courseRequestId.current;
    setSelectedStage(stage);
    // Clear course selection when switching stages so nothing is auto-selected
    setSelectedCourse("");
    setCustomCourse("");
    setAvailableCourses([]);
    setCoursesError(null);

    if (stage === "Other") {
      setAvailableCourses(["Other"]);
      return;
    }

    try {
      const stageCourses = await fetchCoursesForStage(stage);
      // A fast second stage selection must win over a slower response for the first stage.
      if (requestId !== courseRequestId.current) return;
      if (stageCourses && stageCourses.length > 0) {
        const list = stageCourses.includes("Other") ? stageCourses : [...stageCourses, "Other"];
        setAvailableCourses(list);
        setCoursesError(null);
      } else {
        setCoursesError(`Unable to load courses for ${stage}. Please try again.`);
      }
    } catch {
      if (requestId === courseRequestId.current) {
        setAvailableCourses([]);
        setCoursesError(`Unable to load courses for ${stage}. Please try again.`);
      }
    }
  };

  // Truncation logic:
  // For stages with > 8 courses (e.g. Undergraduate), show 8 courses + "{count} more" button.
  // "View all" text link is removed from the header, but the "{count} more" chip is kept.
  const shouldCollapseCourses = availableCourses.length > 8;
  const VISIBLE_COURSE_LIMIT = 8;

  const visibleCourses = (() => {
    if (!shouldCollapseCourses) {
      return availableCourses;
    }
    const standardCourses = availableCourses.filter((c) => c !== "Other");
    const base = standardCourses.slice(0, VISIBLE_COURSE_LIMIT);
    if (selectedCourse && selectedCourse !== "Other" && !base.includes(selectedCourse)) {
      return [...standardCourses.slice(0, VISIBLE_COURSE_LIMIT - 1), selectedCourse];
    }
    if (selectedCourse === "Other") {
      return [...standardCourses.slice(0, VISIBLE_COURSE_LIMIT - 1), "Other"];
    }
    return base;
  })();

  const remainingCoursesCount = shouldCollapseCourses
    ? Math.max(0, availableCourses.length - visibleCourses.filter((c) => c !== "Other").length)
    : 0;

  // Filtered courses for Course Modal Search (when "X more" is clicked)
  const filteredCourses = availableCourses
    .filter((c) => c !== "Other")
    .filter((c) => c.toLowerCase().includes(courseSearch.trim().toLowerCase()));

  // Determine institutions to display inside the dropdown:
  // If searching: show live search results from all 10,828 institutions
  // If not searching: show top premier catalog institutions
  const displayedInstitutions = institutionSearch.trim()
    ? searchedInstitutions
    : topInstitutions.filter((inst) => inst !== "Other");

  const handleContinue = async () => {
    const finalCourse = selectedCourse === "Other" ? customCourse.trim() : selectedCourse;
    const finalStage = selectedStage === "Other" ? "Other" : selectedStage;
    const finalCustomStage = selectedStage === "Other" ? (customStage.trim() || undefined) : undefined;
    const finalInstitution =
      institution === "Other"
        ? (customInstitution.trim() || undefined)
        : (institution.trim() || undefined);

    if (selectedStage === "Other" && !finalCustomStage) {
      toast.error("Please enter your custom education or career stage.");
      return;
    }

    const validation = educationBackgroundSchema.safeParse({
      course: finalCourse,
      stage: finalStage,
      customStage: finalCustomStage,
      institution: finalInstitution,
    });

    if (!validation.success) {
      const firstError = validation.error.issues[0]?.message || "Please complete all required fields.";
      toast.error(firstError);
      return;
    }

    setIsSaving(true);
    try {
      await saveStepMutation.mutateAsync({
        stage: finalStage as EducationStage,
        customStage: finalCustomStage,
        course: finalCourse,
        institution: finalInstitution,
      });

      toast.success("Background details saved successfully!");

      if (onContinue) {
        onContinue({
          course: finalCourse,
          stage: finalCustomStage || finalStage,
          institution: finalInstitution,
        });
      } else {
        router.push("/onboarding?step=skills");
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
      router.push("/auth?mode=signin");
    }
  };

  return (
    <div className="relative mx-auto flex w-full max-w-[1140px] lg:max-w-[1180px] xl:max-w-[1240px] min-w-0 flex-col items-center rounded-3xl border border-slate-100 bg-white p-5 sm:p-7 shadow-[0_8px_30px_rgb(0,0,0,0.04)] animate-in fade-in-50 duration-200">
      {/* Title & Subtitle */}
      <h1 className="text-center text-2xl font-bold tracking-tight text-[#0C1017] sm:text-3xl">
        Tell us about your background
      </h1>
      <p className="mt-1 text-center text-xs text-slate-500 sm:text-sm">
        Select your academic track and current stage to personalize your learning roadmap.
      </p>

      {/* Main Options Group: 2 Column Grid */}
      <div className="mt-5 sm:mt-6 grid grid-cols-1 lg:grid-cols-[1.18fr_0.82fr] gap-6 lg:gap-8 w-full items-start">
        {/* Left Column: Education / Career Stage AND Course Name below it */}
        <div className="flex flex-col gap-5 sm:gap-6 w-full">
          {/* 1. Current Education / Career Stage */}
          <div className="flex w-full flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-lg bg-orange-50 text-[#F66E18]">
                <GraduationCap className="size-3.5" />
              </span>
              <h2 className="text-sm font-semibold text-slate-900 sm:text-[15px]">
                Current Education / Career Stage
              </h2>
            </div>

            {isLoading && stages.length === 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="h-8 w-24 rounded-full bg-slate-100 animate-pulse" />
                ))}
              </div>
            ) : optionsError && stages.length === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200/90 bg-rose-50/70 p-3 sm:px-4 sm:py-2.5 text-xs text-rose-800">
                <div className="flex items-center gap-2">
                  <AlertCircle className="size-4 shrink-0 text-rose-600" />
                  <span>{optionsError}</span>
                </div>
                <button
                  type="button"
                  onClick={handleRetryOptions}
                  disabled={isRetryingOptions}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 shadow-2xs transition-colors hover:bg-rose-50 active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={cn("size-3.5", isRetryingOptions && "animate-spin")} />
                  <span>{isRetryingOptions ? "Retrying..." : "Retry"}</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {stages.map((stage) => {
                  const isSelected = selectedStage === stage;
                  return (
                    <button
                      key={stage}
                      type="button"
                      onClick={() => {
                        handleStageSelect(stage);
                        if (stage !== "Other") setCustomStage("");
                      }}
                      className={cn(
                        "flex items-center rounded-full px-3.5 py-1.5 text-xs font-normal transition-all duration-200 active:scale-95 sm:text-[13px] cursor-pointer",
                        isSelected
                          ? "border border-[#B6C2F7] bg-[#E2E8FC] font-medium text-[#3B4DD5] shadow-xs"
                          : "border border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/80"
                      )}
                    >
                      <span>{stage}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Inline Custom Stage Input if 'Other' is chosen */}
            {selectedStage === "Other" && (
              <div className="mt-1 animate-in fade-in-50 duration-200">
                <input
                  type="text"
                  placeholder="Enter your current education or career stage"
                  value={customStage}
                  onChange={(e) => setCustomStage(e.target.value)}
                  autoFocus
                  className="h-9.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 shadow-2xs focus:border-[#3148D5] focus:outline-none focus:ring-2 focus:ring-[#3148D5]/20"
                />
              </div>
            )}
          </div>

        {/* 2. Course Name (on the left below education, with "{count} more" chip kept) */}
        <div className="flex w-full flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-lg bg-indigo-50 text-[#3148D5]">
              <BookOpen className="size-3.5" />
            </span>
            <h2 className="text-sm font-semibold text-slate-900 sm:text-[15px]">
              Course Name
            </h2>
          </div>

          {isLoading && availableCourses.length === 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="h-8 w-32 rounded-full bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : (coursesError || (optionsError && availableCourses.length === 0)) ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200/90 bg-rose-50/70 p-3 sm:px-4 sm:py-2.5 text-xs text-rose-800">
              <div className="flex items-center gap-2">
                <AlertCircle className="size-4 shrink-0 text-rose-600" />
                <span>{coursesError || "Unable to load courses for this stage."}</span>
              </div>
              <button
                type="button"
                onClick={coursesError ? handleRetryCourses : handleRetryOptions}
                disabled={isRetryingCourses || isRetryingOptions}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 shadow-2xs transition-colors hover:bg-rose-50 active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={cn("size-3.5", (isRetryingCourses || isRetryingOptions) && "animate-spin")} />
                <span>{isRetryingCourses || isRetryingOptions ? "Retrying..." : "Retry"}</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {visibleCourses.map((course) => {
                const isSelected = selectedCourse === course;
                return (
                  <button
                    key={course}
                    type="button"
                    onClick={() => {
                      setSelectedCourse(course);
                      if (course !== "Other") setCustomCourse("");
                    }}
                    className={cn(
                      "flex items-center rounded-full px-3.5 py-1.5 text-xs font-normal transition-all duration-200 active:scale-95 sm:text-[13px] cursor-pointer",
                      isSelected
                        ? "border border-[#B6C2F7] bg-[#E2E8FC] font-medium text-[#3B4DD5] shadow-xs"
                        : "border border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/80"
                    )}
                  >
                    <span>{course}</span>
                  </button>
                );
              })}

              {/* "{remainingCoursesCount} more" chip button */}
              {shouldCollapseCourses && remainingCoursesCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCourseSearch("");
                    setIsCourseModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#2546D5]/40 bg-[#EEF2FF]/60 px-3.5 py-1.5 text-xs font-semibold text-[#2546D5] transition-all hover:border-[#2546D5] hover:bg-[#EEF2FF] active:scale-95 cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  <span>{remainingCoursesCount} more</span>
                </button>
              )}
            </div>
          )}

            {/* Inline Custom Course Input if 'Other' is chosen */}
            {selectedCourse === "Other" && (
              <div className="mt-1 animate-in fade-in-50 duration-200">
                <input
                  type="text"
                  placeholder="Enter your course / degree track (e.g. B.Tech Mechanical, MCA, etc.)"
                  value={customCourse}
                  onChange={(e) => setCustomCourse(e.target.value)}
                  autoFocus
                  className="h-9.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 shadow-2xs focus:border-[#3148D5] focus:outline-none focus:ring-2 focus:ring-[#3148D5]/20"
                />
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Institution (Optional) Dropdown + Live Search across 10,828 DB entries */}
        <div className="flex w-full flex-col gap-2.5">
          <div ref={institutionDropdownRef} className="relative flex w-full flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex size-6 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <School className="size-3.5" />
                </span>
                <h2 className="text-sm font-semibold text-slate-900 sm:text-[15px]">
                  Institution <span className="text-xs font-normal text-slate-400">(Optional)</span>
                </h2>
              </div>
              {institution && (
                <button
                  type="button"
                  onClick={() => {
                    setInstitution("");
                    setCustomInstitution("");
                    setInstitutionSearch("");
                  }}
                  className="text-xs text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            <p className="text-xs text-slate-500">
              Search across 10,000+ colleges & universities or enter your own.
            </p>

            {/* Dropdown Trigger Button */}
            <div className="relative w-full">
              <button
                type="button"
                onClick={() => {
                  setIsInstitutionDropdownOpen((prev) => !prev);
                  setInstitutionSearch("");
                }}
                className={cn(
                  "flex h-10 w-full items-center justify-between rounded-lg border bg-white px-3 text-xs sm:text-sm text-left transition-all duration-150 outline-none shadow-none cursor-pointer",
                  isInstitutionDropdownOpen
                    ? "border-[#435EEA] ring-3 ring-[#435EEA]/15"
                    : "border-slate-200 hover:border-slate-300"
                )}
              >
                <div className="flex items-center gap-2 min-w-0 pr-2">
                  <School className="size-4 shrink-0 text-slate-400" />
                  <span className={cn("truncate", institution ? "font-medium text-slate-800" : "text-slate-400")}>
                    {institution === "Other"
                      ? (customInstitution.trim() ? `Other (${customInstitution.trim()})` : "Other (Specify institution below)")
                      : (institution || "Select or search your institution...")}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0 text-slate-400">
                  {institution && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        setInstitution("");
                        setCustomInstitution("");
                      }}
                      className="p-1 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="size-3.5" />
                    </span>
                  )}
                  <ChevronDown
                    className={cn(
                      "size-4 transition-transform duration-200",
                      isInstitutionDropdownOpen && "rotate-180"
                    )}
                  />
                </div>
              </button>

              {/* Dropdown Card with Embedded Search + Dynamic DB Results */}
              {isInstitutionDropdownOpen && (
                <div className="absolute left-0 right-0 top-full z-30 mt-1.5 flex flex-col rounded-xl border border-slate-200 bg-white shadow-xl animate-in fade-in-50 zoom-in-95 duration-150 overflow-hidden">
                  {/* Sticky Search Field with Live Loading Indicator */}
                  <div className="p-2 border-b border-slate-100 bg-slate-50/70">
                    <div className="relative">
                      {isSearchingInstitutions ? (
                        <Loader2 className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-indigo-500 animate-spin pointer-events-none" />
                      ) : (
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-slate-400 pointer-events-none" />
                      )}
                      <input
                        type="text"
                        placeholder="Search across 10,000+ colleges / universities..."
                        value={institutionSearch}
                        onChange={(e) => setInstitutionSearch(e.target.value)}
                        autoFocus
                        className="h-8.5 w-full rounded-md border border-slate-200 bg-white pl-8 pr-7 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#435EEA] focus:outline-none"
                      />
                      {institutionSearch && (
                        <button
                          type="button"
                          onClick={() => setInstitutionSearch("")}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          <X className="size-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* List of Options */}
                  <div className="max-h-60 overflow-y-auto p-1 divide-y divide-slate-50">
                    {/* Allow user to enter custom institution if searched */}
                    {institutionSearch.trim() &&
                      !displayedInstitutions.some(
                        (i) => i.toLowerCase() === institutionSearch.trim().toLowerCase()
                      ) && (
                        <button
                          type="button"
                          onClick={() => {
                            setInstitution("Other");
                            setCustomInstitution(institutionSearch.trim());
                            setIsInstitutionDropdownOpen(false);
                            setInstitutionSearch("");
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs sm:text-[13px] font-medium text-[#2546D5] bg-indigo-50/50 hover:bg-indigo-50 transition-colors cursor-pointer mb-1"
                        >
                          <span className="truncate">Use &quot;{institutionSearch.trim()}&quot;</span>
                          <span className="text-[10px] uppercase font-semibold tracking-wider text-indigo-500 shrink-0 ml-2">Custom</span>
                        </button>
                      )}

                    {isSearchingInstitutions && displayedInstitutions.length === 0 ? (
                      <div className="flex items-center justify-center gap-2 py-6 text-xs text-slate-400">
                        <Loader2 className="size-3.5 animate-spin text-indigo-500" />
                        <span>Searching database...</span>
                      </div>
                    ) : displayedInstitutions.length > 0 ? (
                      displayedInstitutions.map((inst) => {
                        const isSelected = institution === inst;
                        return (
                          <button
                            key={inst}
                            type="button"
                            onClick={() => {
                              setInstitution(inst);
                              setCustomInstitution("");
                              setIsInstitutionDropdownOpen(false);
                              setInstitutionSearch("");
                            }}
                            className={cn(
                              "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs sm:text-[13px] transition-colors cursor-pointer",
                              isSelected
                                ? "bg-[#EEF2FC] font-medium text-[#2546D5]"
                                : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                            )}
                          >
                            <span className="truncate pr-2">{inst}</span>
                            {isSelected && <Check className="size-3.5 text-[#2546D5] shrink-0" />}
                          </button>
                        );
                      })
                    ) : (
                      <div className="py-5 text-center text-xs text-slate-400">
                        No institutions found. You can choose &quot;Other&quot; below.
                      </div>
                    )}

                    {/* Always allow selecting Other in dropdown */}
                    <div className="border-t border-slate-100 pt-1 mt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setInstitution("Other");
                          setIsInstitutionDropdownOpen(false);
                          setInstitutionSearch("");
                        }}
                        className={cn(
                          "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs sm:text-[13px] font-medium transition-colors cursor-pointer",
                          institution === "Other"
                            ? "bg-[#EEF2FC] text-[#2546D5]"
                            : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                        )}
                      >
                        <span className="truncate">Other (Specify custom institution)</span>
                        {institution === "Other" && <Check className="size-3.5 text-[#2546D5] shrink-0" />}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Popular quick tags when empty */}
            {!institution && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[11px] text-slate-400">Popular:</span>
                {POPULAR_INSTITUTIONS.map((inst) => (
                  <button
                    key={inst}
                    type="button"
                    onClick={() => {
                      setInstitution(inst);
                      if (inst !== "Other") setCustomInstitution("");
                      setIsInstitutionDropdownOpen(false);
                    }}
                    className="rounded-md border border-slate-200/80 bg-slate-50/70 px-2 py-0.5 text-[11px] text-slate-600 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer truncate max-w-[170px]"
                    title={inst}
                  >
                    {inst}
                  </button>
                ))}
              </div>
            )}

            {/* Inline Custom Institution Input if 'Other' is chosen */}
            {institution === "Other" && (
              <div className="mt-1 animate-in fade-in-50 duration-200">
                <input
                  type="text"
                  placeholder="Enter your school, college, or university name"
                  value={customInstitution}
                  onChange={(e) => setCustomInstitution(e.target.value)}
                  autoFocus
                  className="h-9.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 shadow-2xs focus:border-[#435EEA] focus:outline-none focus:ring-2 focus:ring-[#435EEA]/20"
                />
              </div>
            )}
          </div>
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
            isRetryingOptions ||
            isRetryingCourses ||
            Boolean(optionsError) ||
            Boolean(coursesError) ||
            stages.length === 0 ||
            availableCourses.length === 0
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

      {/* Course Selection Popup Modal (triggered when "X more" chip is clicked) */}
      {isCourseModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsCourseModalOpen(false);
          }}
        >
          <div className="relative flex w-full max-w-[620px] max-h-[85vh] flex-col rounded-3xl border border-slate-100 bg-white p-5 sm:p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-xl bg-indigo-50 text-[#3148D5]">
                  <BookOpen className="size-4" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                    Select Course Name
                  </h3>
                  <p className="text-xs text-slate-500">
                    Browse all {availableCourses.length} courses for {selectedStage}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCourseModalOpen(false)}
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
                placeholder="Search courses (e.g. CSE, AIML, Data Science, BCA)..."
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                autoFocus
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-9 text-xs sm:text-sm text-slate-800 placeholder-slate-400 transition-colors focus:border-[#3148D5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3148D5]/20"
              />
              {courseSearch && (
                <button
                  type="button"
                  onClick={() => setCourseSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {/* Scrollable Course Chips List */}
            <div className="mt-3.5 flex flex-wrap gap-2 overflow-y-auto max-h-[42vh] pr-1 py-1">
              {filteredCourses.length > 0 ? (
                filteredCourses.map((course) => {
                  const isSelected = selectedCourse === course;
                  return (
                    <button
                      key={course}
                      type="button"
                      onClick={() => {
                        setSelectedCourse(course);
                        if (course !== "Other") {
                          setCustomCourse("");
                          setIsCourseModalOpen(false);
                        }
                      }}
                      className={cn(
                        "flex items-center rounded-full px-3.5 py-1.5 text-xs font-normal transition-all duration-200 active:scale-95 sm:text-[13px] cursor-pointer",
                        isSelected
                          ? "border border-[#B6C2F7] bg-[#E2E8FC] font-medium text-[#3B4DD5] shadow-xs"
                          : "border border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/80"
                      )}
                    >
                      <span>{course}</span>
                    </button>
                  );
                })
              ) : (
                <div className="w-full py-6 text-center text-xs text-slate-400">
                  No courses found matching &quot;{courseSearch}&quot;.
                </div>
              )}
            </div>

            {/* Option for Others */}
            <div className="mt-3.5 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedCourse("Other");
                }}
                className={cn(
                  "flex items-center rounded-full px-4 py-1.5 text-xs font-normal transition-all duration-200 active:scale-95 sm:text-[13px] cursor-pointer",
                  selectedCourse === "Other"
                    ? "border border-[#B6C2F7] bg-[#E2E8FC] font-medium text-[#3B4DD5] shadow-xs"
                    : "border border-dashed border-slate-300 bg-slate-50/70 text-slate-700 hover:border-slate-400 hover:bg-slate-100"
                )}
              >
                <span>Other (Specify custom degree / course)</span>
              </button>

              {selectedCourse === "Other" && (
                <div className="mt-2.5 flex items-center gap-2 animate-in fade-in-50 duration-150">
                  <input
                    type="text"
                    placeholder="e.g. B.Tech Mechanical Engineering, MCA, M.Tech..."
                    value={customCourse}
                    onChange={(e) => setCustomCourse(e.target.value)}
                    autoFocus
                    className="h-9.5 flex-1 rounded-lg border border-slate-300 bg-white px-3.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:border-[#3148D5] focus:outline-none focus:ring-2 focus:ring-[#3148D5]/20"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (customCourse.trim()) {
                        setIsCourseModalOpen(false);
                      } else {
                        toast.error("Please enter a custom course name");
                      }
                    }}
                    className="h-9.5 rounded-lg bg-[#2546D5] px-4 text-xs font-semibold text-white hover:bg-[#1E3ABF] active:scale-98 transition-all cursor-pointer"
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
