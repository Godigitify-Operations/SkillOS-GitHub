"use client";

import { useEffect, useMemo, useState } from "react";
import type { CourseDetailsDto } from "@/services/courses-api";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { useCourses } from "../../hooks/use-courses";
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

  const recommendedSkillOsCourse = useMemo(() => {
    const items = skillOsCatalog?.items ?? [];
    return items.find((c) => c.slug !== course.slug) ?? items[0];
  }, [skillOsCatalog, course.slug]);

  const skillOsCarouselCourses = useMemo(() => {
    const items = skillOsCatalog?.items ?? [];
    return items
      .filter((c) => c.slug !== course.slug)
      .map((c) => toCourseCardModel(c, false));
  }, [skillOsCatalog, course.slug]);

  return (
    <div className="flex flex-col pb-12">
      <CourseHeroBanner course={course} modulesCount={modules.length} />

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
              <CurriculumTab modules={modules} />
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

          <aside aria-label="Recommended course" className="relative z-20 flex w-full flex-col gap-4 lg:-mt-[270px] lg:self-stretch">
            <FloatingCourseCard course={course} recommended={recommendedSkillOsCourse} />
          </aside>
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
