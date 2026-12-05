"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Star, Flame, Sparkles, Brain, ArrowUpRight } from "lucide-react";
import { useCourses } from "../../hooks/use-courses";
import { courseDetailsPath } from "@/lib/routes";

interface CuratedCardData {
  id: string;
  slug: string;
  title: string;
  rating: number;
  gradient: string;
}

interface CuratedColumnData {
  title: string;
  bgColor: string;
  textColor: string;
  icon: typeof Flame;
  courses: CuratedCardData[];
}

const CURATED_COLUMNS: CuratedColumnData[] = [
  {
    title: "Most Popular",
    bgColor: "bg-[#D1D9FD]",
    textColor: "text-[#0D0F12]",
    icon: Flame,
    courses: [
      {
        id: "pop-1",
        slug: "foundations-of-cybersecurity",
        title: "Foundations of Cybersecurity",
        rating: 4.8,
        gradient: "from-blue-600 to-indigo-700",
      },
      {
        id: "pop-2",
        slug: "deep-learning-nlp",
        title: "Deep Learning & NLP Mastery",
        rating: 4.9,
        gradient: "from-indigo-600 to-blue-800",
      },
      {
        id: "pop-3",
        slug: "full-stack-react-fastapi",
        title: "Full-Stack React & FastAPI",
        rating: 4.8,
        gradient: "from-sky-600 to-indigo-700",
      },
    ],
  },
  {
    title: "New Courses",
    bgColor: "bg-[#EFE4FD]",
    textColor: "text-[#0D0F12]",
    icon: Sparkles,
    courses: [
      {
        id: "new-1",
        slug: "agentic-ai-orchestration",
        title: "Agentic AI & Multi-Agent Swarms",
        rating: 4.9,
        gradient: "from-purple-600 to-violet-800",
      },
      {
        id: "new-2",
        slug: "cloud-native-microservices",
        title: "Cloud-Native Go Microservices",
        rating: 4.8,
        gradient: "from-fuchsia-600 to-purple-800",
      },
      {
        id: "new-3",
        slug: "rag-systems-production",
        title: "Production RAG & Vector DBs",
        rating: 4.9,
        gradient: "from-violet-600 to-indigo-800",
      },
    ],
  },
  {
    title: "Suggested AI Courses",
    bgColor: "bg-[#FEF6E6]",
    textColor: "text-[#0D0F12]",
    icon: Brain,
    courses: [
      {
        id: "ai-1",
        slug: "prompt-engineering-enterprise",
        title: "Enterprise Prompt Engineering",
        rating: 4.8,
        gradient: "from-amber-600 to-orange-700",
      },
      {
        id: "ai-2",
        slug: "evaluating-llm-applications",
        title: "Evaluating & Monitoring LLMs",
        rating: 4.9,
        gradient: "from-yellow-600 to-amber-800",
      },
      {
        id: "ai-3",
        slug: "multimodal-ai-systems",
        title: "Multimodal AI Architectures",
        rating: 4.8,
        gradient: "from-orange-600 to-red-700",
      },
    ],
  },
];

/**
 * Curated Triplet Columns
 * Matches Figma Node #314:4583 (Most Popular: #D1D9FD, New Courses: #EFE4FD, Suggested AI Courses: #FEF6E6)
 */
export function ProfessionalCuratedTriplets() {
  const { data: realCoursesData } = useCourses();

  const realSlugs = useMemo(() => {
    return new Set(realCoursesData?.items?.map((c) => c.slug).filter(Boolean) || []);
  }, [realCoursesData]);

  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {CURATED_COLUMNS.map((column) => {
        const Icon = column.icon;

        return (
          <div
            key={column.title}
            className={`flex min-h-[334px] flex-col justify-between rounded-lg ${column.bgColor} p-4 shadow-xs`}
          >
            {/* Header */}
            <div className="flex items-center gap-2 pb-3">
              <Icon className="size-5 text-slate-800" />
              <h3 className="text-base font-semibold text-[#0D0F12]">
                {column.title}
              </h3>
            </div>

            {/* 3 Course Cards */}
            <div className="space-y-2.5">
              {column.courses.map((course) => (
                <div
                  key={course.id}
                  className="flex h-[84px] items-center gap-3 rounded-lg bg-white p-2 shadow-2xs transition-all hover:shadow-xs"
                >
                  {/* Thumbnail 68x68 */}
                  <div
                    className={`flex size-[68px] shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${course.gradient}`}
                  >
                    <span className="font-mono text-[9px] font-bold text-white/90 uppercase">
                      Course
                    </span>
                  </div>

                  {/* Details */}
                  <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                    <div className="flex items-start justify-between gap-1">
                      <h4 className="line-clamp-1 text-sm font-semibold text-[#0D0F12]">
                        {course.title}
                      </h4>
                      <div className="flex shrink-0 items-center gap-0.5 text-xs text-[#48546E]">
                        <Star className="size-3 fill-amber-400 text-amber-400" />
                        <span className="font-medium">{course.rating.toFixed(1)}</span>
                      </div>
                    </div>

                    <Link
                      href={courseDetailsPath(course.slug && realSlugs.has(course.slug) ? course.slug : null)}
                      className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#0056D2] hover:underline"
                    >
                      <span>View Details</span>
                      <ArrowUpRight className="size-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}

