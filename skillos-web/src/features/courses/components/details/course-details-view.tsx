"use client";

import { useEffect, useMemo, useState } from "react";
import type { CourseDetailsDto } from "@/services/courses-api";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProfessionalFaqSection } from "@/features/courses/components/professional/professional-faq-section";
import { CurriculumTab } from "@/features/course-learning/components/curriculum-tab";
import { WhatYouWillLearnBox } from "@/features/course-learning/components/what-you-will-learn-box";
import {
  CourseCarouselSection,
  toCourseCardModel,
} from "@/features/course-learning/components/course-carousel-section";
import { TestimonialsSection } from "@/features/course-learning/components/testimonials-section";
import { COURSE_LEARNING_FAQS } from "@/features/course-learning/data/course-learning-faqs";
import { sortedModules } from "@/features/course-learning/utils/course-learning";
import { useCourses, useEnrollCourse } from "../../hooks/use-courses";
import { CourseCertificateCard } from "./course-certificate-card";
import { CourseDetailHeroBanner } from "./course-detail-hero-banner";
import { CourseSidebarTestimonialCard } from "./course-sidebar-testimonial-card";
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

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [course.slug]);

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
      <div className="mx-auto w-full max-w-[1300px] px-4 pt-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-12">
          <div className="flex min-w-0 flex-col gap-5">
            <CourseDetailHeroBanner
              course={course}
              modulesCount={modules.length}
              lessonsCount={totalLessons}
              showProgress={false}
              metaFooter={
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
              }
              ctaLabel={
                enrollMutation.isSuccess
                  ? "Enrolled"
                  : enrollMutation.isPending
                    ? "Enrolling..."
                    : "Enroll Now"
              }
              ctaDisabled={enrollMutation.isPending || enrollMutation.isSuccess}
              onCtaClick={() =>
                enrollMutation.mutate({ slug: course.slug, title: course.title })
              }
            />

            <Tabs
              value={tab}
              onValueChange={(value) => setTab(value as DetailTabKey)}
              className="w-full gap-5"
            >
              <div className="border-b border-[#E6EBF0]">
                <TabsList
                  variant="line"
                  aria-label="Course sections"
                  className="flex h-auto w-full flex-nowrap items-center justify-start gap-6 overflow-x-auto rounded-none border-0 bg-transparent p-0 shadow-none group-data-horizontal/tabs:h-auto"
                >
                  {tabs.map((t) => (
                    <TabsTrigger
                      key={t.key}
                      value={t.key}
                      className="relative h-11 shrink-0 flex-none rounded-none border-0 border-b-2 border-transparent bg-transparent px-0.5 py-0 text-[14px] font-medium whitespace-nowrap text-[#5A6661] shadow-none outline-none ring-0 transition-colors after:hidden hover:text-[#1C2421] focus-visible:ring-0 data-active:border-[#0F7A5F] data-active:border-t-0 data-active:border-x-0 data-active:bg-transparent data-active:font-semibold data-active:text-[#0F7A5F] data-active:shadow-none data-active:ring-0"
                    >
                      {t.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </div>

              <div className="min-w-0">
                <TabsContent value="overview" className="mt-0 flex flex-col gap-6">
                  <WhatYouWillLearnBox course={course} />
                  <CourseRelatedTopics topics={course.relatedTopics} />
                  {modules.length > 0 && (
                    <section className="flex flex-col gap-3 rounded-2xl border border-[#E6EBF0] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h2 className="m-0 text-[16px] font-bold text-[#1C2421]">
                          Course Curriculum
                        </h2>
                        <p className="m-0 mt-1 text-[13px] text-[#5A6661]">
                          {modules.length} {modules.length === 1 ? "module" : "modules"}
                          {totalLessons > 0
                            ? ` · ${totalLessons} ${totalLessons === 1 ? "lesson" : "lessons"}`
                            : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTab("curriculum")}
                        className="shrink-0 cursor-pointer rounded-md border border-[#0F7A5F]/25 bg-[#E6F4EF] px-4 py-2 text-[13px] font-semibold text-[#0F7A5F] transition-colors hover:bg-[#d5ece3]"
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
                    <CourseCareerOutcomesSection outcomes={course.careerOutcomes} course={course} />
                  </TabsContent>
                )}
                {hasProjects && (
                  <TabsContent value="projects" className="mt-0">
                    <CourseProjectsSection projects={course.projects} isUniversityCourse={false} />
                  </TabsContent>
                )}
              </div>
            </Tabs>
          </div>

          <aside className="flex flex-col gap-5">
            <CourseCertificateCard hiringCourse={course} />
            <CourseSidebarTestimonialCard course={course} />
          </aside>
        </div>
      </div>

      {skillOsCarouselCourses.length > 0 && (
        <div className="mt-12 w-full pt-8">
          <div className="mx-auto w-full max-w-[1300px] px-4 sm:px-6">
            <CourseCarouselSection
              titlePrefix="SkillOS"
              titleHighlight="Courses"
              subtitle="Industry-ready programs to level up your skills."
              courses={skillOsCarouselCourses}
              fallbackThumbnailUrl="/courses/default-course-banner.jpg"
            />
          </div>
        </div>
      )}

      <TestimonialsSection course={course} />

      <div className="mx-auto w-full max-w-[1300px] px-4 pt-4 pb-6 sm:px-6">
        <ProfessionalFaqSection
          items={COURSE_LEARNING_FAQS}
          description="Quick answers about lessons, hands-on labs, certificates, and studying on SkillOS."
        />
      </div>
    </div>
  );
}
