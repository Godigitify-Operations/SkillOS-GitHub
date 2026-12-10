"use client";

import Link from "next/link";
import Image from "next/image";
import { CalendarClock, MessageSquareText } from "lucide-react";
import { toast } from "sonner";
import type {
  CommunityTopic,
  ScheduledEvent,
  LearningStatSummary,
} from "../../types/professional-dashboard";
import { COURSES_PATH } from "@/lib/routes";
import { cn } from "@/lib/utils";

interface Props {
  communityTopics: CommunityTopic[];
  upcomingEvents: ScheduledEvent[];
  learningStats: LearningStatSummary;
}

/**
 * Bottom Activity Trio
 * Pixel-accurate, scaled and evenly aligned across all 3 cards:
 * - Card containers: rounded-[18px], border #DEE3FA, h-[260px] sm:h-[268px], p-5 sm:p-5.5
 * - Headers: identical 40px height, 38x38 icons, 16px title, 12px subtitle
 * - Content: all start at identical mt-4.5, matching ~130px vertical height span
 * - Bottom links: identical centered baseline at bottom
 */
export function FooterActivityTrio({
  communityTopics,
  upcomingEvents,
  learningStats,
}: Props) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
      {/* 1. Community Activity */}
      <div className="flex flex-col justify-between rounded-2xl border border-[#DEE3FA] bg-[#FFF3EC] p-5 sm:p-5.5 min-h-[210px]">
        <div>
          {/* Header */}
          <div className="flex items-center gap-3 h-[40px]">
            <div className="relative size-[36px] sm:size-[38px] shrink-0">
              <Image
                src="/dashboard/community-header-icon.svg"
                alt="Community Activity"
                width={38}
                height={38}
                priority
                className="object-contain"
              />
            </div>
            <div>
              <h2 className="text-[15px] sm:text-[16px] font-semibold text-[#0D1538] leading-tight">
                Community Activity
              </h2>
              <p className="mt-0.5 text-[11px] sm:text-[12px] text-[#5E6789] leading-tight">
                Latest discussions from the community.
              </p>
            </div>
          </div>

          {/* 3 Activity Topics (aligned to mt-4.5) */}
          <div className="mt-4 sm:mt-4.5 space-y-3.5 sm:space-y-4">
            {communityTopics.length === 0 ? (
              <div className="flex h-[124px] sm:h-[130px] flex-col items-center justify-center rounded-xl border border-[#F6DFD2] bg-white/80 px-5 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <div className="mb-2 flex size-9 items-center justify-center rounded-full bg-[#FFF0E6] text-[#F97316]">
                  <MessageSquareText className="size-4" />
                </div>
                <p className="text-[12.5px] font-semibold text-[#0D1538]">
                  Quiet in the community
                </p>
                <p className="mt-0.5 text-[11px] text-[#5E6789] leading-snug">
                  Peer Q&amp;A and study threads will appear here.
                </p>
              </div>
            ) : (
              communityTopics.map((topic) => (
                <div key={topic.id} className="flex items-center gap-3">
                  <div className="relative size-[34px] sm:size-[36px] shrink-0">
                    <Image
                      src="/dashboard/community-item-indicator.svg"
                      alt="Topic Indicator"
                      width={36}
                      height={36}
                      className="object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[11.5px] sm:text-[12px] font-semibold text-[#0D1538] leading-snug">
                      {topic.title}
                    </h3>
                    <p className="text-[9.5px] sm:text-[10px] text-[#5E6789] leading-snug">
                      {topic.repliesCount} replies · {topic.timeAgo}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Centered Action */}
        <div className="text-center pt-1">
          <button
            type="button"
            onClick={() => toast.info("Community discussions coming soon", { description: "It's on the way." })}
            className="inline-block text-[11.5px] sm:text-[12px] font-semibold text-[#3749E8] transition-colors hover:underline cursor-pointer"
          >
            View Community →
          </button>
        </div>
      </div>

      {/* 2. Upcoming Events */}
      <div className="flex flex-col justify-between rounded-2xl border border-[#DEE3FA] bg-[#FFF7E6] p-5 sm:p-5.5 min-h-[210px]">
        <div>
          {/* Header */}
          <div className="flex items-center gap-3 h-[40px]">
            <div className="relative size-[36px] sm:size-[38px] shrink-0">
              <Image
                src="/dashboard/events-header-icon.svg"
                alt="Upcoming Events"
                width={38}
                height={38}
                priority
                className="object-contain"
              />
            </div>
            <div>
              <h2 className="text-[15px] sm:text-[16px] font-semibold text-[#0D1538] leading-tight">
                Upcoming Events
              </h2>
              <p className="mt-0.5 text-[11px] sm:text-[12px] text-[#5E6789] leading-tight">
                Join live sessions, workshops and more.
              </p>
            </div>
          </div>

          {/* 2 Events (aligned to mt-4.5 with evenly distributed spacing) */}
          <div className="mt-4 sm:mt-4.5 space-y-6 sm:space-y-7">
            {upcomingEvents.length === 0 ? (
              <div className="flex h-[124px] sm:h-[130px] flex-col items-center justify-center rounded-xl border border-[#F3E4C2] bg-white/80 px-5 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <div className="mb-2 flex size-9 items-center justify-center rounded-full bg-[#FEF3C7] text-[#D97706]">
                  <CalendarClock className="size-4" />
                </div>
                <p className="text-[12.5px] font-semibold text-[#0D1538]">
                  No events scheduled
                </p>
                <p className="mt-0.5 text-[11px] text-[#5E6789] leading-snug">
                  Live workshops and contest sessions will show up here.
                </p>
              </div>
            ) : (
              upcomingEvents.map((evt) => (
                <div key={evt.id} className="flex items-center gap-3">
                  <div className="relative size-[34px] sm:size-[36px] shrink-0">
                    <Image
                      src="/dashboard/events-item-indicator.svg"
                      alt="Event Indicator"
                      width={36}
                      height={36}
                      className="object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[11.5px] sm:text-[12px] font-semibold text-[#0D1538] leading-snug">
                      <span className="font-bold mr-2">{evt.dateBadge}</span>
                      {evt.title}
                    </h3>
                    <p className="text-[9.5px] sm:text-[10px] text-[#5E6789] leading-snug">
                      {evt.typeLabel} · {evt.timeLabel}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Centered Action */}
        <div className="text-center pt-1">
          <button
            type="button"
            onClick={() => toast.info("Upcoming events coming soon", { description: "It's on the way." })}
            className="inline-block text-[11.5px] sm:text-[12px] font-semibold text-[#3749E8] transition-colors hover:underline cursor-pointer"
          >
            View All Events →
          </button>
        </div>
      </div>

      {/* 3. My Learning */}
      <div className="flex flex-col justify-between rounded-2xl border border-[#DEE3FA] bg-white p-5 sm:p-5.5 min-h-[210px] md:col-span-2 lg:col-span-1">
        <div>
          {/* Header */}
          <div className="flex items-center gap-3 h-[40px]">
            <div className="relative size-[36px] sm:size-[38px] shrink-0">
              <Image
                src="/dashboard/learning-header-icon.svg"
                alt="My Learning"
                width={38}
                height={38}
                priority
                className="object-contain"
              />
            </div>
            <div>
              <h2 className="text-[15px] sm:text-[16px] font-semibold text-[#0D1538] leading-tight">
                My Learning
              </h2>
              <p className="mt-0.5 text-[11px] sm:text-[12px] text-[#5E6789] leading-tight">
                A quick look at your learning progress.
              </p>
            </div>
          </div>

          {/* Stats Grid */}
          <div
            className={cn(
              "mt-4 sm:mt-4.5 grid gap-2.5 sm:gap-3",
              learningStats.coursesCompleted !== undefined &&
                learningStats.hoursLearned !== undefined
                ? "grid-cols-3"
                : learningStats.coursesCompleted !== undefined ||
                    learningStats.hoursLearned !== undefined
                  ? "grid-cols-2"
                  : "grid-cols-1",
            )}
          >
            {/* Courses Completed */}
            {learningStats.coursesCompleted !== undefined && (
              <div className="flex flex-col items-center justify-between rounded-[12px] bg-[#F0F2FF] h-[124px] sm:h-[130px] py-3 px-1 text-center shadow-2xs">
                <div className="relative size-[28px] sm:size-[32px] shrink-0">
                  <Image
                    src="/dashboard/learning-stat-courses-icon.svg"
                    alt="Courses Completed"
                    width={32}
                    height={32}
                    className="object-contain"
                  />
                </div>
                <span className="text-[21px] sm:text-[24px] font-semibold text-[#3749E8] leading-none">
                  {learningStats.coursesCompleted}
                </span>
                <span className="text-[10px] sm:text-[11px] font-medium text-[#0D1538] leading-tight">
                  Courses<br />Completed
                </span>
              </div>
            )}

            {/* Hours Learned */}
            {learningStats.hoursLearned !== undefined && (
              <div className="flex flex-col items-center justify-between rounded-[12px] bg-[#E4F9EC] h-[124px] sm:h-[130px] py-3 px-1 text-center shadow-2xs">
                <div className="relative size-[28px] sm:size-[32px] shrink-0">
                  <Image
                    src="/dashboard/learning-stat-hours-icon.svg"
                    alt="Hours Learned"
                    width={32}
                    height={32}
                    className="object-contain"
                  />
                </div>
                <span className="text-[21px] sm:text-[24px] font-semibold text-[#0A8739] leading-none">
                  {learningStats.hoursLearned}
                </span>
                <span className="text-[10px] sm:text-[11px] font-medium text-[#0D1538] leading-tight">
                  Hours<br />Learned
                </span>
              </div>
            )}

            {/* Certificates Earned */}
            <div className="flex flex-col items-center justify-between rounded-[12px] bg-[#FFF6E8] h-[124px] sm:h-[130px] py-3 px-1 text-center shadow-2xs">
              <div className="relative size-[28px] sm:size-[32px] shrink-0">
                <Image
                  src="/dashboard/learning-stat-certs-icon.svg"
                  alt="Certificates Earned"
                  width={32}
                  height={32}
                  className="object-contain"
                />
              </div>
              <span className="text-[21px] sm:text-[24px] font-semibold text-[#FF9C25] leading-none">
                {learningStats.certificatesEarned}
              </span>
              <span className="text-[10px] sm:text-[11px] font-medium text-[#0D1538] leading-tight">
                Certificates<br />Earned
              </span>
            </div>
          </div>
        </div>

        {/* Centered Link */}
        <div className="text-center pt-1">
          <Link
            href={COURSES_PATH}
            className="inline-block text-[11.5px] sm:text-[12px] font-semibold text-[#3749E8] transition-colors hover:underline"
          >
            View My Learning →
          </Link>
        </div>
      </div>
    </div>
  );
}
