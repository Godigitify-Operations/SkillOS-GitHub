"use client";

import { useState, type ComponentType } from "react";
import Link from "next/link";
import { Heart, Layers, Star } from "lucide-react";
import { FaAmazon, FaGoogle, FaMeta, FaMicrosoft } from "react-icons/fa6";
import {
  SiAirbnb,
  SiCloudflare,
  SiDatabricks,
  SiDocker,
  SiGo,
  SiJavascript,
  SiKalilinux,
  SiKubernetes,
  SiLangchain,
  SiNetflix,
  SiNodedotjs,
  SiNvidia,
  SiPandas,
  SiPostgresql,
  SiPython,
  SiReact,
  SiRedis,
  SiRust,
  SiStripe,
  SiTypescript,
  SiVercel,
} from "react-icons/si";
import { COURSES_PATH } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { Course } from "../types/course";

type StackIcon = ComponentType<{ className?: string; "aria-hidden"?: boolean }>;

interface LogoTheme {
  Icon: StackIcon;
  label: string;
  bg: string;
  color: string;
}

function getLogoTheme(course: Course, index: number): LogoTheme {
  const haystack = `${course.title} ${course.category}`.toLowerCase();

  if (haystack.includes("generative ai") || haystack.includes("llm") || haystack.includes("ai")) {
    return { Icon: SiLangchain, label: "LangChain", bg: "#DFF3EC", color: "#1C3C3C" };
  }
  if (haystack.includes("pyspark") || haystack.includes("spark") || haystack.includes("data science")) {
    return { Icon: SiPandas, label: "Pandas", bg: "#E8E6F8", color: "#150458" };
  }
  if (haystack.includes("devops") || haystack.includes("cloud") || haystack.includes("kubernetes")) {
    return { Icon: SiKubernetes, label: "Kubernetes", bg: "#E0EEFF", color: "#326CE5" };
  }
  if (haystack.includes("docker")) {
    return { Icon: SiDocker, label: "Docker", bg: "#E0F2FE", color: "#2496ED" };
  }
  if (haystack.includes("security") || haystack.includes("pentest") || haystack.includes("cyber") || haystack.includes("testing")) {
    return { Icon: SiKalilinux, label: "Kali Linux", bg: "#E4F1FA", color: "#268BEE" };
  }
  if (haystack.includes("system design") || haystack.includes("distributed") || haystack.includes("architecture")) {
    return { Icon: SiRedis, label: "System Design", bg: "#E8ECEA", color: "#1C2421" };
  }
  if (haystack.includes("react") || haystack.includes("next.js") || haystack.includes("nextjs")) {
    return { Icon: SiReact, label: "React / Next.js", bg: "#E0EEFF", color: "#1D4ED8" };
  }
  if (haystack.includes("typescript")) {
    return { Icon: SiTypescript, label: "TypeScript", bg: "#E0EEFF", color: "#2563EB" };
  }
  if (haystack.includes("postgres") || haystack.includes("sql")) {
    return { Icon: SiPostgresql, label: "SQL", bg: "#E6ECF8", color: "#1E40AF" };
  }
  if (haystack.includes("python")) {
    return { Icon: SiPython, label: "Python", bg: "#FFF4CC", color: "#A16207" };
  }
  if (haystack.includes("node")) {
    return { Icon: SiNodedotjs, label: "Node.js", bg: "#DFF3EC", color: "#0F7A5F" };
  }
  if (haystack.includes("rust")) {
    return { Icon: SiRust, label: "Rust", bg: "#F3E8E2", color: "#7C2D12" };
  }
  if (haystack.includes("golang") || /\bgo\b/.test(haystack)) {
    return { Icon: SiGo, label: "Go", bg: "#E0F2FE", color: "#0E7490" };
  }
  if (haystack.includes("javascript")) {
    return { Icon: SiJavascript, label: "JavaScript", bg: "#FEF3C7", color: "#92400E" };
  }

  const fallbacks: Omit<LogoTheme, "Icon" | "label">[] = [
    { bg: "#DFF3EC", color: "#0F7A5F" },
    { bg: "#E0EEFF", color: "#1D4ED8" },
    { bg: "#FFF3D1", color: "#B45309" },
    { bg: "#FCE7EC", color: "#9F1239" },
  ];
  return { Icon: Layers, label: "Course", ...fallbacks[index % fallbacks.length] };
}

