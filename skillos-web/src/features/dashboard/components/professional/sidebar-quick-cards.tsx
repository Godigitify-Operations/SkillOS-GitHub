"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { comingSoon } from "@/lib/coming-soon";
import { COURSES_PATH } from "@/lib/routes";
import type {
  BookmarkedCourse,
  CertificateOverview,
} from "../../types/professional-dashboard";

const COMMUNITY_AVATARS = [
  "/auth/avatar-1.webp",
  "/auth/avatar-2.webp",
  "/auth/avatar-3.webp",
  "/auth/avatar-1.webp",
  "/auth/avatar-2.webp",
] as const;

interface SavedCoursesSidebarCardProps {
  courses: BookmarkedCourse[];
}

export function SavedCoursesSidebarCard({
  courses,
}: SavedCoursesSidebarCardProps) {
  const visibleCourses = courses.slice(0, 2);

  return (
    <div className="rounded-lg bg-white p-5 shadow-xs">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="m-0 text-[15px] font-bold tracking-tight text-[var(--dash-text)]">
          Saved courses
        </h2>
        <Link
          href={COURSES_PATH}
          className="text-[12px] font-semibold text-[var(--dash-primary)] hover:underline"
        >
          View all
        </Link>
      </div>

      {visibleCourses.length > 0 ? (
        <div className="mt-4 space-y-3.5">
          {visibleCourses.map((course, idx) => (
            <Link
              key={course.id}
              href={course.href || COURSES_PATH}
              className="group flex items-start gap-3 transition-colors"
            >
              <span className="mt-0.5 shrink-0 text-[17px] font-bold leading-none text-[var(--dash-primary)]/35 transition-colors group-hover:text-[var(--dash-primary)]">
                0{idx + 1}
              </span>

              <div className="min-w-0 flex-1 border-b border-[var(--dash-border-subtle)] pb-3 group-last:border-b-0 group-last:pb-0">
                <div className="flex items-start justify-between gap-2.5">
                  <span className="line-clamp-2 text-[13px] font-semibold leading-snug text-[var(--dash-text)] transition-colors group-hover:text-[var(--dash-primary)]">
                    {course.title}
                  </span>
                  {course.durationHours > 0 && (
                    <span className="shrink-0 rounded-full bg-[var(--dash-bg)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--dash-text-muted)]">
                      {course.durationHours}h
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-3 text-[13px] leading-relaxed text-[var(--dash-text-muted)]">
          <p className="m-0">You have not saved any course yet.</p>
          <Link
            href={COURSES_PATH}
            className="mt-1 inline-block font-semibold text-[var(--dash-primary)] underline underline-offset-2 hover:text-[var(--dash-primary-hover)]"
          >
            Browse courses
          </Link>
        </div>
      )}
    </div>
  );
}

interface CertificatesSidebarCardProps {
  certificates: CertificateOverview;
}

export function CertificatesSidebarCard({
  certificates,
}: CertificatesSidebarCardProps) {
  const hasCertificates = certificates.totalCount > 0;

  return (
    <div className="rounded-lg bg-white p-5 shadow-xs">
      <h2 className="m-0 text-[15.5px] font-bold leading-snug tracking-tight text-[var(--dash-text)]">
        {hasCertificates
          ? `${certificates.totalCount} ${certificates.totalCount === 1 ? "certificate" : "certificates"} earned`
          : "Earn certificates"}
      </h2>
      <p className="m-0 mt-1.5 text-[13px] leading-relaxed text-[var(--dash-text-muted)]">
        {hasCertificates
          ? "Verified credentials ready to share on your profile or resume."
          : "Complete courses to earn verified credentials you can share."}
      </p>
      <button
        type="button"
        onClick={() => comingSoon("Certificates viewer")}
        className="mt-3 inline-block cursor-pointer text-[13px] font-semibold text-[var(--dash-primary)] transition-colors hover:text-[var(--dash-primary-hover)] hover:underline"
      >
        View certificates
      </button>
    </div>
  );
}

export function CommunityDiscussionSidebarCard() {
  return (
    <div className="flex flex-col items-center rounded-lg bg-gradient-to-br from-[#0A4A3A] via-[#0E5E49] to-[#083B2E] px-5 py-6 text-center text-white shadow-[0_12px_30px_-14px_rgba(8,59,46,0.5)]">
      {/* Overlapping Avatar Stack */}
      <div className="flex items-center -space-x-2.5">
        {COMMUNITY_AVATARS.map((src, idx) => (
          <img
            key={`${src}-${idx}`}
            src={src}
            alt=""
            className="size-9 rounded-full border-2 border-[#0E5E49] object-cover shadow-2xs"
            style={{ zIndex: idx === 2 ? 10 : COMMUNITY_AVATARS.length - Math.abs(idx - 2) }}
          />
        ))}
      </div>

      <h2 className="m-0 mt-3.5 text-[15px] font-bold tracking-tight text-white">
        Community Discussion
      </h2>

      <p className="m-0 mt-1.5 text-[13px] leading-relaxed text-white/80">
        Got a topic of discussion? Discuss in Community!
      </p>

      <button
        type="button"
        onClick={() => comingSoon("Community discussions")}
        className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-4 py-2.5 text-[13px] font-semibold text-[var(--dash-primary)] shadow-xs transition-opacity hover:opacity-90"
      >
        <Plus className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
        <span>Create new topic</span>
      </button>
    </div>
  );
}
