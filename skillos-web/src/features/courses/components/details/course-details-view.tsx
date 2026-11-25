"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import type { CourseDetailsDto } from "@/services/courses-api";
import { StudentPortalShell } from "@/components/layout/student-portal-shell";
import { CourseHeroSection } from "./course-hero-section";
import {
  CourseCareerOutcomesSection,
  CourseLabsSection,
  CourseProjectsSection,
  CoursePromotionalBanner,
  CourseRelatedTopics,
  CourseWhatYouWillLearn,
} from "./course-overview-sections";
import { CourseCurriculumAccordion } from "./course-curriculum-accordion";
import { CourseReviewsSection } from "./course-reviews-section";
import { CourseStickyPricingCard } from "./course-sticky-pricing-card";
import {
  CourseInstructorCard,
  CourseSupportCard,
  CourseTargetAudienceCard,
} from "./course-sidebar-cards";

interface CourseDetailsViewProps {
  course: CourseDetailsDto;
}

const NAV_TABS = [
  { id: "overview", label: "Overview", targetId: "overview" },
  { id: "curriculum", label: "Curriculum", targetId: "curriculum" },
  { id: "labs", label: "Lab", targetId: "labs" },
  {
    id: "career-outcomes",
    label: "Career Outcomes",
    targetId: "career-outcomes",
  },
  { id: "projects", label: "Projects", targetId: "projects" },
  { id: "instructor", label: "Instructor", targetId: "instructor" },
  { id: "reviews", label: "Reviews", targetId: "reviews" },
] as const;

export function CourseDetailsView({ course }: CourseDetailsViewProps) {
  const isUniversityCourse = Boolean(course.isUniversityCourse);
  const hasLabLessons = course.modules.some((mod) =>
    mod.lessons.some((lesson) => lesson.lessonType.toLowerCase().includes("lab")),
  );
  const visibleSections: Partial<
    Record<(typeof NAV_TABS)[number]["id"], boolean>
  > = {
    overview: course.whatYouWillLearn.length > 0,
    labs: isUniversityCourse || hasLabLessons,
    projects: isUniversityCourse || course.projects.length > 0,
    instructor: course.instructor !== null,
    "career-outcomes": course.careerOutcomes.length > 0,
  };
  const visibleTabs = NAV_TABS.filter((tab) => visibleSections[tab.id] ?? true);

  const [activeTab, setActiveTab] = useState<string>(
    visibleTabs[0]?.id ?? "curriculum",
  );

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [course.slug]);

  const scrollToSection = (id: string, targetId: string) => {
    setActiveTab(id);
    const el = document.getElementById(targetId);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const scrollToProjects = () => {
    setActiveTab("projects");
    const el = document.getElementById("projects");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <StudentPortalShell showSidebar={false}>
      {/* Hero Section */}
      <CourseHeroSection course={course} />

      {/* Sticky Section Navigation Tabs */}
      <div className="sticky top-[72px] z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur-md lg:top-[84px]">
        <div className="mx-auto flex w-full max-w-[1360px] items-center justify-between gap-2 overflow-x-auto px-4 py-2.5 no-scrollbar sm:px-8 lg:px-12">
          {visibleTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => scrollToSection(tab.id, tab.targetId)}
                className={cn(
                  "shrink-0 rounded-lg px-4 py-2 text-xs font-semibold transition-all sm:text-[13px] cursor-pointer",
                  isActive
                    ? "bg-brand text-white shadow-xs"
                    : "text-slate-600 hover:bg-brand-soft/60 hover:text-brand",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Content Grid */}
      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-7 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
          {/* LEFT COLUMN (8 Cols) */}
          <div className="flex flex-col gap-7 lg:col-span-8">
            <CourseWhatYouWillLearn highlights={course.whatYouWillLearn} />

            <CourseRelatedTopics topics={course.relatedTopics} />

            <CourseCurriculumAccordion
              modules={course.modules}
              totalModules={course.totalModules}
              durationWeeks={course.durationWeeks}
              totalHours={course.totalHours}
            />

            <CoursePromotionalBanner onExploreProjects={scrollToProjects} />

            <CourseLabsSection
              modules={course.modules}
              isUniversityCourse={isUniversityCourse}
            />

            <CourseCareerOutcomesSection outcomes={course.careerOutcomes} />

            <CourseProjectsSection
              projects={course.projects}
              isUniversityCourse={isUniversityCourse}
            />

            <CourseReviewsSection
              averageRating={course.averageRating}
              totalRatings={course.totalRatings}
              reviews={course.reviews}
            />
          </div>

          {/* RIGHT COLUMN: Sidebar (4 Cols) */}
          <aside
            id="pricing-sidebar"
            className="scroll-mt-40 flex flex-col gap-6 lg:col-span-4"
          >
            {!isUniversityCourse && <CourseStickyPricingCard course={course} />}

            <CourseInstructorCard
              instructor={course.instructor}
              isHighlighted={activeTab === "instructor"}
            />

            <CourseTargetAudienceCard audience={course.targetAudience} />

            <CourseSupportCard />
          </aside>
        </div>
      </main>
    </StudentPortalShell>
  );
}
