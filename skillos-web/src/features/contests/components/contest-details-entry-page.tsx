"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { StudentPortalShell } from "@/components/layout/student-portal-shell";
import { STUDENT_CONTESTS_PATH } from "@/lib/routes";
import {
  useJoinContestMutation,
  useLearnerContestDetailQuery,
} from "../hooks/use-learner-contests";
import { ContestNavButton } from "./contest-nav-button";

const SYLLABUS_ICONS = [
  "/contests/details/icon-syllabus-arrays.svg",
  "/contests/details/icon-syllabus-lists.svg",
  "/contests/details/icon-syllabus-search.svg",
] as const;

function formatLanguageLabel(lang: string): string {
  const key = lang.trim().toLowerCase();
  const map: Record<string, string> = {
    python: "Python 3",
    python3: "Python 3",
    cpp: "C++",
    "c++": "C++",
    java: "Java",
    js: "JS",
    javascript: "JavaScript",
    ts: "TypeScript",
    typescript: "TypeScript",
    go: "Go",
    golang: "Go",
    rust: "Rust",
    c: "C",
  };
  return map[key] ?? lang;
}

function formatStartTime(iso?: string | null): string {
  if (!iso) return "TBA";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "TBA";
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZoneName: "short",
  });
}

function formatScheduledDateTime(iso?: string | null): string {
  if (!iso) return "Schedule TBA";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Schedule TBA";
  const datePart = date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const timePart = date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZoneName: "short",
  });
  return `Scheduled: ${datePart}, ${timePart}`;
}

function splitHighlightedTitle(
  title: string,
  seriesName?: string | null,
): { main: string; accent: string | null } {
  const trimmed = title.trim();
  const suffix = seriesName?.trim();
  if (suffix && trimmed.toLowerCase().endsWith(suffix.toLowerCase())) {
    const idx = trimmed.length - suffix.length;
    if (idx > 0) {
      return {
        main: trimmed.slice(0, idx).trimEnd(),
        accent: trimmed.slice(idx),
      };
    }
  }

  const finalAssessmentMatch = trimmed.match(/^(.*?)(\bFinal Assessment)$/i);
  if (finalAssessmentMatch && finalAssessmentMatch[1].trim()) {
    return {
      main: finalAssessmentMatch[1].trimEnd(),
      accent: finalAssessmentMatch[2],
    };
  }

  return { main: trimmed, accent: null };
}

function CornerWavesBackground() {
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 384 384"
        fill="none"
        className="pointer-events-none fixed left-0 top-0 z-0 size-[384px] opacity-40"
      >
        <path
          d="M0 0H320C275 88 210 156 125 205C65 240 26 298 0 364V0Z"
          fill="#E8EDFF"
          fillOpacity="0.55"
        />
        <path
          d="M0 0H225C185 72 130 128 62 168C28 188 10 226 0 268V0Z"
          fill="#D2DAFE"
          fillOpacity="0.45"
        />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 384 384"
        fill="none"
        className="pointer-events-none fixed bottom-0 right-0 z-0 size-[384px] opacity-40"
      >
        <path
          d="M384 384H64C109 296 174 228 259 179C319 144 358 86 384 20V384Z"
          fill="#E8EDFF"
          fillOpacity="0.55"
        />
        <path
          d="M384 384H159C199 312 254 256 322 216C356 196 374 158 384 116V384Z"
          fill="#D2DAFE"
          fillOpacity="0.45"
        />
      </svg>
    </>
  );
}

