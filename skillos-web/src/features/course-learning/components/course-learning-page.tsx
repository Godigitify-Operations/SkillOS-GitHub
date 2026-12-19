"use client";

import { useEffect, useMemo, useState } from "react";
import type { LearnerCourseResponse } from "@/services/learner-courses-api";
import type { CourseDetailsDto, LessonDto } from "@/services/courses-api";
import { useCourses, useUniversityCourses } from "@/features/courses/hooks/use-courses";
import { ProfessionalFaqSection } from "@/features/courses/components/professional/professional-faq-section";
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

type TabKey = "curriculum" | "labs" | "assignments" | "resources" | "grades" | "announcements";

function BodySkeleton() {
  return (
    <SkeletonScreen label="Loading your progress" className="flex flex-col gap-4">
      <Skeleton className="h-12 w-full rounded-xl" />
      <Skeleton className="h-64 w-full rounded-2xl" />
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
    return items.find((c) => c.slug !== course.slug) ?? items[0];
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

  const labsCount = learning?.items.filter((i) => i.kind === "lab").length ?? 0;
  const resourcesCount = learning?.resources.length ?? 0;

  const tabs: { key: TabKey; label: string }[] = learning
    ? isUniversity
      ? [
          { key: "curriculum", label: "Curriculum" },
          { key: "labs", label: "Labs" },
          { key: "assignments", label: "Assignments" },
          { key: "resources", label: "Resources" },
          { key: "grades", label: "Grades" },
          { key: "announcements", label: "Announcements" },
        ]
      : [
          { key: "curriculum", label: "Curriculum" },
          ...(labsCount > 0 ? [{ key: "labs" as const, label: "Labs" }] : []),
          ...(resourcesCount > 0 ? [{ key: "resources" as const, label: "Resources" }] : []),
        ]
    : [];

  useEffect(() => {
    if (!playing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPlaying(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [playing]);

  return (
    <div className="flex flex-col pb-12">
      <CourseHeroBanner course={course} modulesCount={modules.length} />

      {playing && learning && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm sm:p-6"
          onClick={() => setPlaying(null)}
        >
          <div
            className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <LessonPlayer
              key={playing.id}
              lesson={playing}
              slug={course.slug}
              position={learning.positions?.[playing.id] ?? 0}
              onClose={() => setPlaying(null)}
            />
          </div>
        </div>
      )}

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

            <aside aria-label="Recommended course" className="relative z-20 flex w-full flex-col gap-4 lg:-mt-[330px] lg:self-stretch">
              <FloatingCourseCard course={course} recommended={recommendedSkillOsCourse} />
            </aside>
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
