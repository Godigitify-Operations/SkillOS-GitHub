"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Star,
  BookOpen,
  Sparkles,
  Building2,
  Terminal,
  Database,
  Laptop,
  Award,
} from "lucide-react";
import { useCourses } from "../../hooks/use-courses";
import { courseDetailsPath } from "@/lib/routes";

export interface ProfessionalCategoryCourse {
  id: string;
  slug: string;
  title: string;
  partner: string;
  rating: number;
  reviewCount: string;
  type: string; // e.g. "Specialization", "Professional Certificate", "Course"
  category: "business" | "ai" | "data-science" | "computer-science" | "it" | "personal-dev";
  thumbnailGradient: string;
  badge?: string;
}

export const CATEGORIES = [
  { id: "ai", label: "Artificial Intelligence", icon: Sparkles },
  { id: "business", label: "Business", icon: Building2 },
  { id: "data-science", label: "Data Science", icon: Database },
  { id: "computer-science", label: "Computer Science", icon: Terminal },
  { id: "it", label: "Information Technology", icon: Laptop },
  { id: "personal-dev", label: "Personal Development", icon: Award },
  // { id: "all", label: "View All", icon: Layers },
] as const;

export const DEFAULT_CATEGORY_COURSES: ProfessionalCategoryCourse[] = [
  // AI Courses
  {
    id: "pro-c-1",
    slug: "ai-basics",
    title: "AI Basics for Product & Tech",
    partner: "Techlearns AI Lab",
    rating: 4.8,
    reviewCount: "147K",
    type: "Specialization",
    category: "ai",
    thumbnailGradient: "from-blue-600 to-indigo-800",
    badge: "Trending",
  },
  {
    id: "pro-c-2",
    slug: "deep-learning-specialization",
    title: "Deep Learning & Neural Nets",
    partner: "DeepLearning.AI",
    rating: 4.9,
    reviewCount: "210K",
    type: "Specialization",
    category: "ai",
    thumbnailGradient: "from-indigo-600 to-purple-800",
    badge: "Popular",
  },
  {
    id: "pro-c-4",
    slug: "llm-agent-architectures",
    title: "LLM Agent Architectures & Swarms",
    partner: "Techlearns Industry Lab",
    rating: 4.9,
    reviewCount: "68K",
    type: "Professional Certificate",
    category: "ai",
    thumbnailGradient: "from-violet-600 to-fuchsia-800",
    badge: "New",
  },
  {
    id: "pro-c-9",
    slug: "generative-ai-production",
    title: "Generative AI Systems in Production",
    partner: "Google Cloud Institute",
    rating: 4.9,
    reviewCount: "94K",
    type: "Specialization",
    category: "ai",
    thumbnailGradient: "from-blue-700 to-cyan-800",
  },

  // Business Courses
  {
    id: "pro-c-5",
    slug: "business-analytics-executive",
    title: "Business Analytics & Strategy",
    partner: "Techlearns Business Institute",
    rating: 4.7,
    reviewCount: "115K",
    type: "Specialization",
    category: "business",
    thumbnailGradient: "from-amber-600 to-orange-800",
  },
  {
    id: "pro-c-10",
    slug: "product-management-tech",
    title: "Product Management for Tech Leads",
    partner: "Chandigarh University",
    rating: 4.8,
    reviewCount: "86K",
    type: "Professional Certificate",
    category: "business",
    thumbnailGradient: "from-orange-600 to-amber-700",
    badge: "Bestseller",
  },
  {
    id: "pro-c-11",
    slug: "fintech-cloud-systems",
    title: "FinTech Architecture & Payments",
    partner: "Techlearns Finance Lab",
    rating: 4.7,
    reviewCount: "52K",
    type: "Specialization",
    category: "business",
    thumbnailGradient: "from-emerald-600 to-teal-800",
  },

  // Data Science Courses
  {
    id: "pro-c-6",
    slug: "modern-data-engineering",
    title: "Modern Data Engineering with DBT & Snowflake",
    partner: "Techlearns Cloud Center",
    rating: 4.8,
    reviewCount: "84K",
    type: "Professional Certificate",
    category: "data-science",
    thumbnailGradient: "from-cyan-600 to-blue-800",
  },
  {
    id: "pro-c-12",
    slug: "applied-data-science-python",
    title: "Applied Data Science with Python & Spark",
    partner: "DeepLearning.AI",
    rating: 4.9,
    reviewCount: "162K",
    type: "Specialization",
    category: "data-science",
    thumbnailGradient: "from-teal-600 to-emerald-800",
    badge: "Popular",
  },
  {
    id: "pro-c-13",
    slug: "advanced-bi-tableau",
    title: "Enterprise BI & Data Storytelling",
    partner: "Techlearns Analytics",
    rating: 4.7,
    reviewCount: "48K",
    type: "Course",
    category: "data-science",
    thumbnailGradient: "from-sky-600 to-indigo-800",
  },

  // Computer Science Courses
  {
    id: "pro-c-3",
    slug: "fullstack-ai-microservices",
    title: "Full-Stack AI Microservices with FastAPI & React",
    partner: "Chandigarh University",
    rating: 4.8,
    reviewCount: "92K",
    type: "Specialization",
    category: "computer-science",
    thumbnailGradient: "from-emerald-600 to-teal-800",
    badge: "New",
  },
  {
    id: "pro-c-14",
    slug: "distributed-systems-go",
    title: "High-Performance Distributed Systems in Go",
    partner: "Techlearns Core Lab",
    rating: 4.9,
    reviewCount: "74K",
    type: "Specialization",
    category: "computer-science",
    thumbnailGradient: "from-indigo-600 to-blue-900",
  },
  {
    id: "pro-c-15",
    slug: "system-design-interview-prep",
    title: "Advanced System Design for Senior Roles",
    partner: "Techlearns Industry Mentors",
    rating: 4.9,
    reviewCount: "135K",
    type: "Professional Certificate",
    category: "computer-science",
    thumbnailGradient: "from-purple-700 to-indigo-900",
    badge: "Trending",
  },

  // Information Technology Courses
  {
    id: "pro-c-7",
    slug: "cloud-devops-kubernetes",
    title: "Cloud DevOps, CI/CD & Kubernetes",
    partner: "Chandigarh University",
    rating: 4.8,
    reviewCount: "130K",
    type: "Specialization",
    category: "it",
    thumbnailGradient: "from-sky-600 to-blue-800",
    badge: "Popular",
  },
  {
    id: "pro-c-16",
    slug: "cybersecurity-zero-trust",
    title: "Cybersecurity & Zero Trust Architecture",
    partner: "Techlearns Security Lab",
    rating: 4.8,
    reviewCount: "88K",
    type: "Professional Certificate",
    category: "it",
    thumbnailGradient: "from-slate-700 to-zinc-900",
  },
  {
    id: "pro-c-17",
    slug: "site-reliability-engineering",
    title: "Site Reliability Engineering (SRE) Mastery",
    partner: "Google Cloud Institute",
    rating: 4.9,
    reviewCount: "65K",
    type: "Specialization",
    category: "it",
    thumbnailGradient: "from-blue-600 to-teal-800",
  },

  // Personal Development Courses
  {
    id: "pro-c-8",
    slug: "executive-leadership-tech",
    title: "Executive Tech Leadership & Team Scale",
    partner: "Techlearns Executive Institute",
    rating: 4.9,
    reviewCount: "43K",
    type: "Professional Certificate",
    category: "personal-dev",
    thumbnailGradient: "from-rose-600 to-pink-800",
  },
  {
    id: "pro-c-18",
    slug: "technical-communication-influence",
    title: "Technical Communication & Strategic Influence",
    partner: "Techlearns Leadership Center",
    rating: 4.8,
    reviewCount: "37K",
    type: "Course",
    category: "personal-dev",
    thumbnailGradient: "from-purple-600 to-rose-700",
  },
];