export function ContestDetailsEntryPage({ slug }: { slug: string }) {
  const detailQuery = useLearnerContestDetailQuery(slug);
  const joinMutation = useJoinContestMutation();

  const contest = detailQuery.data;

  const syllabusSections = useMemo(() => {
    if (!contest) return [];
    if (contest.syllabusSections.length > 0) {
      return contest.syllabusSections;
    }
    return [
      {
        title: contest.categoryLabel || contest.category || "Core Problem Solving",
        subtitle: `${contest.problemsCount} Hands-on Coding Problems`,
        problemsCount: contest.problemsCount,
        points: contest.totalPoints,
      },
    ];
  }, [contest]);

  const guidelinesList = useMemo(() => {
    if (!contest) return [];
    return [
      "All solutions are evaluated against public and hidden test cases.",
      contest.tabSwitchLimit > 0
        ? `Tab switching (limit: ${contest.tabSwitchLimit}), external AI tools, or screen-sharing exits are flagged by AI proctoring.`
        : "Tab switching, external AI tools, or screen-sharing exits are flagged by AI proctoring.",
      "Code is automatically synced to the cloud every 15 seconds.",
      "Keep your camera and microphone unobstructed in a quiet, well-lit environment throughout the test.",
      "Once started, the assessment timer runs continuously and your latest code is auto-submitted when time expires.",
    ];
  }, [contest]);

  const titleParts = contest
    ? splitHighlightedTitle(contest.title, contest.seriesName)
    : { main: "", accent: null };

  const categoryPillText =
    contest?.categoryLabel ||
    contest?.seriesName ||
    contest?.category ||
    "FINAL ASSESSMENT";

  const languagesText =
    contest && contest.languages.length > 0
      ? contest.languages.map(formatLanguageLabel).join(" • ")
      : "Python 3 • C++ • Java • JS";

  return (
    <StudentPortalShell brandHref={STUDENT_CONTESTS_PATH}>
      <div className="relative flex min-h-[calc(100vh-84px)] flex-col justify-center bg-[#F8FAFC] text-[#0F172A]">
        <CornerWavesBackground />

        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-12 xl:px-[104px]">
        {detailQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-4 py-4 lg:grid-cols-[minmax(0,1fr)_370px] lg:py-5 xl:grid-cols-[minmax(0,1fr)_385px]">
            <div className="space-y-4">
              <div className="h-[235px] animate-pulse rounded-[16px] border border-[#E2E8F0] bg-white" />
              <div className="h-[210px] animate-pulse rounded-[16px] border border-[#E2E8F0] bg-white" />
              <div className="h-[145px] animate-pulse rounded-[16px] border border-[#E2E8F0] bg-white" />
            </div>
            <div className="space-y-4">
              <div className="h-[96px] animate-pulse rounded-[16px] border border-[#E2E8F0] bg-white" />
              <div className="h-[510px] animate-pulse rounded-[16px] border border-[#E2E8F0] bg-white" />
            </div>
          </div>
        ) : detailQuery.isError || !contest ? (
          <div className="px-0 py-12 lg:px-6">
            <div className="mx-auto max-w-lg rounded-[16px] border border-[#E2E8F0] bg-white p-8 text-center shadow-[0px_4px_24px_-4px_rgba(15,23,42,0.06)]">
              <h1 className="text-[20px] font-semibold text-[#0F172A]">
                Contest not found
              </h1>
              <p className="mt-2 text-[14px] text-[#475569]">
                We could not load this contest. It may have been removed or you may not have access to it.
              </p>
              <Link
                href={STUDENT_CONTESTS_PATH}
                className="mt-6 inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#3546CA] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#2c3bb0]"
              >
                <ArrowLeft className="size-4" />
                Back to Contests
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-stretch gap-4 py-4 lg:grid-cols-[minmax(0,1fr)_370px] lg:py-5 xl:grid-cols-[minmax(0,1fr)_385px]">
            {/* Left Column: Contest Overview, Structure, Honor Code */}
            <div className="flex flex-col gap-4">
              {/* Article - Contest Hero Card */}
              <article className="flex flex-col gap-1.5 rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-[0px_4px_24px_-4px_rgba(15,23,42,0.06)] lg:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-[#E8EDFF] px-3 py-0.5 text-[11px] font-semibold uppercase leading-[16px] tracking-[0.05em] text-[#3546CA]">
                    {categoryPillText}
                  </span>

                  {contest.studentStatus === "cancelled" ? (
                    <span className="inline-flex items-center rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3 py-0.5 text-[11px] font-medium leading-[16px] text-[#DC2626]">
                      Test Cancelled
                    </span>
                  ) : contest.studentStatus === "submitted" ? (
                    <span className="inline-flex items-center rounded-full border border-[rgba(22,163,74,0.2)] bg-[#E6F7EF] px-3 py-0.5 text-[11px] font-medium leading-[16px] text-[#16A34A]">
                      Submitted
                    </span>
                  ) : contest.phase === "ended" ? (
                    <span className="inline-flex items-center rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3 py-0.5 text-[11px] font-medium leading-[16px] text-[#DC2626]">
                      Registration Closed
                    </span>
                  ) : contest.studentStatus === "enrolled" ? (
                    <span className="inline-flex items-center rounded-full border border-[rgba(22,163,74,0.2)] bg-[#E6F7EF] px-3 py-0.5 text-[11px] font-medium leading-[16px] text-[#16A34A]">
                      Registration Confirmed
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-3 py-0.5 text-[11px] font-medium leading-[16px] text-[#B45309]">
                      Registration Open
                    </span>
                  )}
                </div>

                <h1 className="pt-0.5 text-[26px] font-bold leading-[34px] tracking-[-0.0208em] text-[#0F172A] lg:text-[30px] lg:leading-[38px]">
                  {titleParts.main}
                  {titleParts.accent && (
                    <>
                      {"  "}
                      <span className="text-[#3546CA]">{titleParts.accent}</span>
                    </>
                  )}
                </h1>

                <p className="text-[13px] font-normal leading-[19px] text-[#475569]">
                  {contest.subtitle ||
                    "Demonstrate your algorithmic problem-solving and coding proficiency across timed challenges. Automated test suites evaluate correctness, edge-case handling, and runtime efficiency."}
                </p>

                <div className="grid grid-cols-2 gap-2.5 pt-2.5 sm:grid-cols-4">
                  <div className="flex flex-col gap-0.5 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                    <span className="text-[11px] font-medium leading-[15px] text-[#64748B]">
                      Duration
                    </span>
                    <span className="text-[14px] font-semibold leading-[20px] text-[#0F1F4B] lg:text-[15px]">
                      {contest.durationMinutes} Mins
                    </span>
                  </div>

                  <div className="flex flex-col gap-0.5 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                    <span className="text-[11px] font-medium leading-[15px] text-[#64748B]">
                      Questions
                    </span>
                    <span className="text-[14px] font-semibold leading-[20px] text-[#0F1F4B] lg:text-[15px]">
                      {contest.problemsCount} Coding
                    </span>
                  </div>

                  <div className="flex flex-col gap-0.5 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                    <span className="text-[11px] font-medium leading-[15px] text-[#64748B]">
                      Total Marks
                    </span>
                    <span className="text-[14px] font-semibold leading-[20px] text-[#3546CA] lg:text-[15px]">
                      {contest.totalPoints} XP Pts
                    </span>
                  </div>

                  <div className="flex flex-col gap-0.5 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                    <span className="text-[11px] font-medium leading-[15px] text-[#64748B]">
                      Start Window
                    </span>
                    <span className="text-[14px] font-semibold leading-[20px] text-[#0F1F4B] lg:text-[15px]">
                      {formatStartTime(contest.startIso)}
                    </span>
                  </div>
                </div>
              </article>

              {/* Article - Assessment Structure */}
              <article className="flex flex-col gap-2 rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-[0px_4px_24px_-4px_rgba(15,23,42,0.06)] lg:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[16px] font-semibold leading-[22px] text-[#0F172A]">
                    Assessment Structure &amp; Syllabus
                  </h2>
                  <span className="text-[12px] font-medium leading-[16px] text-[#64748B]">
                    {languagesText}
                  </span>
                </div>

                <div className="divide-y divide-[#E2E8F0]">
                  {syllabusSections.map((section, index) => (
                    <div
                      key={`${section.title}-${index}`}
                      className="flex items-center justify-between gap-3 py-2 first:pt-1 last:pb-0.5"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-[#3546CA]">
                          <img
                            src={SYLLABUS_ICONS[index % SYLLABUS_ICONS.length]}
                            alt=""
                            className="size-4 object-contain"
                          />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[13px] font-semibold leading-[18px] text-[#0F172A]">
                            {section.title}
                          </span>
                          <span className="text-[12px] font-normal leading-[18px] text-[#475569]">
                            {section.subtitle}
                          </span>
                        </div>
                      </div>

                      <span className="shrink-0 rounded-full bg-[#E8EDFF] px-2.5 py-0.5 text-[11px] font-medium leading-[16px] text-[#3546CA]">
                        {section.points} Pts
                      </span>
                    </div>
                  ))}
                </div>
              </article>

              {/* Article - Guidelines & Honor Code */}
              <article className="flex flex-1 flex-col gap-2.5 rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-[0px_4px_24px_-4px_rgba(15,23,42,0.06)] lg:p-5">
                <h2 className="text-[16px] font-semibold leading-[22px] text-[#0F172A]">
                  Assessment Guidelines &amp; Honor Code
                </h2>

                <ul className="flex flex-col gap-1.5">
                  {guidelinesList.map((item, index) => {
                    const iconSrc =
                      index === 0
                        ? "/contests/details/icon-guideline-check.svg"
                        : index === 1
                          ? "/contests/details/icon-guideline-proctor.svg"
                          : "/contests/details/icon-guideline-sync.svg";

                    return (
                      <li key={index} className="flex items-start gap-2">
                        <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center">
                          <img
                            src={iconSrc}
                            alt=""
                            className="size-4 object-contain"
                          />
                        </span>
                        <span className="text-[13px] font-normal leading-[19px] text-[#475569]">
                          {item}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </article>
            </div>

            {/* Right Column: Recognition & Enter System Check */}
            <div className="flex flex-col gap-4">
              {/* Article - Recognition & Skill Passport */}
              <article className="rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-[0px_4px_24px_-4px_rgba(15,23,42,0.06)] lg:p-5">
                <div className="flex items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[#3546CA]">
                    <img
                      src="/contests/details/icon-skill-passport.svg"
                      alt=""
                      className="size-[18px] object-contain"
                    />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <h3 className="text-[15px] font-semibold leading-[20px] text-[#0F172A]">
                      Skill Passport &amp; Certification
                    </h3>
                    <p className="text-[12.5px] font-normal leading-[18px] text-[#475569]">
                      Score {contest.completionBenchmark || 60}%+ to earn a verified badge on your TechLearns Skill Passport.
                    </p>
                  </div>
                </div>
              </article>

              {/* Article - Enter System Check */}
              <article className="flex flex-1 flex-col items-center justify-between rounded-[16px] border border-[#E2E8F0] bg-white px-5 py-4 shadow-[0px_4px_24px_-4px_rgba(15,23,42,0.06)] lg:px-6 lg:py-5">
                <div className="flex w-full flex-col items-center">
                  <img
                    src="/contests/details/nerd-amico.svg"
                    alt="Contest preparation illustration"
                    className="mb-3 h-auto w-full max-w-[185px] object-contain lg:max-w-[200px]"
                  />

                  <span className="mb-1.5 inline-flex items-center justify-center rounded-full bg-[#E8EDFF] px-3 py-0.5 text-center text-[11px] font-medium leading-[16px] text-[#3546CA]">
                    {formatScheduledDateTime(contest.startIso)}
                  </span>

                  <h2 className="mb-1 text-center text-[18px] font-semibold leading-[24px] tracking-[-0.0075em] text-[#0F172A]">
                    {contest.studentAction === "upcoming"
                      ? "You’re enrolled — contest upcoming"
                      : contest.studentAction === "enroll"
                        ? "Enroll to enter the lobby"
                        : contest.studentAction === "view_results"
                          ? "Your result is ready"
                          : contest.studentAction === "contest_ended"
                            ? "Contest has ended"
                            : "Ready to enter the lobby?"}
                  </h2>

                  <p className="mb-3 max-w-[360px] text-center text-[12.5px] font-normal leading-[18px] text-[#475569]">
                    {contest.studentAction === "upcoming"
                      ? "You can enter the system check and contest workspace when the contest starts."
                      : contest.studentAction === "enroll"
                        ? "Join this contest first. After enrollment, you can continue to the system check and lobby."
                        : contest.studentAction === "view_results"
                          ? "Your submitted contest result is available in your SkillOS reports."
                    : contest.studentAction === "proceed"
                      ? "Before entering the waiting room, we will run a quick compatibility check for your browser, camera, microphone, and network."
                      : "Check your contest status and available actions below."}
                  </p>
                </div>

                <div className="w-full">
                  <div className="mb-4 w-full divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
                    <div className="flex items-center justify-between py-1.5">
                      <span className="text-[12.5px] font-normal leading-[18px] text-[#475569]">
                        Device
                      </span>
                      <span className="text-[12.5px] font-medium leading-[18px] text-[#0F172A]">
                        Laptop / Desktop Required
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1.5">
                      <span className="text-[12.5px] font-normal leading-[18px] text-[#475569]">
                        Camera &amp; Mic
                      </span>
                      <span className="text-[12.5px] font-medium leading-[18px] text-[#0F172A]">
                        Required Throughout
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1.5">
                      <span className="text-[12.5px] font-normal leading-[18px] text-[#475569]">
                        Internet Speed
                      </span>
                      <span className="text-[12.5px] font-medium leading-[18px] text-[#0F172A]">
                        5+ Mbps Recommended
                      </span>
                    </div>
                  </div>

                  {contest.studentAction === "upcoming" ||
                  contest.studentAction === "contact_admin" ||
                  contest.studentAction === "contest_ended" ||
                  contest.studentAction === "registration_closed" ||
                  contest.studentAction === "unavailable" ? (
                    <button
                      type="button"
                      disabled
                      className="inline-flex h-[44px] w-full cursor-not-allowed items-center justify-center rounded-[10px] bg-[#E2E8F0] px-6 text-[14px] font-semibold leading-[20px] text-[#64748B]"
                    >
                      {contest.studentAction === "contact_admin"
                        ? "Ask admin to approve"
                        : contest.studentAction === "upcoming"
                          ? "Upcoming"
                          : contest.studentAction === "registration_closed"
                            ? "Registration Closed"
                            : "Contest Ended"}
                    </button>
                  ) : contest.studentAction === "view_results" ? (
                    <ContestNavButton
                      href={`/contests/${encodeURIComponent(contest.slug)}/score`}
                      className="inline-flex h-[44px] w-full items-center justify-center rounded-[10px] bg-[#3546CA] px-6 text-[14px] font-semibold leading-[20px] text-white transition-colors hover:bg-[#2c3bb0]"
                    >
                      View Results
                    </ContestNavButton>
                  ) : contest.studentAction === "enroll" ? (
                    (() => {
                      const isEnrolling =
                        joinMutation.isPending ||
                        (joinMutation.isSuccess && detailQuery.isFetching);
                      return (
                        <button
                          type="button"
                          disabled={isEnrolling}
                          aria-busy={isEnrolling}
                          onClick={() =>
                            joinMutation.mutate(
                              { slug: contest.slug, contestId: contest.id, title: contest.title },
                              { onSuccess: () => void detailQuery.refetch() },
                            )
                          }
                          className="inline-flex h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#3546CA] px-6 text-[14px] font-semibold leading-[20px] text-white transition-colors hover:bg-[#2c3bb0] disabled:cursor-wait disabled:opacity-80"
                        >
                          {isEnrolling && (
                            <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
                          )}
                          {isEnrolling ? "Enrolling…" : "Enroll to Continue"}
                        </button>
                      );
                    })()
                  ) : contest.studentAction === "proceed" ? (
                    <ContestNavButton
                      href={`/contests/${encodeURIComponent(contest.slug)}/system-check`}
                      className="inline-flex h-[44px] w-full items-center justify-center rounded-[10px] bg-[#3546CA] px-6 text-[14px] font-semibold leading-[20px] text-white transition-colors hover:bg-[#2c3bb0]"
                    >
                      Proceed to System Check
                    </ContestNavButton>
                  ) : null}
                </div>
              </article>
            </div>
          </div>
        )}
        </div>
      </div>
    </StudentPortalShell>
  );
}
