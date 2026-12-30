"use client";

import type { ComponentType } from "react";
import { FaAmazon, FaGoogle, FaMeta, FaMicrosoft, FaUber } from "react-icons/fa6";
import {
  SiAirbnb,
  SiCloudflare,
  SiDatabricks,
  SiNetflix,
  SiNvidia,
  SiSnowflake,
  SiStripe,
  SiVercel,
} from "react-icons/si";
import type { CourseDetailsDto } from "@/services/courses-api";
import { cn } from "@/lib/utils";

type LogoIcon = ComponentType<{ className?: string; "aria-hidden"?: boolean }>;

interface CompanyEntry {
  name: string;
  Icon: LogoIcon;
  color: string;
}

export function getCompaniesForCourse(
  course: Pick<CourseDetailsDto, "title" | "category">,
): CompanyEntry[] {
  const hay = `${course.title} ${course.category}`.toLowerCase();

  if (hay.includes("system design") || hay.includes("distributed") || hay.includes("architecture")) {
    return [
      { name: "Google", Icon: FaGoogle, color: "#4285F4" },
      { name: "Amazon", Icon: FaAmazon, color: "#FF9900" },
      { name: "Netflix", Icon: SiNetflix, color: "#E50914" },
      { name: "Meta", Icon: FaMeta, color: "#0668E1" },
      { name: "Uber", Icon: FaUber, color: "#111827" },
    ];
  }
  if (hay.includes("security") || hay.includes("pentest") || hay.includes("cyber")) {
    return [
      { name: "Cloudflare", Icon: SiCloudflare, color: "#F38020" },
      { name: "Microsoft", Icon: FaMicrosoft, color: "#00A4EF" },
      { name: "Google", Icon: FaGoogle, color: "#4285F4" },
      { name: "Stripe", Icon: SiStripe, color: "#635BFF" },
      { name: "Meta", Icon: FaMeta, color: "#0668E1" },
    ];
  }
  if (hay.includes("devops") || hay.includes("cloud") || hay.includes("kubernetes") || hay.includes("docker")) {
    return [
      { name: "Amazon", Icon: FaAmazon, color: "#FF9900" },
      { name: "Google", Icon: FaGoogle, color: "#4285F4" },
      { name: "Microsoft", Icon: FaMicrosoft, color: "#00A4EF" },
      { name: "Cloudflare", Icon: SiCloudflare, color: "#F38020" },
      { name: "Vercel", Icon: SiVercel, color: "#111827" },
    ];
  }
  if (hay.includes("ai") || hay.includes("llm") || hay.includes("generative") || hay.includes("machine learning")) {
    return [
      { name: "NVIDIA", Icon: SiNvidia, color: "#76B900" },
      { name: "Google", Icon: FaGoogle, color: "#4285F4" },
      { name: "Meta", Icon: FaMeta, color: "#0668E1" },
      { name: "Microsoft", Icon: FaMicrosoft, color: "#00A4EF" },
      { name: "Databricks", Icon: SiDatabricks, color: "#FF3621" },
    ];
  }
  if (hay.includes("data") || hay.includes("spark") || hay.includes("sql") || hay.includes("analytics")) {
    return [
      { name: "Databricks", Icon: SiDatabricks, color: "#FF3621" },
      { name: "Snowflake", Icon: SiSnowflake, color: "#29B5E8" },
      { name: "Amazon", Icon: FaAmazon, color: "#FF9900" },
      { name: "Meta", Icon: FaMeta, color: "#0668E1" },
      { name: "Airbnb", Icon: SiAirbnb, color: "#FF5A5F" },
    ];
  }
  return [
    { name: "Vercel", Icon: SiVercel, color: "#111827" },
    { name: "Microsoft", Icon: FaMicrosoft, color: "#00A4EF" },
    { name: "Meta", Icon: FaMeta, color: "#0668E1" },
    { name: "Stripe", Icon: SiStripe, color: "#635BFF" },
    { name: "Airbnb", Icon: SiAirbnb, color: "#FF5A5F" },
  ];
}

interface CourseCertificateCardProps {
  title?: string;
  previewTitle?: string;
  badgeText?: string;
  description?: string;
  hiringCourse?: Pick<CourseDetailsDto, "title" | "category">;
  className?: string;
}