interface ProfessionalCategoriesSectionProps {
  searchQuery?: string;
}

/**
 * Working Professional Category Explorer & Grid
 * Matches Figma Frame #314:5360, #314:4695, #314:4721, #314:4782, #314:4843
 */
export function ProfessionalCategoriesSection({
  searchQuery = "",
}: ProfessionalCategoriesSectionProps) {
  const [activeCategory, setActiveCategory] = useState<string>("ai");
  const [showAll, setShowAll] = useState<boolean>(false);
  const { data: realCoursesData } = useCourses();

  const realSlugs = useMemo(() => {
    return new Set(realCoursesData?.items?.map((c) => c.slug).filter(Boolean) || []);
  }, [realCoursesData]);

  const allCourses = useMemo(() => {
    if (realCoursesData?.items && realCoursesData.items.length > 0) {
      const realMapped: ProfessionalCategoryCourse[] = realCoursesData.items.map((c, idx) => ({
        id: c.id.toString(),
        slug: c.slug,
        title: c.title,
        partner: c.instructorName || "Techlearns Academy",
        rating: Number(c.averageRating || 4.8),
        reviewCount: `${c.totalRatings || 100}`,
        type: c.badgeText || "Course",
        category: "computer-science",
        thumbnailGradient: DEFAULT_CATEGORY_COURSES[idx % DEFAULT_CATEGORY_COURSES.length]?.thumbnailGradient || "from-blue-600 to-indigo-800",
        badge: c.badgeText ?? undefined,
      }));
      return [...realMapped, ...DEFAULT_CATEGORY_COURSES];
    }
    return DEFAULT_CATEGORY_COURSES;
  }, [realCoursesData]);

  // Filter courses by category and optional search query
  const filteredCourses = useMemo(() => {
    return allCourses.filter((course) => {
      const matchesCategory =
        activeCategory === "all" || course.category === activeCategory;
      const matchesSearch =
        searchQuery.trim().length === 0 ||
        course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.partner.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [allCourses, activeCategory, searchQuery]);

  const displayedCourses = showAll
    ? filteredCourses
    : filteredCourses.slice(0, 8);

  return (
    <section id="explore-courses" className="space-y-8">
      {/* Title */}
      <div className="text-center">
        <h2 className="text-2xl font-semibold tracking-tight text-[#0D0F12] sm:text-3xl">
          Explore categories
        </h2>
      </div>

      {/* Category Pills Matching Figma #314:4695 */}
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.id;
          const Icon = cat.icon;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setActiveCategory(cat.id);
                setShowAll(false);
              }}
              className={`inline-flex h-[38px] items-center gap-2 rounded-full px-4.5 text-sm font-medium transition-all cursor-pointer ${
                isActive
                  ? "bg-[#3546CA] text-white shadow-xs"
                  : "border border-[#D4D4D4] bg-[#F2F2F2] text-[#0D0F12] hover:bg-[#EAEAEA]"
              }`}
            >
              <Icon className="size-4 shrink-0" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Courses Grid Matching Figma #314:4721 & #314:4782 */}
      {displayedCourses.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 py-12 text-center bg-white">
          <BookOpen className="size-10 text-slate-400" />
          <p className="mt-3 text-sm font-semibold text-slate-700">
            No courses found in this category
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try selecting another category or clearing your search filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {displayedCourses.map((course) => (
            <div
              key={course.id}
              className="group flex flex-col justify-between overflow-hidden rounded-[16px] border border-[#C1CBDB] bg-white p-2.5 shadow-xs transition-all hover:border-[#3546CA] hover:shadow-md"
            >
              <div>
                {/* Thumbnail Preview (#314:4723) */}
                <div
                  className={`relative flex h-[130px] w-full items-center justify-center overflow-hidden rounded-[8px] bg-gradient-to-br ${course.thumbnailGradient}`}
                >
                  <span className="font-mono text-xs font-bold tracking-wider text-white/90 uppercase">
                    Techlearns Course
                  </span>
                  {course.badge && (
                    <span className="absolute top-2 right-2 rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-slate-900 shadow-xs">
                      {course.badge}
                    </span>
                  )}
                </div>

                {/* Partner Row (#314:4727 & #314:4729) */}
                <div className="mt-3 flex items-center gap-2 px-1">
                  <div className="flex size-[18px] items-center justify-center rounded-[4px] border border-[#C1CBDB] bg-slate-100 text-[10px] font-bold text-[#3546CA]">
                    {course.partner.charAt(0)}
                  </div>
                  <span className="truncate text-xs font-semibold text-[#0D0F12]">
                    {course.partner}
                  </span>
                </div>

                {/* Title (#314:4726) */}
                <h3 className="mt-2 line-clamp-2 px-1 text-sm sm:text-[15px] font-semibold text-[#0D0F12] group-hover:text-[#3546CA] leading-snug">
                  {course.title}
                </h3>

                {/* Rating Row (#314:4731) */}
                <div className="mt-1.5 flex items-center gap-1 px-1 text-xs text-[#48546E]">
                  <Star className="size-3.5 fill-amber-400 text-amber-400" />
                  <span className="font-semibold text-slate-800">
                    {course.rating.toFixed(1)}
                  </span>
                  <span>({course.reviewCount}) · {course.type}</span>
                </div>
              </div>

              {/* Action Buttons (#314:4733 & #314:4735) */}
              <div className="mt-4 space-y-2">
                <Link
                  href={courseDetailsPath(course.slug && realSlugs.has(course.slug) ? course.slug : null)}
                  className="block text-center text-xs font-semibold text-[#3546CA] underline decoration-[#3546CA]/50 hover:decoration-[#3546CA]"
                >
                  View Details
                </Link>

                <Link
                  href={courseDetailsPath(course.slug && realSlugs.has(course.slug) ? course.slug : null)}
                  className="flex h-10 w-full items-center justify-center rounded-[10px] bg-[#E4E9FE] text-xs font-semibold text-[#3546CA] transition-all hover:bg-[#3546CA] hover:text-white cursor-pointer shadow-xs"
                >
                  Enroll Now
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* View All Button Matching Figma #314:4843 */}
      {filteredCourses.length > 8 && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="flex h-11 w-[231px] items-center justify-center rounded-[12px] bg-[#3546CA] text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#2836a5] cursor-pointer"
          >
            {showAll ? "Show Less" : "View All"}
          </button>
        </div>
      )}
    </section>
  );
}
