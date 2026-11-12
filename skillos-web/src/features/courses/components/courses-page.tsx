"use client";

import { useState, useMemo } from "react";
import { CoursesHeroBanner } from "./courses-hero-banner";
import { CourseModeSwitcher } from "./course-mode-switcher";
import { UniversityHeaderBanner } from "./university-header-banner";
import { SemesterFilterPills } from "./semester-filter-pills";
import { CourseSearchSortBar } from "./course-search-sort-bar";
import { CourseCard } from "./course-card";
import { RecommendedCoursesSection } from "./recommended-courses-section";
import { LearningProgressDashboardCard } from "./learning-progress-dashboard-card";
import { AcademicSemesterProgress } from "./academic-semester-progress";
import { BottomFeatureCards } from "./bottom-feature-cards";
import { MOCK_COURSES, MOCK_SKILL_COURSES } from "../data/mock-courses";
import type { CourseMode } from "../types/course";
import { SearchX } from "lucide-react";

/**
 * CoursesPage orchestrator matching Figma Node #338:5720 & Screenshot:
 * Integrates Hero Banner, Mode Switcher Tabs, University Degree Banner,
 * 8-semester filter pills, search & sort controls, and course cards grid.
 */
export function CoursesPage() {
  const [mode, setMode] = useState<CourseMode>("university");
  const [selectedSemester, setSelectedSemester] = useState<number>(3);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("recommended");

  // Filter courses based on active mode, semester and search query
  const filteredCourses = useMemo(() => {
    const source = mode === "university" ? MOCK_COURSES : MOCK_SKILL_COURSES;

    return source
      .filter((course) => {
        // In university mode, filter by selected semester
        if (mode === "university" && course.semester !== selectedSemester) {
          return false;
        }

        // Apply search query filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = course.title.toLowerCase().includes(q);
          const matchTagline = course.tagline.toLowerCase().includes(q);
          const matchCat = course.category.toLowerCase().includes(q);
          if (!matchTitle && !matchTagline && !matchCat) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "rating") return b.rating - a.rating;
        if (sortBy === "alphabetical") return a.title.localeCompare(b.title);
        return 0; // Default recommended order
      });
  }, [mode, selectedSemester, searchQuery, sortBy]);

  const handleExploreCourses = () => {
    // Smooth scroll down to course listings
    const listings = document.getElementById("course-listings-section");
    listings?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="flex w-full flex-col gap-6">
      {/* 1. Hero Banner (#338:6608) */}
      <section aria-label="Student Portal Hero Banner">
          <CoursesHeroBanner onExplore={handleExploreCourses} />
        </section>

        {/* 2. Mode Switcher Tabs (#338:5895) */}
        <section aria-label="Course Category Selection">
          <CourseModeSwitcher mode={mode} onModeChange={setMode} />
        </section>

        {/* 3. University Degree Banner (Shown in University Mode) (#338:5915) */}
        {mode === "university" && (
          <section aria-label="Enrolled University and Degree Details">
            <UniversityHeaderBanner
              universityName="Chandigarh University"
              degreeName="B.tch Computer Science and Engineering"
              logoUrl="/courses/university-logo.webp"
            />
          </section>
        )}

        {/* 4. Semester Filter Pills (Shown in University Mode) (#338:5923 - #338:5937) */}
        {mode === "university" && (
          <section aria-label="Semester Selection">
            <SemesterFilterPills
              selectedSemester={selectedSemester}
              onSelectSemester={setSelectedSemester}
            />
          </section>
        )}

        {/* 5. Search & Sort Bar (#338:5939) */}
        <section aria-label="Course Search and Filters" id="course-listings-section">
          <CourseSearchSortBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            sortBy={sortBy}
            onSortChange={setSortBy}
            totalResults={filteredCourses.length}
          />
        </section>

        {/* 6. Results Counter */}
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing <strong className="text-slate-800">{filteredCourses.length}</strong> courses
            {mode === "university" ? ` for Semester ${selectedSemester}` : " in Skill Tracks"}
          </span>
          {mode === "university" && (
            <span className="font-medium text-blue-600">B.Tech CSE Syllabus Aligned</span>
          )}
        </div>

        {/* 7. Courses Grid (#338:5956) */}
        <section aria-label="Course Listings">
          {filteredCourses.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCourses.map((course) => (
                <div key={course.id} className="flex justify-center">
                  <CourseCard course={course} />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex min-h-[260px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/60 p-8 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <SearchX className="size-6" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-slate-800">No courses found</h3>
              <p className="mt-1 text-xs text-slate-500">
                No courses match &quot;{searchQuery}&quot; for Semester {selectedSemester}. Try another search term or switch semester.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="mt-4 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-100"
              >
                Clear Search
              </button>
            </div>
          )}
        </section>

        {/* 8. Recommended For You (#338:6330 & #338:6231) */}
        <section aria-label="Recommended Courses">
          <RecommendedCoursesSection onViewAll={() => setMode("skills")} />
        </section>

        {/* 9. Learning Progress Dashboard Card (#338:6342) */}
        <section aria-label="Learning Progress Overview">
          <LearningProgressDashboardCard />
        </section>

        {/* 10. Academic Programs and Current Semester Progress (#338:6425 & #338:6433) */}
        <section aria-label="Academic Degree Programs and Semester Progress">
          <AcademicSemesterProgress />
        </section>

        {/* 11. Bottom Feature Cards: Resources, AI Advisor, Deadlines (#338:6525) */}
        <section aria-label="Academic Resources and Important Deadlines">
          <BottomFeatureCards />
        </section>
      </div>
  );
}
