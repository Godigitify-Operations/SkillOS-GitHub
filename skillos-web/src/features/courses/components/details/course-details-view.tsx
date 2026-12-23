"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CourseDetailsDto } from "@/services/courses-api";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FluidArrowRight } from "@/utils/fluid_arrow";
import { ProfessionalFaqSection } from "@/features/courses/components/professional/professional-faq-section";
import { CourseHeroBanner } from "@/features/course-learning/components/course-hero-banner";
import { CurriculumTab } from "@/features/course-learning/components/curriculum-tab";
import { FloatingCourseCard } from "@/features/course-learning/components/floating-course-card";
import { WhatYouWillLearnBox } from "@/features/course-learning/components/what-you-will-learn-box";
import {
  CourseCarouselSection,
  toCourseCardModel,
} from "@/features/course-learning/components/course-carousel-section";
import { TestimonialsSection } from "@/features/course-learning/components/testimonials-section";
import { COURSE_LEARNING_FAQS } from "@/features/course-learning/data/course-learning-faqs";
import { sortedModules } from "@/features/course-learning/utils/course-learning";
import { useCourses, useEnrollCourse } from "../../hooks/use-courses";
import {
  CourseCareerOutcomesSection,
  CourseProjectsSection,
  CourseRelatedTopics,
} from "./course-overview-sections";

interface CourseDetailsViewProps {
  course: CourseDetailsDto;
}

type DetailTabKey = "overview" | "curriculum" | "outcomes" | "projects";

export function CourseDetailsView({ course }: CourseDetailsViewProps) {
  const modules = useMemo(() => sortedModules(course.modules), [course.modules]);
  const { data: skillOsCatalog } = useCourses({ page: 1, pageSize: 12 });
  const enrollMutation = useEnrollCourse();

  const hasOutcomes = course.careerOutcomes.length > 0;
  const hasProjects = course.projects.length > 0;

  const tabs: { key: DetailTabKey; label: string }[] = [
    { key: "overview", label: "Overview" },
    { key: "curriculum", label: "Curriculum" },
    ...(hasOutcomes ? [{ key: "outcomes" as const, label: "Career Outcomes" }] : []),
    ...(hasProjects ? [{ key: "projects" as const, label: "Projects" }] : []),
  ];

  const [tab, setTab] = useState<DetailTabKey>("overview");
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

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [course.slug]);

  const recommendedSkillOsCourse = useMemo(() => {
    const items = skillOsCatalog?.items ?? [];
    return items.find((c) => c.slug !== course.slug);
  }, [skillOsCatalog, course.slug]);

  const totalLessons = useMemo(
    () => modules.reduce((acc, m) => acc + (m.lessons?.length ?? 0), 0),
    [modules],
  );

  const displayPrice =
    course.discountedPrice > 0 ? course.discountedPrice : course.basePrice;
  const hasDiscount =
    course.basePrice > 0 &&
    course.discountedPrice > 0 &&
    course.discountedPrice < course.basePrice;

  const skillOsCarouselCourses = useMemo(() => {
    const items = skillOsCatalog?.items ?? [];
    return items
      .filter((c) => c.slug !== course.slug)
      .map((c) => toCourseCardModel(c, false));
  }, [skillOsCatalog, course.slug]);

  return (
    <div className="flex flex-col pb-12">
      <div ref={heroRef}>
        <CourseHeroBanner
          course={course}
          modulesCount={modules.length}
          actions={
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                disabled={enrollMutation.isPending || enrollMutation.isSuccess}
                onClick={() =>
                  enrollMutation.mutate({ slug: course.slug, title: course.title })
                }
                className="group/cta inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-md bg-gradient-to-r from-[#ea580c] to-[#f97316] px-6 text-sm font-semibold text-white shadow-sm transition-all hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-75"
              >
                <span>
                  {enrollMutation.isSuccess
                    ? "Enrolled"
                    : enrollMutation.isPending
                      ? "Enrolling..."
                      : "Enroll Now"}
                </span>
                {!enrollMutation.isSuccess && (
                  <FluidArrowRight
                    size={16}
                    strokeWidth={2.2}
                    className="transition-transform group-hover/cta:translate-x-0.5"
                  />
                )}
              </button>

              <div className="flex flex-wrap items-baseline gap-2.5">
                {displayPrice > 0 ? (
                  <>
                    <span className="text-[22px] font-bold text-white tabular-nums">
                      ₹{Math.round(displayPrice).toLocaleString("en-IN")}
                    </span>
                    {hasDiscount && (
                      <span className="text-sm font-medium text-slate-400 line-through tabular-nums">
                        ₹{Math.round(course.basePrice).toLocaleString("en-IN")}
                      </span>
                    )}
                    {hasDiscount && course.discountPercentage > 0 && (
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                        {course.discountPercentage}% off
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-[20px] font-bold text-emerald-300">Free</span>
                )}
              </div>
            </div>
          }
        />
      </div>

      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as DetailTabKey)}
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
            <TabsContent value="overview" className="mt-0 flex flex-col gap-7">
              <WhatYouWillLearnBox course={course} />
              <CourseRelatedTopics topics={course.relatedTopics} />
              {modules.length > 0 && (
                <section className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="m-0 text-[16px] font-bold text-slate-900">
                      Course Curriculum
                    </h2>
                    <p className="m-0 mt-1 text-[13px] text-slate-600">
                      {modules.length} {modules.length === 1 ? "module" : "modules"}
                      {totalLessons > 0
                        ? ` · ${totalLessons} ${totalLessons === 1 ? "lesson" : "lessons"}`
                        : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab("curriculum")}
                    className="shrink-0 cursor-pointer rounded-lg border border-[#364DD2]/25 bg-[#364DD2]/5 px-4 py-2 text-[13px] font-semibold text-[#364DD2] transition-colors hover:bg-[#364DD2]/10"
                  >
                    View full curriculum
                  </button>
                </section>
              )}
            </TabsContent>
            <TabsContent value="curriculum" className="mt-0">
              <CurriculumTab modules={modules} />
            </TabsContent>
            {hasOutcomes && (
              <TabsContent value="outcomes" className="mt-0">
                <CourseCareerOutcomesSection outcomes={course.careerOutcomes} />
              </TabsContent>
            )}
            {hasProjects && (
              <TabsContent value="projects" className="mt-0">
                <CourseProjectsSection projects={course.projects} isUniversityCourse={false} />
              </TabsContent>
            )}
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

        {skillOsCarouselCourses.length > 0 && (
          <div className="mt-12 w-full bg-white pt-8">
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

        <TestimonialsSection course={course} />

        <div className="mx-auto w-full max-w-[1220px] px-4 pt-4 pb-6 sm:px-6">
          <ProfessionalFaqSection
            items={COURSE_LEARNING_FAQS}
            description="Quick answers about lessons, hands-on labs, certificates, and studying on SkillOS."
          />
        </div>
      </Tabs>
    </div>
  );
}