export function CourseCertificateCard({
  title = "Certification available",
  previewTitle = "Certificate on Completion",
  badgeText = "Included in premium",
  description = "On Completing all the lessons in this course, you'll get a course completion certificate",
  hiringCourse,
  className,
}: CourseCertificateCardProps) {
  const companies = hiringCourse ? getCompaniesForCourse(hiringCourse) : [];
  return (
    <div
      className={cn(
        "flex flex-col rounded-xl border border-[#E6EBF0] bg-white p-5 shadow-[0_6px_20px_-14px_rgba(15,23,42,0.12)]",
        className,
      )}
    >
      {/* Certificate Preview Frame */}
      <div className="relative flex flex-col items-center justify-center rounded-xl border-[6px] border-[#eef1f5] bg-white px-6 py-8 text-center">
        {/* Gold ribbon medal seal */}
        <svg
          viewBox="0 0 64 76"
          className="h-16 w-14 shrink-0"
          aria-hidden="true"
        >
          {/* Left & right ribbon tails */}
          <path d="M22 40 L16 70 L26 63 L31 70 L32 42 Z" fill="#8b5a1e" />
          <path d="M42 40 L48 70 L38 63 L33 70 L32 42 Z" fill="#9c6623" />
          {/* Outer scalloped bronze-gold ring */}
          <circle cx="32" cy="26" r="20" fill="#a86f24" />
          <circle cx="32" cy="26" r="18.5" fill="none" stroke="#8b5a1e" strokeWidth="1" />
          {/* Inner sunburst seal */}
          <path
            d="M32 10 L35 13 L39 11 L40.5 15 L45 15 L45 19 L49 21 L47 25 L49 29 L45 31 L45 35 L40.5 35 L39 39 L35 37 L32 40 L29 37 L25 39 L23.5 35 L19 35 L19 31 L15 29 L17 25 L15 21 L19 19 L19 15 L23.5 15 L25 11 L29 13 Z"
            fill="#f7d574"
          />
          <circle cx="32" cy="25" r="11" fill="#f9e08a" />
        </svg>

        <p className="m-0 mt-3.5 text-[15px] font-bold tracking-tight text-[#1C2421]">
          {previewTitle}
        </p>

        {/* Placeholder certificate lines */}
        <div className="mt-3 flex w-full max-w-[160px] flex-col items-center gap-1.5">
          <div className="h-1.5 w-full rounded-full bg-[#e9edf3]" />
          <div className="h-1.5 w-4/5 rounded-full bg-[#e9edf3]" />
        </div>

        {/* Signatures row */}
        <div className="mt-6 flex w-full items-end justify-between px-1">
          <svg
            viewBox="0 0 72 22"
            className="h-5.5 w-16 text-slate-700"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M3 16 C7 5, 11 4, 9 18 M12 10 C15 6, 16 14, 19 12 C22 10, 21 16, 25 13 C28 10, 30 15, 34 11 C38 7, 42 15, 48 10 C53 6, 58 14, 68 12"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M6 12 L28 9"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeLinecap="round"
              opacity="0.7"
            />
          </svg>
          <svg
            viewBox="0 0 64 22"
            className="h-5.5 w-14 text-slate-700"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M4 15 C9 4, 13 4, 12 17 M15 11 C18 8, 20 14, 24 11 C28 8, 30 16, 36 9 C41 4, 46 14, 60 11"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* Caption */}
      <div className="mt-4">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="m-0 text-[15px] font-bold text-[#1C2421]">{title}</h3>
          {badgeText && (
            <span className="inline-flex items-center rounded-full bg-[#fff3d6] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#df9624]">
              {badgeText}
            </span>
          )}
        </div>
        <p className="m-0 mt-2 text-[13px] leading-relaxed text-[#5A6661]">
          {description}
        </p>
      </div>

      {/* Compact Top Recruiters Logo Strip (SkillOS courses only) */}
      {companies.length > 0 && (
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#EDF1F5] pt-3.5">
          <span className="shrink-0 text-[12px] font-semibold text-[#5A6661]">
            Top recruiters
          </span>
          <div className="flex items-center gap-1.5">
            {companies.map(({ name, Icon, color }) => (
              <span
                key={name}
                title={name}
                style={{ color }}
                className="flex size-7 items-center justify-center rounded-md border border-[#EDF1F5] bg-[#F7F9F8] transition-colors hover:border-[#0F7A5F]/30"
              >
                <Icon className="size-3.5" aria-hidden={true} />
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