interface CompanyBadge {
  Icon: StackIcon;
  name: string;
  color: string;
}

function getCompanyLogos(course: Course): CompanyBadge[] {
  const haystack = `${course.title} ${course.category}`.toLowerCase();

  if (haystack.includes("system design") || haystack.includes("distributed")) {
    return [
      { Icon: FaGoogle, name: "Google", color: "#4285F4" },
      { Icon: FaAmazon, name: "Amazon", color: "#FF9900" },
      { Icon: SiNetflix, name: "Netflix", color: "#E50914" },
      { Icon: FaMeta, name: "Meta", color: "#0668E1" },
    ];
  }
  if (haystack.includes("security") || haystack.includes("pentest") || haystack.includes("cyber")) {
    return [
      { Icon: SiCloudflare, name: "Cloudflare", color: "#F38020" },
      { Icon: FaMicrosoft, name: "Microsoft", color: "#00A4EF" },
      { Icon: FaGoogle, name: "Google", color: "#4285F4" },
      { Icon: SiStripe, name: "Stripe", color: "#635BFF" },
    ];
  }
  if (haystack.includes("devops") || haystack.includes("cloud") || haystack.includes("kubernetes")) {
    return [
      { Icon: FaAmazon, name: "Amazon", color: "#FF9900" },
      { Icon: FaGoogle, name: "Google", color: "#4285F4" },
      { Icon: FaMicrosoft, name: "Microsoft", color: "#00A4EF" },
      { Icon: SiCloudflare, name: "Cloudflare", color: "#F38020" },
    ];
  }
  if (haystack.includes("ai") || haystack.includes("llm") || haystack.includes("generative")) {
    return [
      { Icon: SiNvidia, name: "NVIDIA", color: "#76B900" },
      { Icon: FaGoogle, name: "Google", color: "#4285F4" },
      { Icon: FaMeta, name: "Meta", color: "#0668E1" },
      { Icon: FaMicrosoft, name: "Microsoft", color: "#00A4EF" },
    ];
  }
  if (haystack.includes("data") || haystack.includes("spark") || haystack.includes("sql")) {
    return [
      { Icon: SiDatabricks, name: "Databricks", color: "#FF3621" },
      { Icon: FaAmazon, name: "Amazon", color: "#FF9900" },
      { Icon: FaMeta, name: "Meta", color: "#0668E1" },
      { Icon: SiAirbnb, name: "Airbnb", color: "#FF5A5F" },
    ];
  }
  return [
    { Icon: SiVercel, name: "Vercel", color: "#000000" },
    { Icon: FaMicrosoft, name: "Microsoft", color: "#00A4EF" },
    { Icon: FaMeta, name: "Meta", color: "#0668E1" },
    { Icon: SiStripe, name: "Stripe", color: "#635BFF" },
  ];
}

interface CatalogCourseCardProps {
  course: Course;
  index?: number;
}

