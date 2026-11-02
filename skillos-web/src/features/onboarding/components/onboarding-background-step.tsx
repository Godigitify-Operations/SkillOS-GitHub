"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  GraduationCap,
  Loader2,
  Plus,
  Search,
  X,
} from "lucide-react";
import { FluidArrowRight } from "@/utils/fluid_arrow";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { educationBackgroundSchema, type EducationStage } from "../schemas/onboarding";
import {
  fetchCoursesForStage,
  fetchOnboardingOptions,
  getOnboardingProfile,
  saveOnboardingStep,
} from "@/services/app-onboarding-api";

interface OnboardingBackgroundStepProps {
  onContinue?: (data: { course: string; stage: string; institution?: string }) => void;
  onBack?: () => void;
}

const VISIBLE_STAGE_LIMIT = 4;
const VISIBLE_COURSE_LIMIT = 4;

export function OnboardingBackgroundStep({
  onContinue,
  onBack,
}: OnboardingBackgroundStepProps) {
  const router = useRouter();

  const [stages, setStages] = useState<string[]>([]);
  const [selectedStage, setSelectedStage] = useState<string>("");
  const [customStage, setCustomStage] = useState<string>("");

  const [availableCourses, setAvailableCourses] = useState<string[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [customCourse, setCustomCourse] = useState<string>("");

  // Modal dialog states
  const [isStageModalOpen, setIsStageModalOpen] = useState(false);
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [courseSearch, setCourseSearch] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Close modals on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsCourseModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Initial Load: Fetch master options & user saved draft from backend
  useEffect(() => {
    let isMounted = true;

    async function loadInitialData() {
      try {
        setIsLoading(true);
        const [opts, profile] = await Promise.all([
          fetchOnboardingOptions(),
          getOnboardingProfile(),
        ]);

        if (!isMounted) return;

        const backendStages = opts?.educationStages?.length ? opts.educationStages : [];
        setStages(backendStages);

        const initialStage =
          profile?.stage ||
          (backendStages.includes("Undergraduate") ? "Undergraduate" : backendStages[0]) ||
          "";
        setSelectedStage(initialStage);
        if (profile?.stage === "Other" && profile?.customStage) {
          setCustomStage(profile.customStage);
        }

        // Fetch courses for the initial stage from backend
        let stageCourses: string[] = [];
        if (initialStage) {
          if (opts?.coursesByStage?.[initialStage]?.length) {
            stageCourses = opts.coursesByStage[initialStage];
          } else {
            stageCourses = await fetchCoursesForStage(initialStage);
          }
        }

        if (!isMounted) return;

        if (stageCourses && stageCourses.length > 0) {
          const list = stageCourses.includes("Other") ? stageCourses : [...stageCourses, "Other"];
          setAvailableCourses(list);

          if (profile?.course) {
            if (list.includes(profile.course)) {
              setSelectedCourse(profile.course);
            } else {
              setSelectedCourse("Other");
              setCustomCourse(profile.course);
            }
          } else if (list.length > 0) {
            setSelectedCourse(list[0]);
          }
        }
      } catch (err) {
        console.warn("Could not load dynamic onboarding options, using defaults:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadInitialData();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleStageSelect = async (stage: string) => {
    setSelectedStage(stage);
    try {
      const stageCourses = await fetchCoursesForStage(stage);
      if (stageCourses && stageCourses.length > 0) {
        const list = stageCourses.includes("Other") ? stageCourses : [...stageCourses, "Other"];
        setAvailableCourses(list);
        if (!list.includes(selectedCourse) && selectedCourse !== "Other") {
          setSelectedCourse(list[0]);
        }
      }
    } catch {
      // Fallback: keep current course options
    }
  };

  const handleContinue = async () => {
    const finalCourse = selectedCourse === "Other" ? customCourse.trim() : selectedCourse;
    const finalStage = selectedStage === "Other" ? "Other" : selectedStage;
    const finalCustomStage = selectedStage === "Other" ? (customStage.trim() || undefined) : undefined;

    if (selectedStage === "Other" && !finalCustomStage) {
      toast.error("Please enter your custom education or career stage.");
      return;
    }

    const validation = educationBackgroundSchema.safeParse({
      course: finalCourse,
      stage: finalStage,
      customStage: finalCustomStage,
    });

    if (!validation.success) {
      const firstError = validation.error.issues[0]?.message || "Please complete all required fields.";
      toast.error(firstError);
      return;
    }

    setIsSaving(true);
    try {
      await saveOnboardingStep({
        stage: finalStage as EducationStage,
        customStage: finalCustomStage,
        course: finalCourse,
      });

      toast.success("Background details saved successfully!");

      if (onContinue) {
        onContinue({
          course: finalCourse,
          stage: finalCustomStage || finalStage,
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

  // Truncation logic:
  // For School (or stages with <= 9 courses), show ALL courses at once.
  // For Undergraduate (UG) or stages with > 9 courses, show 8 courses + "X more" button.
  const shouldCollapseCourses = selectedStage !== "School" && availableCourses.length > 9;
  const UG_VISIBLE_LIMIT = 8;

  const visibleCourses = (() => {
    if (!shouldCollapseCourses) {
      return availableCourses;
    }
    const standardCourses = availableCourses.filter((c) => c !== "Other");
    const base = standardCourses.slice(0, UG_VISIBLE_LIMIT);
    if (selectedCourse && selectedCourse !== "Other" && !base.includes(selectedCourse)) {
      return [...standardCourses.slice(0, UG_VISIBLE_LIMIT - 1), selectedCourse];
    }
    if (selectedCourse === "Other") {
      return [...standardCourses.slice(0, UG_VISIBLE_LIMIT - 1), "Other"];
    }
    return base;
  })();

  const remainingCoursesCount = shouldCollapseCourses
    ? Math.max(0, availableCourses.length - visibleCourses.filter((c) => c !== "Other").length)
    : 0;

  // Filtered courses for Course Modal Search
  const filteredCourses = availableCourses
    .filter((c) => c !== "Other")
    .filter((c) => c.toLowerCase().includes(courseSearch.trim().toLowerCase()));

  return (
    <div className="relative mx-auto flex w-full max-w-[920px] min-w-0 flex-col items-center rounded-3xl border border-slate-100 bg-white p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] animate-in fade-in-50 duration-200">
      {/* Title & Subtitle */}
      <h1 className="text-center text-2xl font-bold tracking-tight text-[#0C1017] sm:text-3xl">
        Tell us about your background
      </h1>
      <p className="mt-1.5 text-center text-xs text-slate-500 sm:text-sm">
        Select your academic track and current stage to personalize your learning roadmap.
      </p>

      {/* Main Options Group */}
      <div className="mt-6 sm:mt-7 flex w-full flex-col gap-6">
        {/* 1. Current Education / Career Stage (Top) - Shows all stages directly */}
        <div className="flex w-full flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-lg bg-orange-50 text-[#F66E18]">
              <GraduationCap className="size-3.5" />
            </span>
            <h2 className="text-sm font-semibold text-slate-900 sm:text-[15px]">
              Current Education / Career Stage
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {isLoading && stages.length === 0 ? (
              [1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-8 w-24 rounded-full bg-slate-100 animate-pulse" />
              ))
            ) : (
              stages.map((stage) => {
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
                      "flex items-center rounded-full px-4 py-2 text-xs font-normal transition-all duration-200 active:scale-95 sm:text-[13px] cursor-pointer",
                      isSelected
                        ? "border border-[#B6C2F7] bg-[#E2E8FC] font-medium text-[#3B4DD5] shadow-xs"
                        : "border border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/80"
                    )}
                  >
                    <span>{stage}</span>
                  </button>
                );
              })
            )}
          </div>

          {/* Inline Custom Stage Input if 'Other' is chosen */}
          {selectedStage === "Other" && (
            <div className="mt-1 animate-in fade-in-50 duration-200">
              <input
                type="text"
                placeholder="Enter your current education or career stage"
                value={customStage}
                onChange={(e) => setCustomStage(e.target.value)}
                autoFocus
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 shadow-2xs focus:border-[#3148D5] focus:outline-none focus:ring-2 focus:ring-[#3148D5]/20"
              />
            </div>
          )}
        </div>

        {/* 2. Course Name (Bottom) */}
        <div className="flex w-full flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-lg bg-indigo-50 text-[#3148D5]">
                <BookOpen className="size-3.5" />
              </span>
              <h2 className="text-sm font-semibold text-slate-900 sm:text-[15px]">
                Course Name
              </h2>
            </div>
            {shouldCollapseCourses && remainingCoursesCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCourseSearch("");
                  setIsCourseModalOpen(true);
                }}
                className="text-xs font-medium text-[#2546D5] hover:underline cursor-pointer"
              >
                View all ({availableCourses.length})
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {isLoading && availableCourses.length === 0 ? (
              [1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="h-8 w-32 rounded-full bg-slate-100 animate-pulse" />
              ))
            ) : (
              visibleCourses.map((course) => {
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
                      "flex items-center rounded-full px-4 py-2 text-xs font-normal transition-all duration-200 active:scale-95 sm:text-[13px] cursor-pointer",
                      isSelected
                        ? "border border-[#B6C2F7] bg-[#E2E8FC] font-medium text-[#3B4DD5] shadow-xs"
                        : "border border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/80"
                    )}
                  >
                    <span>{course}</span>
                  </button>
                );
              })
            )}

            {/* +X more chip button: only shown when collapsed (e.g. UG) */}
            {shouldCollapseCourses && remainingCoursesCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCourseSearch("");
                  setIsCourseModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#2546D5]/40 bg-[#EEF2FF]/60 px-4 py-2 text-xs font-semibold text-[#2546D5] transition-all hover:border-[#2546D5] hover:bg-[#EEF2FF] active:scale-95 cursor-pointer"
              >
                <Plus className="size-3.5" />
                <span>{remainingCoursesCount} more</span>
              </button>
            )}
          </div>

          {/* Inline Custom Course Input if 'Other' is chosen */}
          {selectedCourse === "Other" && (
            <div className="mt-1 animate-in fade-in-50 duration-200">
              <input
                type="text"
                placeholder="Enter your course / degree track (e.g. B.Tech Mechanical, MCA, etc.)"
                value={customCourse}
                onChange={(e) => setCustomCourse(e.target.value)}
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
      {/* Course Selection Popup Modal (For UG / large course catalogs) */}
      {/* ============================================================ */}
      {isCourseModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsCourseModalOpen(false);
          }}
        >
          <div className="relative flex w-full max-w-[640px] max-h-[85vh] flex-col rounded-3xl border border-slate-100 bg-white p-5 sm:p-6 shadow-2xl animate-in zoom-in-95 duration-150">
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
                    Browse all {availableCourses.length} available degrees and courses for {selectedStage}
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
            <div className="mt-3.5 flex flex-wrap gap-2 overflow-y-auto max-h-[40vh] pr-1 py-1">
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
                  No courses found matching &quot;{courseSearch}&quot;. You can specify a custom course below.
                </div>
              )}
            </div>

            {/* Option for Others */}
            <div className="mt-3.5 border-t border-slate-100 pt-3.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedCourse("Other");
                }}
                className={cn(
                  "flex items-center rounded-full px-4 py-2 text-xs font-normal transition-all duration-200 active:scale-95 sm:text-[13px] cursor-pointer",
                  selectedCourse === "Other"
                    ? "border border-[#B6C2F7] bg-[#E2E8FC] font-medium text-[#3B4DD5] shadow-xs"
                    : "border border-dashed border-slate-300 bg-slate-50/70 text-slate-700 hover:border-slate-400 hover:bg-slate-100"
                )}
              >
                <span>Other (Specify custom degree / course)</span>
              </button>

              {selectedCourse === "Other" && (
                <div className="mt-3 flex items-center gap-2 animate-in fade-in-50 duration-150">
                  <input
                    type="text"
                    placeholder="e.g. B.Tech Mechanical Engineering, MCA, M.Tech..."
                    value={customCourse}
                    onChange={(e) => setCustomCourse(e.target.value)}
                    autoFocus
                    className="h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:border-[#3148D5] focus:outline-none focus:ring-2 focus:ring-[#3148D5]/20"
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
