"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { useCourses } from "../../hooks/use-courses";
import { courseDetailsPath } from "@/lib/routes";

interface InDemandCourse {
  id: string;
  slug: string;
  title: string;
  partner: string;
  rating: number;
  reviews: string;
  type: string;
  gradient: string;
}

const IN_DEMAND_COURSES: InDemandCourse[] = [
  {
    id: "id-1",
    slug: "ai-engineer-career-path",
    title: "AI Engineer Career Path",
    partner: "Techlearns AI Lab",
    rating: 4.9,
    reviews: "184K",
    type: "Career Certificate",
    gradient: "from-emerald-600 to-teal-800",
  },
  {
    id: "id-2",
    slug: "data-scientist-specialization",
    title: "Data Scientist Specialization",
    partner: "DeepLearning.AI",
    rating: 4.8,
    reviews: "142K",
    type: "Specialization",
    gradient: "from-teal-600 to-cyan-800",
  },
  {
    id: "id-3",
    slug: "full-stack-cloud-developer",
    title: "Full Stack Cloud Developer",
    partner: "Chandigarh University",
    rating: 4.8,
    reviews: "97K",
    type: "Professional Certificate",
    gradient: "from-emerald-700 to-green-900",
  },
  {
    id: "id-4",
    slug: "cybersecurity-analyst-pro",
    title: "Cybersecurity Analyst Pro",
    partner: "Techlearns Security Lab",
    rating: 4.9,
    reviews: "112K",
    type: "Professional Certificate",
    gradient: "from-teal-700 to-emerald-900",
  },
];

/**
 * In-Demand Career Courses Section
 * Matches Figma Frame #314:5362
 * Fills: rgba(21, 158, 75, 0.17), Emerald accent #149D4B
 */
export function ProfessionalInDemandSection() {
  const { data: realCoursesData } = useCourses();
  const realSlugs = useMemo(() => new Set(realCoursesData?.items?.map((c) => c.slug).filter(Boolean) || []), [realCoursesData]);

  return (
    <section className="-mx-4 sm:-mx-8 border-y border-[#149D4B]/20 bg-[#159E4B]/[0.17] py-10 sm:py-12 px-4 sm:px-8">
      {/* Title */}
      <div className="text-center">
        <h2 className="text-2xl font-semibold tracking-tight text-[#0D0F12] sm:text-[30px] sm:leading-tight">
          Get job-ready for an in-demand career Courses
        </h2>
      </div>

      {/* 4 Cards Grid */}
      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {IN_DEMAND_COURSES.map((course) => (
            <div
              key={course.id}
              className="group flex flex-col justify-between overflow-hidden rounded-[16px] border border-[#C1CBDB] bg-white p-2.5 shadow-xs transition-all hover:border-[#149D4B] hover:shadow-md"
            >
              <div>
                {/* Preview Thumbnail */}
                <div
                  className={`flex h-[130px] w-full items-center justify-center overflow-hidden rounded-[8px] bg-gradient-to-br ${course.gradient}`}
                >
                  <span className="font-mono text-xs font-bold tracking-wider text-white/90 uppercase">
                    Career Path
                  </span>
                </div>

                {/* Partner */}
                <div className="mt-3 flex items-center gap-2 px-1">
                  <div className="flex size-[18px] items-center justify-center rounded-[4px] border border-emerald-200 bg-emerald-50 text-[10px] font-bold text-[#149D4B]">
                    {course.partner.charAt(0)}
                  </div>
                  <span className="truncate text-xs font-semibold text-[#0D0F12]">
                    {course.partner}
                  </span>
                </div>

                {/* Title */}
                <h3 className="mt-2 line-clamp-2 px-1 text-sm sm:text-[15px] font-semibold text-[#0D0F12] group-hover:text-[#149D4B] leading-snug">
                  {course.title}
                </h3>

                {/* Rating */}
                <div className="mt-1.5 flex items-center gap-1 px-1 text-xs text-[#48546E]">
                  <Star className="size-3.5 fill-amber-400 text-amber-400" />
                  <span className="font-semibold text-slate-800">
                    {course.rating.toFixed(1)}
                  </span>
                  <span>({course.reviews}) · {course.type}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="mt-4 space-y-2">
                <Link
                  href={courseDetailsPath(course.slug && realSlugs.has(course.slug) ? course.slug : null)}
                  className="block text-center text-xs font-semibold text-[#149D4B] underline decoration-[#149D4B]/50 hover:decoration-[#149D4B]"
                >
                  View Details
                </Link>

                <button
                  type="button"
                  onClick={() =>
                    toast.success(`Enrolled in "${course.title}"!`, {
                      description: "Course materials have been added to your learning dashboard.",
                    })
                  }
                  className="flex h-10 w-full items-center justify-center rounded-[10px] bg-[#149D4B] text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#0f803c] cursor-pointer active:scale-95"
                >
                  Enroll Now
                </button>
              </div>
            </div>
          ))}
        </div>
    </section>
  );
}

