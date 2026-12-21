"use client";

import { Check } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { LearnerCourseResponse } from "@/services/learner-courses-api";
import type { CourseDetailsDto, LessonDto } from "@/services/courses-api";
import { useCourses, useUniversityCourses } from "@/features/courses/hooks/use-courses";
import { ProfessionalFaqSection } from "@/features/courses/components/professional/professional-faq-section";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QueryErrorState } from "@/components/shared/query-error-state";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { COURSE_LEARNING_FAQS } from "../data/course-learning-faqs";
import { useCourseLearningQuery } from "../hooks/use-course-learning";
import { sortedModules } from "../utils/course-learning";
import { CourseCarouselSection, toCourseCardModel } from "./course-carousel-section";
import { CourseHeroBanner } from "./course-hero-banner";
import { CurriculumTab } from "./curriculum-tab";
import { AnnouncementsTab, AssignmentsTab, GradesTab, LabsTab, ResourcesTab } from "./course-work-tabs";
import { FloatingCourseCard } from "./floating-course-card";
import { LessonPlayer } from "./lesson-player";
import { TestimonialsSection } from "./testimonials-section";
import { WhatYouWillLearnBox } from "./what-you-will-learn-box";
import { FluidArrowRight } from "@/utils/fluid_arrow";

type TabKey = "curriculum" | "labs" | "assignments" | "resources" | "grades" | "announcements";