export function CatalogCourseCard({ course, index = 0 }: CatalogCourseCardProps) {
  const [saved, setSaved] = useState(false);

  const detailsHref = course.slug
    ? `${COURSES_PATH}/${encodeURIComponent(course.slug)}`
    : null;

  const { Icon: LogoIcon, label: logoLabel, bg: logoBg, color: logoColor } =
    getLogoTheme(course, index);
  const companies = getCompanyLogos(course);

  const hoursLabel = course.totalHours.replace(/\s*total\s*/i, " ").trim();
  const learnersCount = course.totalLearners ?? 0;
  const learnersLabel =
    learnersCount > 0
      ? `${learnersCount.toLocaleString("en-IN")} ${learnersCount === 1 ? "learner" : "learners"}`
      : null;

  const metaParts = [hoursLabel, course.lecturesCount, learnersLabel].filter(Boolean);
  const hasRating = course.rating > 0;
  const isUniversity = Boolean(course.isUniversityCourse || course.semester > 0);

  return (
    <article
      className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-[#E6EBF0] bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0F7A5F]/45 hover:shadow-[0_10px_24px_-12px_rgba(15,122,95,0.18)]"
      style={
        isUniversity
          ? {
              backgroundImage:
                "radial-gradient(circle at 100% 0%, rgba(15, 122, 95, 0.08) 0%, rgba(15, 122, 95, 0.03) 38%, rgba(255, 255, 255, 0) 70%)",
            }
          : undefined
      }
    >
      {/* Top Row: Heading + Save Button (University) OR Pastel Framework Logo + Save Button (Global) */}
      <div className="flex items-start justify-between gap-2">
        {isUniversity ? (
          <div className="min-w-0 flex-1">
            {detailsHref ? (
              <Link href={detailsHref} className="block after:absolute after:inset-0 after:content-['']">
                <h3 className="line-clamp-2 text-[15.5px] leading-snug font-bold text-[#1C2421] transition-colors group-hover:text-[#0F7A5F]">
                  {course.title}
                </h3>
              </Link>
            ) : (
              <h3 className="line-clamp-2 text-[15.5px] leading-snug font-bold text-[#1C2421]">
                {course.title}
              </h3>
            )}
          </div>
        ) : (
          <div
            title={logoLabel}
            className="flex size-12 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: logoBg, color: logoColor }}
          >
            <LogoIcon className="size-6" aria-hidden={true} />
          </div>
        )}

        <button
          type="button"
          onClick={() => setSaved((prev) => !prev)}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${course.title} from saved` : `Save ${course.title} for later`}
          className={cn(
            "relative z-10 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors",
            saved
              ? "bg-[#E6F4EF] text-[#0F7A5F]"
              : "text-[#8A9691] hover:bg-[#F1F5F4] hover:text-[#1C2421]",
          )}
        >
          <Heart
            className={cn("size-4", saved && "fill-[#0F7A5F] text-[#0F7A5F]")}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Title (Global) & Description */}
      <div className={cn(isUniversity ? "mt-1.5" : "mt-3")}>
        {!isUniversity &&
          (detailsHref ? (
            <Link href={detailsHref} className="block after:absolute after:inset-0 after:content-['']">
              <h3 className="line-clamp-2 text-[15.5px] leading-snug font-bold text-[#1C2421] transition-colors group-hover:text-[#0F7A5F]">
                {course.title}
              </h3>
            </Link>
          ) : (
            <h3 className="line-clamp-2 text-[15.5px] leading-snug font-bold text-[#1C2421]">
              {course.title}
            </h3>
          ))}
        {course.tagline && (
          <p
            className={cn(
              "line-clamp-2 text-[12.5px] leading-relaxed text-[#5A6661]",
              !isUniversity && "mt-1.5",
            )}
          >
            {course.tagline}
          </p>
        )}
      </div>

      {/* Level Tag */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex rounded border border-[#D8E1DE] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#1C2421]">
          {course.level}
        </span>
        {isUniversity && course.semester > 0 && course.courseCode && (
          <span className="inline-flex rounded bg-[#F3F6F5] px-2 py-0.5 text-[11px] font-medium text-[#5A6661]">
            Sem {course.semester}
          </span>
        )}
      </div>

      {/* Rating & Meta */}
      <div className="mt-auto space-y-1.5 pt-4">
        {hasRating && (
          <div className="flex items-center gap-1.5 text-[12px]">
            <Star className="size-3.5 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
            <span className="font-bold text-[#1C2421]">{course.rating.toFixed(1)}</span>
            {(course.totalRatings ?? 0) > 0 && (
              <span className="text-[#5A6661]">
                ({(course.totalRatings ?? 0).toLocaleString("en-IN")})
              </span>
            )}
          </div>
        )}
        {metaParts.length > 0 && (
          <p className="text-[12px] text-[#5A6661]">{metaParts.join(" • ")}</p>
        )}

        {!isUniversity && (
          <div className="flex items-center justify-between gap-2 border-t border-[#EDF1F5] pt-3">
            <span className="text-[11.5px] font-medium text-[#5A6661]">Top recruiters</span>
            <div className="flex items-center gap-1.5">
              {companies.map(({ Icon, name, color }) => (
                <span
                  key={name}
                  title={name}
                  style={{ color }}
                  className="flex size-7 items-center justify-center rounded-md border border-[#EDF1F5] bg-[#F7F9F8] transition-opacity hover:opacity-80"
                >
                  <Icon className="size-4" aria-hidden={true} />
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