function BodySkeleton() {
  return (
    <SkeletonScreen label="Loading your progress" className="flex flex-col gap-5">
      {/* Tabs bar skeleton */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {[92, 64, 102, 88, 72, 118].map((w, idx) => (
          <Skeleton
            key={idx}
            className="h-9 rounded-lg"
            style={{ width: `${w}px` }}
          />
        ))}
      </div>

      {/* Section header skeleton */}
      <div className="flex items-center justify-between pt-1">
        <div className="space-y-2">
          <Skeleton className="h-5 w-44 rounded-md" />
          <Skeleton className="h-3.5 w-64 rounded-md" />
        </div>
        <Skeleton className="h-8 w-28 rounded-lg" />
      </div>

      {/* Unit 1 — expanded roadmap skeleton */}
      <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white">
        <div className="flex items-start justify-between gap-4 px-6 py-5">
          <div className="flex flex-1 items-start gap-5">
            <Skeleton className="size-12 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2.5 pt-0.5">
              <Skeleton className="h-5 w-60 max-w-[70%] rounded-md" />
              <Skeleton className="h-3.5 w-72 max-w-[85%] rounded-md" />
              <div className="flex items-center gap-3 pt-1">
                <Skeleton className="h-1.5 w-36 rounded-full" />
                <Skeleton className="h-3 w-20 rounded-md" />
              </div>
            </div>
          </div>
          <Skeleton className="mt-1.5 size-5 shrink-0 rounded-md" />
        </div>

        <div className="flex flex-col gap-4 px-6 pt-1 pb-6">
          {[3, 2].map((rows, blockIdx) => (
            <div key={blockIdx} className="flex items-stretch gap-4">
              <div className="hidden w-12 shrink-0 flex-col items-center sm:flex">
                <Skeleton className="size-11 shrink-0 rounded-full" />
                {blockIdx === 0 && (
                  <Skeleton className="mt-1.5 w-7 flex-1 rounded-sm opacity-60" />
                )}
              </div>
              <div className="min-w-0 max-w-[680px] flex-1 overflow-hidden rounded-xl border border-[#E1E7FA] bg-[#F7F9FF]">
                <div className="flex items-center justify-between gap-3 border-b border-[#E8EDFA] px-5 py-3.5">
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-32 rounded-md" />
                    <Skeleton className="h-3 w-44 rounded-md" />
                  </div>
                  <Skeleton className="h-8 w-20 rounded-lg" />
                </div>
                <div className="space-y-3 px-5 py-3.5">
                  {Array.from({ length: rows }).map((_, rowIdx) => (
                    <div key={rowIdx} className="flex items-center justify-between gap-4">
                      <Skeleton className="h-3.5 w-64 max-w-[70%] rounded-md" />
                      <Skeleton className="h-3 w-14 shrink-0 rounded-md" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Units 2 & 3 — collapsed skeletons */}
      {[1, 2].map((idx) => (
        <div
          key={idx}
          className="flex items-start justify-between gap-4 rounded-xl border border-slate-200/90 bg-white px-6 py-5"
        >
          <div className="flex flex-1 items-start gap-5">
            <Skeleton className="size-12 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2.5 pt-0.5">
              <Skeleton className="h-5 w-52 max-w-[65%] rounded-md" />
              <Skeleton className="h-3.5 w-64 max-w-[80%] rounded-md" />
              <div className="flex items-center gap-3 pt-1">
                <Skeleton className="h-1.5 w-36 rounded-full" />
                <Skeleton className="h-3 w-20 rounded-md" />
              </div>
            </div>
          </div>
          <Skeleton className="mt-1.5 size-5 shrink-0 rounded-md" />
        </div>
      ))}
    </SkeletonScreen>
  );
}

export function CourseLearningPage({
  course,
  initial,
}: {
  course: CourseDetailsDto;
  initial?: LearnerCourseResponse;
}) {
  const isUniversity = Boolean(course.isUniversityCourse);
  const [playing, setPlaying] = useState<LessonDto | null>(null);
  const { data: learning, isPending, isError, isRefetching, refetch } = useCourseLearningQuery(course, initial);
  const { data: skillOsCatalog } = useCourses({ page: 1, pageSize: 12 });
  const { data: universityCatalog } = useUniversityCourses({ page: 1, pageSize: 12 }, isUniversity);

  const recommendedSkillOsCourse = useMemo(() => {
    const items = skillOsCatalog?.items ?? [];
    return items.find((c) => c.slug !== course.slug);
  }, [skillOsCatalog, course.slug]);

  const otherUniversityCourses = useMemo(() => {
    const items = universityCatalog?.items?.items ?? [];
    const uniName = universityCatalog?.universityName || course.universityName || "University";
    return items
      .filter((c) => c.slug !== course.slug)
      .map((c) => toCourseCardModel(c, true, uniName));
  }, [universityCatalog, course.slug, course.universityName]);

  const skillOsCarouselCourses = useMemo(() => {
    const items = skillOsCatalog?.items ?? [];
    return items
      .filter((c) => c.slug !== course.slug)
      .map((c) => toCourseCardModel(c, false));
  }, [skillOsCatalog, course.slug]);

  const [tab, setTab] = useState<TabKey>("curriculum");
  const modules = useMemo(() => sortedModules(course.modules), [course.modules]);
  const heroRef = useRef<HTMLDivElement>(null);
  const [heroLift, setHeroLift] = useState(270);

  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const update = () => {
      // Anchor card top slightly below the breadcrumb / aligned with the hero heading (~92px below top)
      // tab bar (52px) + grid pt-6 (24px) - desired top gap (92px) = -16px
      setHeroLift(Math.max(0, Math.round(el.getBoundingClientRect().height - 16)));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { allLessons, completedCount, nextLesson, progressPct } = useMemo(() => {
    const lessons = modules.flatMap((m) => m.lessons ?? []);
    const states = learning?.lessonStates ?? {};
    const done = lessons.filter((l) => states[l.id] === "watched").length;
    const next = lessons.find((l) => states[l.id] !== "watched") ?? lessons[0] ?? null;
    const pct = lessons.length > 0 ? Math.round((done / lessons.length) * 100) : 0;
    return { allLessons: lessons, completedCount: done, nextLesson: next, progressPct: pct };
  }, [modules, learning?.lessonStates]);

  const labsCount = learning?.items.filter((i) => i.kind === "lab").length ?? 0;
  const assignmentsCount = learning?.items.filter((i) => i.kind === "assignment").length ?? 0;
  const gradesCount = learning?.items.filter((i) => i.status === "graded" || (i.score !== null && i.score !== undefined)).length ?? 0;
  const resourcesCount = learning?.resources.length ?? 0;
  const announcementsCount = learning?.announcements.length ?? 0;

  const tabs: { key: TabKey; label: string }[] = learning
    ? [
        { key: "curriculum", label: "Curriculum" },
        ...(isUniversity || labsCount > 0 ? [{ key: "labs" as const, label: "Labs" }] : []),
        ...(isUniversity || assignmentsCount > 0
          ? [{ key: "assignments" as const, label: "Assignments" }]
          : []),
        ...(isUniversity || resourcesCount > 0
          ? [{ key: "resources" as const, label: "Resources" }]
          : []),
        ...(isUniversity || gradesCount > 0 ? [{ key: "grades" as const, label: "Grades" }] : []),
        ...(isUniversity || announcementsCount > 0
          ? [{ key: "announcements" as const, label: "Announcements" }]
          : []),
      ]
    : [];

  return (
    <div className="flex flex-col pb-12">
      <div ref={heroRef}>
        <CourseHeroBanner
          course={course}
          modulesCount={modules.length}
          actions={
            learning && (
              <div className="flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={() => {
                    if (nextLesson) {
                      setPlaying(nextLesson);
                    } else {
                      setTab("curriculum");
                    }
                  }}
                  className="group/cta inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-md bg-gradient-to-r from-[#c2410c] to-[#ea580c] px-7 text-sm font-semibold text-white shadow-sm transition-all hover:opacity-95"
                >
                  <span>
                    {completedCount === 0
                      ? "Start learning"
                      : completedCount >= allLessons.length
                        ? "Review course"
                        : "Continue learning"}
                  </span>
                  <FluidArrowRight
                    size={16}
                    strokeWidth={2.2}
                    className="transition-transform group-hover/cta:translate-x-0.5"
                  />
                </button>

                <div className="flex flex-col leading-snug">
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-emerald-400">
                    <Check className="size-3.5" strokeWidth={2.75} aria-hidden="true" />
                    You&apos;re enrolled
                  </span>
                  <span className="text-xs text-slate-300/90">
                    {allLessons.length > 0 && completedCount > 0
                      ? `Lifetime access · ${progressPct}% complete (${completedCount}/${allLessons.length})`
                      : "Lifetime access"}
                  </span>
                </div>
              </div>
            )
          }
        />
      </div>

      <Dialog
        open={Boolean(playing && learning)}
        onOpenChange={(open) => {
          if (!open) setPlaying(null);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="max-h-[92vh] w-full max-w-4xl overflow-y-auto border-0 bg-transparent p-0 shadow-none sm:max-w-4xl"
        >
          <DialogTitle className="sr-only">{playing?.title ?? "Lesson player"}</DialogTitle>
          {playing && learning && (
            <LessonPlayer
              key={playing.id}
              lesson={playing}
              slug={course.slug}
              position={learning.positions?.[playing.id] ?? 0}
              onClose={() => setPlaying(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      {isPending ? (
        <div className="mx-auto w-full max-w-[1220px] px-4 pt-6 sm:px-6">
          <BodySkeleton />
        </div>
      ) : isError || !learning ? (
        <div className="mx-auto w-full max-w-[1220px] px-4 pt-6 sm:px-6">
          <QueryErrorState what="your progress in this course" onRetry={() => refetch()} isRetrying={isRefetching} />
        </div>
      ) : (
        <Tabs
          value={tab}
          onValueChange={(value) => setTab(value as TabKey)}
          className="w-full gap-0"
        >
          {/* Full-width flat single-row underline tab bar */}
          <div className="relative z-10 w-full bg-white shadow-[0_6px_18px_-8px_rgba(15,23,42,0.16)]">
            <TabsList
              variant="line"
              aria-label="Course sections"
              className="mx-auto flex h-auto w-full max-w-[1220px] flex-nowrap items-center justify-start gap-7 overflow-x-auto rounded-none border-0 bg-transparent px-4 py-0 shadow-none sm:px-6 group-data-horizontal/tabs:h-auto"
            >
              {tabs.map((t) => (
                <TabsTrigger
                  key={t.key}
                  value={t.key}
                  className="group/tab relative h-13 shrink-0 flex-none rounded-none border-0 border-b-2 border-transparent bg-transparent px-0.5 py-0 text-[14px] font-medium whitespace-nowrap text-slate-600 shadow-none outline-none ring-0 transition-colors after:hidden hover:text-slate-900 focus-visible:ring-0 data-active:border-[#364DD2] data-active:border-t-0 data-active:border-x-0 data-active:bg-transparent data-active:font-semibold data-active:text-[#364DD2] data-active:shadow-none data-active:ring-0"
                >
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <div className="mx-auto flex w-full max-w-[1220px] flex-col gap-6 px-4 pt-6 sm:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-8">
            <div className="min-w-0">
              <TabsContent value="curriculum" className="mt-0 flex flex-col gap-7">
                <WhatYouWillLearnBox course={course} />
                <CurriculumTab modules={modules} learning={learning} onPlay={setPlaying} />
              </TabsContent>
              <TabsContent value="labs" className="mt-0">
                <LabsTab items={learning.items} />
              </TabsContent>
              <TabsContent value="assignments" className="mt-0">
                <AssignmentsTab items={learning.items} />
              </TabsContent>
              <TabsContent value="resources" className="mt-0">
                <ResourcesTab resources={learning.resources} modules={modules} />
              </TabsContent>
              <TabsContent value="grades" className="mt-0">
                <GradesTab items={learning.items} />
              </TabsContent>
              <TabsContent value="announcements" className="mt-0">
                <AnnouncementsTab announcements={learning.announcements} />
              </TabsContent>
            </div>

            {recommendedSkillOsCourse && (
              <aside
                aria-label="Recommended course"
                style={{ "--card-lift": `${heroLift}px` } as React.CSSProperties}
                className="relative z-20 flex w-full flex-col gap-4 lg:mt-[calc(var(--card-lift)*-1)] lg:self-stretch"
              >
                <FloatingCourseCard course={course} recommended={recommendedSkillOsCourse} />
              </aside>
            )}
          </div>

          {((isUniversity && otherUniversityCourses.length > 0) || skillOsCarouselCourses.length > 0) && (
            <div className="mt-12 flex w-full flex-col">
              {isUniversity && otherUniversityCourses.length > 0 && (
                <div className="relative w-full overflow-hidden border-y border-indigo-100/80 py-8">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(118deg, #e9efff 0%, #f5f3ff 42%, #ffffff 68%, #fff1e6 100%)",
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-24 -left-16 h-72 w-72 rounded-full bg-indigo-400/20 blur-3xl"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-[18%] -bottom-24 h-64 w-64 rounded-full bg-violet-300/20 blur-3xl"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-16 -right-12 h-72 w-72 rounded-full bg-orange-300/25 blur-3xl"
                  />
                  <div className="relative mx-auto w-full max-w-[1220px] px-4 sm:px-6">
                    <CourseCarouselSection
                      titlePrefix="Other"
                      titleHighlight="Courses"
                      highlightClass="text-orange-500"
                      subtitle="More courses from your university curriculum."
                      courses={otherUniversityCourses}
                      fallbackThumbnailUrl="/courses/default-course-banner-alt.jpg"
                      logoUrl={universityCatalog?.universityLogoUrl}
                      logoAlt={universityCatalog?.universityName || course.universityName || "University logo"}
                    />
                  </div>
                </div>
              )}
              {skillOsCarouselCourses.length > 0 && (
                <div className="w-full bg-white pt-8">
                  <div className="mx-auto w-full max-w-[1220px] px-4 sm:px-6">
                    <CourseCarouselSection
                      titlePrefix="SkillOS"
                      titleHighlight="Courses"
                      highlightClass="text-[#364DD2]"
                      subtitle="Industry-ready programs to level up your skills."
                      courses={skillOsCarouselCourses}
                      fallbackThumbnailUrl="/courses/default-course-banner.jpg"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <TestimonialsSection course={course} />

          <div className="mx-auto w-full max-w-[1220px] px-4 pt-4 pb-6 sm:px-6">
            <ProfessionalFaqSection
              items={COURSE_LEARNING_FAQS}
              description="Quick answers about lessons, hands-on labs, assignments, grades, and studying on SkillOS."
            />
          </div>
        </Tabs>
      )}
    </div>
  );
}
